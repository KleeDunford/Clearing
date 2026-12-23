import {
  flowerWords,
  glade,
  milestoneLine,
  partWords,
  visitorWords,
} from "@clearing/content/glade";
import { kitWords } from "@clearing/content/kit";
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
import { Button, ChoiceList, Icon, Sheet, T, Tap } from "@/components";
import type { Option } from "@/components";
import { StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";

type Kind = "flowers" | "meal" | "paths";

/** What seeds are for. Nothing here lasts except a path, and nothing is held up as missing. */
export function SeedsSheet({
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
      options: choices.guests.map((value) => ({ value, label: visitorWords(value).name })),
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
  const chosen = kind && things[kind];

  return (
    <Sheet open={open} onClose={onClose} title={glade.seeds.title}>
      <StepSwap stepKey={kind ?? "all"} direction={kind ? "forward" : "back"}>
        {kind && chosen ? (
          <>
            <T as="heading">{glade[kind].title}</T>
            <T tone="inkSoft">{glade[kind].line}</T>
            <ChoiceList
              label={glade[kind].title}
              options={chosen.options}
              value={picked}
              onChange={setPicked}
            />
            <Button
              label={picked ? chosen.button(picked) : glade[kind].title}
              disabled={!picked}
              onPress={() => picked && chosen.buy(picked)}
            />
            <Button kind="quiet" label={kitWords.goBack} onPress={() => go(null)} />
          </>
        ) : (
          <>
            <View>
              <T as="heading">{glade.seeds.have(view.seeds)}</T>
              <T tone="inkSoft">{glade.seeds.lasting}</T>
            </View>
            <View>
              {(["flowers", "meal", "paths"] as const).map((k) => (
                <Row key={k} kind={k} choice={things[k]} seeds={view.seeds} onPress={() => go(k)} />
              ))}
            </View>
            {view.flowers.length > 0 && (
              <T as="small" tone="inkSoft">
                {view.flowers
                  .map(
                    (f) =>
                      `${flowerWords(f.kind).name}: ${glade.flowers.until(
                        formatDate(f.until, { month: "long", day: "numeric" }),
                      )}`,
                  )
                  .join("\n")}
              </T>
            )}
            <View style={styles.next}>
              <T as="heading">{glade.seeds.next}</T>
              <T>{milestoneLine(nextMilestone(data, "journal"))}</T>
              <T>{milestoneLine(nextMilestone(data, "practice"))}</T>
            </View>
            <T tone="inkSoft">{glade.seeds.from}</T>
          </>
        )}
      </StepSwap>
    </Sheet>
  );
}

interface Choice {
  price: number;
  /** Why there is nothing to choose at the moment, if there isn't. */
  closed: string | null;
  options: Option<string>[];
  button: (id: string) => string;
  buy: (id: string) => void;
}

function Row({
  kind,
  choice: { price, closed },
  seeds,
  onPress,
}: {
  kind: Kind;
  choice: Choice;
  seeds: number;
  onPress: () => void;
}) {
  const { color } = useTheme();
  const { title } = glade[kind];
  const can = !closed && seeds >= price;
  const detail = closed ?? (can ? glade.seeds.price(price) : glade.seeds.short(price));
  const words = (
    <View style={styles.words}>
      <T as="strong">{title}</T>
      <T as="small" tone="inkSoft">
        {detail}
      </T>
    </View>
  );
  const line = [styles.row, { borderTopColor: color.line }];
  if (!can) return <View style={line}>{words}</View>;
  return (
    <Tap onPress={onPress} accessibilityLabel={`${title}. ${detail}`} style={line}>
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
    paddingVertical: space.m + 2,
  },
  words: { flex: 1, gap: 2 },
  next: { gap: space.s },
});
