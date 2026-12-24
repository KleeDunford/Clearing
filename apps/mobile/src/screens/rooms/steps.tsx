import { roomWords } from "@clearing/content/rooms";
import { putStepBack, removeStep, stepsInOrder } from "@clearing/core";
import type { Id, Room, RoomStep } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode, Ref } from "react";
import { StyleSheet, View } from "react-native";
import type { TextInstance } from "react-native";
import { Button, Card, Icon, LinkRow, More, say, Section, T, Tick } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { gap, space, useTheme } from "@/theme";
import { AddStepSheet } from "./add-step-sheet";
import { CheckList, CheckRow } from "./check-row";
import { tickStep } from "./finish";

const words = roomWords.room;

/** The next small step on a card, with the others under it and the finished ones folded away. */
export function Steps({ room }: { room: Room }) {
  const [adding, setAdding] = useState(false);
  // The step they have this minute said is done. It has the card to itself until they go on.
  const [justDone, setJustDone] = useState<Id | null>(null);
  // Words that were in the box when the sheet was closed. They are on the list, and can come off.
  const [kept, setKept] = useState<Id | null>(null);
  // What was finished before this visit is folded away. A step ticked now stays where it is, so a
  // second tap takes the tick back.
  const [before] = useState(
    () => new Set(room.steps.filter((s) => s.doneAt !== null).map((s) => s.id)),
  );
  // An idea can be picked from the sheet again. Their own words are nowhere else.
  const ideas = roomWords.kinds[room.kind].steps.map((s) => s.text);
  const taken = useTakenOff(room).filter((s) => !ideas.includes(s.text));
  const isPast = (s: RoomStep) => s.doneAt !== null && before.has(s.id);
  const past = stepsInOrder(room).filter(isPast);
  const here = stepsInOrder({
    ...room,
    steps: room.steps.filter((s) => !isPast(s)).map((s) => ({ ...s, doneAt: null })),
  }).map((s) => room.steps.find((own) => own.id === s.id)!);
  const next = here.find((s) => s.doneAt === null);
  const done = here.find((s) => s.id === justDone && s.doneAt !== null);
  const onCard = done ?? next;
  const others = here.filter((s) => s !== onCard);
  const keptStep = here.find((s) => s.id === kept && s.doneAt === null);

  const tick = (step: RoomStep) => commit(tickStep(store.getData(), room, step, now()));
  const row = (step: RoomStep, i: number, all: RoomStep[]) => (
    <CheckRow
      key={step.id}
      on={step.doneAt !== null}
      label={step.text}
      last={i === all.length - 1}
      onChange={() => void tick(step)}
    />
  );

  return (
    <View style={styles.wrap}>
      <Card>
        {done ? (
          <StepDone
            room={room}
            step={done}
            more={!!next}
            onNext={() => setJustDone(null)}
            onUndo={() => {
              setJustDone(null);
              void tick(done);
            }}
          />
        ) : next ? (
          <>
            <T as="heading">{words.step}</T>
            {next.safety ? <SafetyFirst /> : null}
            <T>{next.text}</T>
            <Button
              label={words.didIt}
              onPress={() => {
                setJustDone(next.id);
                void tick(next);
                say([words.stepDone, words.stopOrGo].join(". "));
              }}
            />
          </>
        ) : (
          <>
            <T>{words.noSteps}</T>
            <Button icon="plus" label={words.addStep.open} onPress={() => setAdding(true)} />
          </>
        )}
      </Card>
      {next ? (
        <T as="small" tone="inkSoft">
          {words.careful}
        </T>
      ) : null}

      {taken.map((step) => (
        <LinkRow
          key={step.id}
          boxed
          quiet
          title={words.isOff(step.text)}
          detail={words.putBack}
          right="rotate-ccw"
          onPress={() => {
            void commit(putStepBack(store.getData(), room.id, step, now()));
            say(words.addStep.added);
          }}
        />
      ))}
      {keptStep ? (
        <LinkRow
          boxed
          quiet
          title={words.isOn(keptStep.text)}
          detail={words.takeOff}
          right="x"
          onPress={() => {
            void commit(removeStep(store.getData(), room.id, keptStep.id, now()));
            say(words.addStep.off);
          }}
        />
      ) : null}

      {others.length ? (
        <Section title={words.others}>
          <CheckList label={words.others}>{others.map(row)}</CheckList>
        </Section>
      ) : null}
      {onCard ? (
        <Button
          kind="secondary"
          icon="plus"
          label={words.addStep.open}
          onPress={() => setAdding(true)}
        />
      ) : null}
      {past.length ? (
        <More label={words.done}>
          <CheckList label={words.done}>{past.map(row)}</CheckList>
        </More>
      ) : null}
      <AddStepSheet room={room} open={adding} onClose={() => setAdding(false)} onKept={setKept} />
    </View>
  );
}

/** One step is a good place to stop. Nothing here asks for the next. */
function StepDone({
  room,
  step,
  more,
  onNext,
  onUndo,
}: {
  room: Room;
  step: RoomStep;
  more: boolean;
  onNext: () => void;
  onUndo: () => void;
}) {
  const router = useRouter();
  return (
    <>
      <Done title={more ? words.stepDone : words.allDone}>{step.text}</Done>
      <T>{more ? words.stopOrGo : words.tryIt}</T>
      <View style={styles.buttons}>
        {more ? (
          <Button kind="secondary" label={words.another} onPress={onNext} />
        ) : (
          <Button
            kind="secondary"
            label={words.rate}
            onPress={() => router.push(`/room/${room.id}?rate=room`)}
          />
        )}
        <Button kind="quiet" label={words.undo} onPress={onUndo} />
      </View>
    </>
  );
}

/** A tick, "Step done", and the step it was. `heading` is for moving focus there. */
export function Done({
  title,
  heading,
  children,
}: {
  title: string;
  heading?: Ref<TextInstance>;
  children: ReactNode;
}) {
  return (
    <View style={styles.done}>
      <View style={styles.doneTitle}>
        <Tick size={30} />
        <T ref={heading} as="heading" style={styles.words}>
          {title}
        </T>
      </View>
      <T as="small" tone="inkSoft">
        {children}
      </T>
    </View>
  );
}

function SafetyFirst() {
  const { color } = useTheme();
  return (
    <View style={styles.safety}>
      <Icon name="shield" size={18} color={color.water} />
      <T as="label" tone="water">
        {words.safety}
      </T>
    </View>
  );
}

/** Steps that were on the list since this page opened and aren't now. Each can be put back. */
function useTakenOff({ steps }: Room): RoomStep[] {
  const [seen, setSeen] = useState<{ steps: readonly RoomStep[]; gone: RoomStep[] }>({
    steps,
    gone: [],
  });
  if (seen.steps === steps) return seen.gone;
  const gone = [...seen.gone, ...seen.steps].filter((s) => !steps.some((own) => own.id === s.id));
  setSeen({ steps, gone });
  return gone;
}

const styles = StyleSheet.create({
  wrap: { gap: space.l },
  safety: { flexDirection: "row", alignItems: "center", gap: space.s },
  buttons: { gap: gap.under },
  done: { gap: space.xs },
  doneTitle: { flexDirection: "row", alignItems: "center", gap: space.s },
  words: { flex: 1 },
});
