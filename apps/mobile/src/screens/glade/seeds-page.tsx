import { flowerWords, glade, partWords } from "@clearing/content/glade";
import {
  feedBirds,
  formatDate,
  journalDateFor,
  openPart,
  plantFlowers,
  PRICES,
  seedChoices,
  setOutMeal,
  TIN,
} from "@clearing/core";
import type { Change, DateKey, FlowerName, GladeView, PartName, VisitorName } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Section, spoken, T, Tap } from "@/components";
import { StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";
import { LooseSeeds, Packet } from "./art/packet";
import { BookPage } from "./parts/book-page";
import { PictureChoice } from "./parts/picture-choice";
import type { PictureOption } from "./parts/picture-choice";
import { usePlates } from "./parts/plates";
import { Bit, PartBit } from "./picture/bits";

type Kind = "flowers" | "birds" | "meal" | "paths";

interface Choice {
  kind: Kind;
  takes: number;
  /** What is out there now, for as long as it lasts. */
  out: string[];
  /** Null when there is nothing left to choose until that is over. */
  options: PictureOption[] | null;
  button: (id: string) => string;
  plant: (id: string) => Change[];
  done: (id: string) => string;
}

/**
 * What seeds become: a gardener's page. Every row can be opened, with seeds enough or without, and
 * a kind that has nothing to give right now is left out. Nothing here says what is still to come.
 */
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
  const can = seedChoices(data, journalDateFor(now()));
  const { seeds } = view;

  const choices: Choice[] = [
    {
      kind: "flowers",
      takes: PRICES.flowers,
      out: view.flowers
        .filter((f) => flowerWords(f.kind))
        .map((f) => glade.flowers.until(f.kind, day(f.until))),
      options: can.flowers.length
        ? can.flowers.map((value) => ({
            value,
            label: flowerWords(value).name,
            detail: flowerWords(value).line,
          }))
        : null,
      button: glade.flowers.button,
      plant: (id) => plantFlowers(store.getData(), id as FlowerName, now()),
      done: glade.flowers.done,
    },
    {
      kind: "birds",
      takes: PRICES.birds,
      out: view.birds ? [glade.birds.until(day(view.birds))] : [],
      options: can.birds ? [] : null,
      button: () => glade.birds.title,
      plant: () => feedBirds(store.getData(), now()),
      done: () => glade.birds.done,
    },
    {
      kind: "meal",
      takes: PRICES.meal,
      out: view.meal ? [glade.meal.done(view.meal)] : [],
      options: can.guests.length
        ? can.guests.map((value) => ({ value, label: glade.stories.caption(value) }))
        : null,
      button: glade.meal.button,
      plant: (id) => setOutMeal(store.getData(), id as VisitorName, now()),
      done: glade.meal.done,
    },
    {
      kind: "paths",
      takes: PRICES.part,
      out: [],
      options: can.parts.length
        ? can.parts.map((value) => ({
            value,
            label: partWords(value).name,
            detail: partWords(value).line,
          }))
        : null,
      button: glade.paths.button,
      plant: (id) => openPart(store.getData(), id as PartName, now()),
      done: glade.paths.done,
    },
  ];

  const go = (to: Kind | null) => {
    setKind(to);
    setPicked(null);
  };
  const chosen = choices.find((c) => c.kind === kind);
  // The birds come without a choice to make, and one path left is no choice either.
  const id =
    chosen?.options && chosen.options.length < 2 ? (chosen.options[0]?.value ?? "") : picked;
  /** One of these at a time, so a second tap can't spend twice. */
  const plant = () => {
    if (!chosen || id === null) return;
    const changes = chosen.plant(id);
    if (!changes.length) return;
    void commit(changes);
    onDone(chosen.done(id));
  };
  const few = chosen && chosen.takes > seeds && glade.seeds.few(chosen.takes - seeds);

  return (
    <BookPage
      open={open}
      onClose={onClose}
      onBack={kind ? () => go(null) : undefined}
      footer={
        chosen && (
          <Button
            label={id === null ? glade[chosen.kind].title : chosen.button(id)}
            needs={few || (id === null && glade.seeds.choose)}
            onPress={plant}
          />
        )
      }
    >
      <StepSwap stepKey={kind ?? "all"} direction={kind ? "forward" : "back"}>
        {chosen ? (
          <>
            <View style={styles.lines}>
              <T as="title">{glade[chosen.kind].title}</T>
              <T tone="inkSoft">{glade[chosen.kind].line}</T>
              <Takes seeds={chosen.takes} />
            </View>
            {chosen.options?.length ? (
              <PictureChoice
                label={glade[chosen.kind].title}
                options={chosen.options}
                value={id}
                onChange={setPicked}
                picture={(option, size) => <Picture kind={chosen.kind} id={option} size={size} />}
              />
            ) : (
              <View style={styles.middle}>
                <Picture kind={chosen.kind} size={260} />
              </View>
            )}
          </>
        ) : (
          <>
            <T as="title">{glade.seeds.title}</T>
            <View style={styles.tin}>
              <T as="strong">{glade.seeds.have(seeds)}</T>
              {seeds > 0 && <LooseSeeds count={seeds} size={20} />}
            </View>
            <Section title={glade.seeds.choose}>
              <View>
                {choices
                  .filter((c) => c.options || c.out.length)
                  .map((c) => (
                    <Row key={c.kind} choice={c} onPress={() => go(c.kind)} />
                  ))}
              </View>
            </Section>
            <Section title={glade.seeds.from.title}>
              <T tone="inkSoft">{glade.seeds.from.line}</T>
              <T tone="inkSoft">{glade.seeds.from.full(TIN)}</T>
            </Section>
          </>
        )}
      </StepSwap>
    </BookPage>
  );
}

const day = (date: DateKey) => formatDate(date, { month: "long", day: "numeric" });

/** How many it takes, drawn. The number is read out in their place. */
function Takes({ seeds }: { seeds: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={glade.seeds.takes(seeds)}>
      <LooseSeeds count={seeds} size={16} />
    </View>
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
  // Drawn standing on the floor of its square. This lifts it to the middle.
  return (
    <View style={{ transform: [{ translateY: -size * 0.26 }] }}>
      <Bit name={kind === "birds" ? "birds" : "meal"} size={size} phase={phase} />
    </View>
  );
}

function Row({ choice, onPress }: { choice: Choice; onPress: () => void }) {
  const { color } = useTheme();
  const { narrow } = usePlates();
  const { kind, takes, out, options } = choice;
  const { title, line } = glade[kind];
  // While it is out there, what it is doing says more than what it would do.
  const details = out.length ? out : [line];
  const style = [styles.row, { borderTopColor: color.line }];
  const inside = (
    <>
      <Picture kind={kind} size={narrow ? 64 : 92} />
      <View style={styles.words}>
        <T as="strong">{title}</T>
        {details.map((text) => (
          <T key={text} as="small" tone="inkSoft">
            {text}
          </T>
        ))}
        {options && <LooseSeeds count={takes} size={13} />}
      </View>
    </>
  );
  if (!options) return <View style={style}>{inside}</View>;
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={spoken(title, ...details, glade.seeds.takes(takes))}
      style={style}
    >
      {inside}
      <Icon name="chevron-right" color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  lines: { gap: space.s },
  tin: { gap: space.s },
  middle: { alignItems: "center", marginBottom: -40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.l,
    borderTopWidth: 1,
    paddingVertical: space.m,
  },
  words: { flex: 1, gap: space.xs },
});
