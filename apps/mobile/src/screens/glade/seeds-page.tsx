import { flowerWords, glade, milestoneLine, partWords } from "@clearing/content/glade";
import {
  formatDate,
  journalDateFor,
  nextMilestone,
  openPart,
  plantFlowers,
  PRICES,
  seedChoices,
  setOutMeal,
} from "@clearing/core";
import type { Change, FlowerName, GladeView, PartName, VisitorName } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, T, Tap } from "@/components";
import { StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";
import { Packet } from "./art/packet";
import { BookPage } from "./parts/book-page";
import { PictureChoice } from "./parts/picture-choice";
import type { PictureOption } from "./parts/picture-choice";
import { Bit, PartBit } from "./picture/bits";

const KINDS = ["flowers", "meal", "paths"] as const;
type Kind = (typeof KINDS)[number];

/** What seeds are for. Nothing here lasts except a path, and nothing is held up as missing. */
export function SeedsPage({
  open,
  view,
  onClose,
  onDone,
}: {
  open: boolean;
  view: GladeView;
  onClose: () => void;
  /** Something was planted, set out or opened: the glade says so. */
  onDone: (line: string) => void;
}) {
  const data = useData();
  const [kind, setKind] = useState<Kind | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const choices = seedChoices(data, journalDateFor(now()));

  const go = (to: Kind | null) => {
    setKind(to);
    setPicked(null);
  };
  /** One of these at a time, so a second tap can't spend twice. */
  const spend = (changes: Change[], line: string) => {
    if (!changes.length) return;
    void commit(changes);
    onDone(line);
  };

  const things: Record<Kind, Choice> = {
    flowers: {
      price: PRICES.flowers,
      closed: choices.flowers.length ? null : glade.flowers.full,
      options: choices.flowers.map((value) => ({
        value,
        label: flowerWords(value).name,
        detail: flowerWords(value).line,
      })),
      now: view.flowers
        .filter((f) => flowerWords(f.kind))
        .map((f) =>
          glade.flowers.until(f.kind, formatDate(f.until, { month: "long", day: "numeric" })),
        ),
      button: glade.flowers.button,
      buy: (id) =>
        spend(plantFlowers(store.getData(), id as FlowerName, now()), glade.flowers.done(id)),
    },
    meal: {
      price: PRICES.meal,
      closed: view.meal
        ? glade.meal.done(view.meal)
        : choices.guests.length
          ? null
          : glade.meal.nobody,
      options: choices.guests.map((value) => ({ value, label: glade.stories.caption(value) })),
      button: glade.meal.button,
      buy: (id) =>
        spend(setOutMeal(store.getData(), id as VisitorName, now()), glade.meal.done(id)),
    },
    paths: {
      price: PRICES.part,
      closed: choices.parts.length ? null : glade.paths.all,
      options: choices.parts.map((value) => ({
        value,
        label: partWords(value).name,
        detail: partWords(value).line,
      })),
      button: glade.paths.button,
      buy: (id) => spend(openPart(store.getData(), id as PartName, now()), glade.paths.done(id)),
    },
  };
  const can = (k: Kind) => !things[k].closed && view.seeds >= things[k].price;
  const chosen = kind && things[kind];

  return (
    <BookPage
      open={open}
      onClose={onClose}
      onBack={kind ? () => go(null) : undefined}
      footer={
        kind &&
        chosen && (
          <Button
            label={picked ? chosen.button(picked) : glade[kind].title}
            disabled={!picked}
            onPress={() => picked && chosen.buy(picked)}
          />
        )
      }
    >
      <StepSwap stepKey={kind ?? "all"} direction={kind ? "forward" : "back"}>
        {kind && chosen ? (
          <>
            <T as="title">{glade[kind].title}</T>
            <T tone="inkSoft">{glade[kind].line}</T>
            <PictureChoice
              label={glade[kind].title}
              options={chosen.options}
              value={picked}
              onChange={setPicked}
              picture={(id, size) => <Picture kind={kind} id={id} size={size} />}
            />
          </>
        ) : (
          <>
            <T as="title">{glade.seeds.title}</T>
            <View style={styles.lines}>
              <T as="strong">{glade.seeds.have(view.seeds)}</T>
              <T tone="inkSoft">{glade.seeds.lasting}</T>
            </View>
            <View style={styles.lines}>
              <View>
                {KINDS.map((k) => (
                  <Row key={k} kind={k} choice={things[k]} can={can(k)} onPress={() => go(k)} />
                ))}
              </View>
              {KINDS.some((k) => !things[k].closed && !can(k)) && (
                <T tone="inkSoft">{glade.seeds.wait}</T>
              )}
            </View>
            <View style={[styles.lines, styles.next]}>
              <T as="heading">{glade.seeds.next}</T>
              <T>{milestoneLine(nextMilestone(data, "journal"))}</T>
              <T>{milestoneLine(nextMilestone(data, "practice"))}</T>
            </View>
            <T tone="inkSoft">{glade.seeds.from}</T>
          </>
        )}
      </StepSwap>
    </BookPage>
  );
}

function Picture({ kind, id, size }: { kind: Kind; id?: string; size: number }) {
  // The night's paints are for the night's grass. On a dark page they would hardly be seen.
  const phase = useTheme().isDark ? "dusk" : "day";
  // The flowers on the packet are the ones the words name. With nothing named, it is any seeds.
  if (kind === "flowers") return <Packet kind={id} size={size} />;
  if (kind === "paths" && id) return <PartBit part={id as PartName} size={size} phase={phase} />;
  if (kind === "paths") return <Bit name="path" size={size} phase={phase} />;
  if (id && isVisitor(id)) return <VisitorPortrait id={id} size={size} />;
  // It is drawn standing on the floor of its square. This lifts it to the middle.
  return (
    <View style={{ transform: [{ translateY: -size * 0.26 }] }}>
      <Bit name="meal" size={size} phase={phase} />
    </View>
  );
}

interface Choice {
  price: number;
  /** Why there is nothing to choose at the moment, if there isn't. */
  closed: string | null;
  options: PictureOption[];
  /** What is out there now, if it will not be there for long. */
  now?: string[];
  button: (id: string) => string;
  buy: (id: string) => void;
}

function Row({
  kind,
  choice: { price, closed, now: out = [] },
  can,
  onPress,
}: {
  kind: Kind;
  choice: Choice;
  /** There is something to choose, and seeds enough for it. */
  can: boolean;
  onPress: () => void;
}) {
  const { color } = useTheme();
  const { title } = glade[kind];
  const detail = closed ?? glade.seeds.price(price);
  const words = (
    <>
      <Picture kind={kind} size={68} />
      <View style={styles.words}>
        <T as="strong">{title}</T>
        {[detail, ...out].map((text) => (
          <T key={text} as="small" tone="inkSoft">
            {text}
          </T>
        ))}
      </View>
    </>
  );
  const line = [styles.row, { borderTopColor: color.line }];
  if (!can) return <View style={line}>{words}</View>;
  return (
    <Tap onPress={onPress} accessibilityLabel={[title, detail, ...out].join(". ")} style={line}>
      {words}
      <Icon name="chevron-right" color={color.brand} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderTopWidth: 1,
    paddingVertical: space.s,
  },
  words: { flex: 1, gap: 2 },
  lines: { gap: space.s },
  next: { paddingTop: space.s },
});
