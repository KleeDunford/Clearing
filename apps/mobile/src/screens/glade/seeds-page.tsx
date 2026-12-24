import { flowerWords, glade, partWords } from "@clearing/content/glade";
import {
  feedBirds,
  journalDateFor,
  openPart,
  plantFlowers,
  PRICES,
  seedChoices,
  setOutMeal,
} from "@clearing/core";
import type { Change, Data, FlowerName, PartName, VisitorName } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Line, Lines, More, T } from "@/components";
import { Sketch, Spot } from "@/components/art";
import { StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space, useDrawing } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";
import { Packet } from "./art/packet";
import { partDrawings } from "./art/parts";
import { BookPage } from "./parts/book-page";
import { PictureChoice } from "./parts/picture-choice";
import type { PictureOption } from "./parts/picture-choice";

type Kind = "flowers" | "birds" | "meal" | "paths";

interface Choice {
  kind: Kind;
  uses: number;
  /** Nothing to pick for the birds. Null while this can't be done, however many seeds there are. */
  options: PictureOption[] | null;
  plant: (id: string) => Change[];
}

function choicesFor(data: Data): Choice[] {
  const can = seedChoices(data, journalDateFor(now()));
  const some = (options: PictureOption[]) => (options.length ? options : null);
  return [
    {
      kind: "birds",
      uses: PRICES.birds,
      options: can.birds ? [] : null,
      plant: () => feedBirds(store.getData(), now()),
    },
    {
      kind: "meal",
      uses: PRICES.meal,
      options: some(can.guests.map((value) => ({ value, label: glade.stories.caption(value) }))),
      plant: (id) => setOutMeal(store.getData(), id as VisitorName, now()),
    },
    {
      kind: "flowers",
      uses: PRICES.flowers,
      options: some(
        can.flowers.map((value) => ({
          value,
          label: flowerWords(value).name,
          detail: flowerWords(value).line,
        })),
      ),
      plant: (id) => plantFlowers(store.getData(), id as FlowerName, now()),
    },
    {
      kind: "paths",
      uses: PRICES.part,
      options: some(
        can.parts.map((value) => ({
          value,
          label: partWords(value).name,
          detail: partWords(value).line,
        })),
      ),
      plant: (id) => openPart(store.getData(), id as PartName, now()),
    },
  ];
}

/** What they can do with their seeds right now, if anything. */
export const canPlant = (data: Data, seeds: number) =>
  choicesFor(data).some((c) => c.options && c.uses <= seeds);

/**
 * What seeds become. It holds what they can do now, and one quiet line about the rest: nothing to
 * save up for, and no number that is missing.
 */
export function SeedsPage({
  open,
  seeds,
  onClose,
  onDone,
}: {
  open: boolean;
  seeds: number;
  onClose: () => void;
  /** Something was planted, set out or opened: the glade says so. */
  onDone: (line: string) => void;
}) {
  const choices = choicesFor(useData());
  const [kind, setKind] = useState<Kind | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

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
    onDone(glade[chosen.kind].done(id));
  };

  return (
    <BookPage
      open={open}
      onClose={onClose}
      onBack={kind ? () => go(null) : undefined}
      footer={
        chosen && (
          <Button
            label={id === null ? glade[chosen.kind].title : glade[chosen.kind].button(id)}
            needs={id === null && glade[chosen.kind].needs}
            onPress={plant}
          />
        )
      }
    >
      <StepSwap stepKey={kind ?? "all"} direction={kind ? "forward" : "back"}>
        {chosen ? (
          <One choice={chosen} picked={id} onPick={setPicked} />
        ) : (
          <All choices={choices} seeds={seeds} onPick={go} />
        )}
      </StepSwap>
    </BookPage>
  );
}

function All({
  choices,
  seeds,
  onPick,
}: {
  choices: Choice[];
  seeds: number;
  onPick: (kind: Kind) => void;
}) {
  const { row } = useDrawing();
  const { plant, yours, have, uses, later, few, allOut, from, more } = glade.seeds;
  const there = choices.filter((c) => c.options);
  const now = there.filter((c) => c.uses <= seeds);
  const notYet = there.filter((c) => c.uses > seeds).map((c) => glade[c.kind].some);
  const rest = !there.length ? allOut : !now.length ? few : notYet.length ? later(notYet) : null;
  return (
    <>
      <View style={styles.lines}>
        <T as="title">{now.length ? plant : yours}</T>
        <T tone="inkSoft">{have(seeds)}</T>
      </View>
      {now.length > 0 && (
        <Lines>
          {now.map((c) => (
            <Line
              key={c.kind}
              art={<Picture kind={c.kind} size={row} />}
              title={glade[c.kind].title}
              detail={`${glade[c.kind].line} ${uses(c.uses)}`}
              onPress={() => onPick(c.kind)}
            />
          ))}
        </Lines>
      )}
      {rest ? <T tone="inkSoft">{rest}</T> : null}
      <View style={styles.lines}>
        <T tone="inkSoft">{from}</T>
        <More label={more.label}>
          <View style={styles.lines}>
            {more.lines.map((line) => (
              <T key={line} tone="inkSoft">
                {line}
              </T>
            ))}
          </View>
        </More>
      </View>
    </>
  );
}

function One({
  choice: { kind, uses, options },
  picked,
  onPick,
}: {
  choice: Choice;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const { ask, line } = glade[kind];
  return (
    <>
      <View style={styles.lines}>
        <T as="title">{ask}</T>
        <T tone="inkSoft">{`${line} ${glade.seeds.uses(uses)}`}</T>
      </View>
      {options?.length ? (
        <PictureChoice
          label={ask}
          options={options}
          value={picked}
          onChange={onPick}
          picture={(option, size) => <Picture kind={kind} id={option} size={size} />}
        />
      ) : (
        <View style={styles.middle}>
          <Picture kind={kind} size={220} />
        </View>
      )}
    </>
  );
}

function Picture({ kind, id, size }: { kind: Kind; id?: string; size: number }) {
  // The flowers on the packet are the ones the words name. With nothing named, it is any seeds.
  if (kind === "flowers") return <Packet kind={id} size={size} />;
  if (kind === "paths" && id) return <Sketch drawing={partDrawings[id as PartName]} size={size} />;
  if (id && isVisitor(id)) return <VisitorPortrait id={id} size={size} />;
  return <Spot name={kind === "paths" ? "gate" : kind} size={size} />;
}

const styles = StyleSheet.create({
  lines: { gap: space.s },
  middle: { alignItems: "center" },
});
