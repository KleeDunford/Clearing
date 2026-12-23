import { roomWords } from "@clearing/content/rooms";
import { stepsInOrder, toggleStep } from "@clearing/core";
import type { Room, RoomStep } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, More, T } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { AddStepSheet } from "./add-step-sheet";
import { CheckList, CheckRow } from "./check-row";

/** The room's small steps, safety first, and the finished ones folded away. */
export function Steps({ room }: { room: Room }) {
  const { color } = useTheme();
  const words = roomWords.room;
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  // What was finished before this visit is folded away. A step ticked now stays where it is, so a
  // second tap takes the tick back.
  const [before] = useState(
    () => new Set(room.steps.filter((s) => s.doneAt !== null).map((s) => s.id)),
  );
  const isPast = (s: RoomStep) => s.doneAt !== null && before.has(s.id);
  const past = stepsInOrder(room).filter(isPast);
  const here = stepsInOrder({
    ...room,
    steps: room.steps.map((s) => (isPast(s) ? s : { ...s, doneAt: null })),
  }).flatMap((s) => (isPast(s) ? [] : room.steps.filter((own) => own.id === s.id)));
  const safer = here.filter((s) => s.safety);
  const others = here.filter((s) => !s.safety);
  const ticked = here.filter((s) => s.doneAt !== null).length;

  const row = (step: RoomStep, i: number, all: RoomStep[]) => (
    <CheckRow
      key={step.id}
      on={step.doneAt !== null}
      label={step.text}
      quietWhenOn
      last={i === all.length - 1}
      onChange={() => commit(toggleStep(store.getData(), room.id, step.id, now()))}
    />
  );

  return (
    <View style={styles.wrap}>
      <T as="heading">{words.steps}</T>
      {here.length ? (
        <T as="small" tone="inkSoft">
          {words.careful}
        </T>
      ) : (
        <T tone="inkSoft">{words.noSteps}</T>
      )}
      {safer.length ? (
        <View>
          <View style={styles.label}>
            <Icon name="shield" size={18} color={color.water} />
            <T as="label" tone="water">
              {words.safety}
            </T>
          </View>
          <CheckList label={words.safety}>{safer.map(row)}</CheckList>
        </View>
      ) : null}
      {others.length ? (
        <View>
          {safer.length ? (
            <T as="label" tone="inkSoft">
              {words.others}
            </T>
          ) : null}
          <CheckList label={words.steps}>{others.map(row)}</CheckList>
        </View>
      ) : null}
      <View accessibilityLiveRegion="polite">
        {ticked ? (
          <T tone="brand">{ticked === here.length ? words.allDone : words.stepDone}</T>
        ) : null}
      </View>
      {past.length ? (
        <More label={words.done}>
          <CheckList label={words.done}>{past.map(row)}</CheckList>
        </More>
      ) : null}
      <Button
        kind={here.length ? "secondary" : "primary"}
        icon="plus"
        label={words.addStep.open}
        onPress={() => setAdding(true)}
      />
      <Button
        kind="quiet"
        icon="layers"
        label={words.sort}
        onPress={() => router.push(`/sort?room=${room.id}`)}
      />
      <AddStepSheet room={room} open={adding} onClose={() => setAdding(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m, marginTop: space.s },
  label: { flexDirection: "row", alignItems: "center", gap: space.s, paddingTop: space.s },
});
