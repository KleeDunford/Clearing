import { flowerWords, glade, partWords } from "@clearing/content/glade";
import { feedBirds, openPart, plantFlowers, seedChoices, setOutMeal } from "@clearing/core";
import type { Change, Data, DateKey, FlowerName, PartName, VisitorName } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Line, Lines, T } from "@/components";
import { Sketch, Spot } from "@/components/art";
import { StepSwap } from "@/components/motion";
import { commit, store, useData, useToday } from "@/data";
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
  /** Nothing to pick for the birds. */
  options: PictureOption[];
  give: (id: string) => Change[];
}

/** What they can do now. What they can't isn't here, and the page doesn't speak of it. */
function choicesFor(data: Data, today: DateKey): Choice[] {
  const can = seedChoices(data, today);
  const birds: Choice = {
    kind: "birds",
    options: [],
    give: () => feedBirds(store.getData(), now()),
  };
  const others: Choice[] = [
    {
      kind: "meal",
      options: can.guests.map((value) => ({ value, label: glade.stories.caption(value) })),
      give: (id) => setOutMeal(store.getData(), id as VisitorName, now()),
    },
    {
      kind: "flowers",
      options: can.flowers.map((value) => ({
        value,
        label: flowerWords(value).name,
        detail: flowerWords(value).line,
      })),
      give: (id) => plantFlowers(store.getData(), id as FlowerName, now()),
    },
    {
      kind: "paths",
      options: can.parts.map((value) => ({
        value,
        label: partWords(value).name,
        detail: partWords(value).line,
      })),
      give: (id) => openPart(store.getData(), id as PartName, now()),
    },
  ];
  return [...(can.birds ? [birds] : []), ...others.filter((c) => c.options.length > 0)];
}

/** What the row on the Woods page names. Empty when there is nothing they can do now. */
export const kindsNow = (data: Data, today: DateKey): Kind[] =>
  choicesFor(data, today).map((c) => c.kind);

/** Something they can do for the woods: one thing, picked from the few there are now. */
export function SomethingPage({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  /** Something was planted, set out or opened: the glade says so. */
  onDone: (line: string) => void;
}) {
  const choices = choicesFor(useData(), useToday());
  // Kept as it was when it was opened, so that the page still shows it while it slides away.
  const [chosen, setChosen] = useState<Choice | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const go = (to: Choice | null) => {
    setChosen(to);
    setPicked(null);
  };
  // The birds come without a choice to make, and one path left is no choice either.
  const id = chosen && chosen.options.length < 2 ? (chosen.options[0]?.value ?? "") : picked;
  /** Asked of the newest records, so a second tap can't do it twice. */
  const give = () => {
    if (!chosen || id === null) return;
    const changes = chosen.give(id);
    if (!changes.length) return;
    void commit(changes);
    onDone(glade[chosen.kind].done(id));
  };

  return (
    <BookPage
      open={open}
      onClose={onClose}
      onBack={chosen ? () => go(null) : undefined}
      footer={
        chosen && (
          <Button
            label={id === null ? glade[chosen.kind].title : glade[chosen.kind].button(id)}
            needs={id === null && glade[chosen.kind].needs}
            onPress={give}
          />
        )
      }
    >
      <StepSwap stepKey={chosen?.kind ?? "all"} direction={chosen ? "forward" : "back"}>
        {chosen ? (
          <One choice={chosen} picked={id} onPick={setPicked} />
        ) : (
          <All choices={choices} onPick={go} />
        )}
      </StepSwap>
    </BookPage>
  );
}

function All({ choices, onPick }: { choices: Choice[]; onPick: (choice: Choice) => void }) {
  const { row } = useDrawing();
  const { title, from } = glade.something;
  return (
    <>
      <View style={styles.lines}>
        <T as="title">{title}</T>
        <T tone="inkSoft">{from}</T>
      </View>
      <Lines>
        {choices.map((choice) => (
          <Line
            key={choice.kind}
            art={<Picture kind={choice.kind} size={row} />}
            title={glade[choice.kind].title}
            detail={glade[choice.kind].line}
            onPress={() => onPick(choice)}
          />
        ))}
      </Lines>
    </>
  );
}

function One({
  choice: { kind, options },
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
        <T tone="inkSoft">{line}</T>
      </View>
      {options.length ? (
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
