import { MINUTE_MS, sortNext, sortStop, startTimer, stopTimer } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { sortTips, sortWords } from "@clearing/content/sort";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Button, LinkRow, Sheet, T } from "@/components";
import { gap, space, useRoom } from "@/theme";
import { CarefulWith } from "../safety/careful-with";
import { PileRows } from "./pile-rows";
import type { StepProps } from "./session";
import { StuckSheet } from "./stuck-sheet";
import { useSorted } from "./use-timer";

const words = sortWords.sorting;

/**
 * Stays up while they sort at the table. The time is at the top and what helps is at the bottom, both
 * in sight without scrolling. What goes in which pile is between them, to look at.
 */
export function SortingStep(step: StepProps) {
  const { draft, move } = step;
  const [tips, setTips] = useState(false);
  const { apart } = useButtons();
  const running = draft.timer.startedAt !== null;
  const minutes = Math.floor(useSorted(draft.timer) / MINUTE_MS);

  return (
    <View style={styles.step}>
      <View style={styles.time}>
        <T as="strong" style={styles.shrink}>
          {(running ? words.timeSpoken : words.pausedAt)(minutes)}
        </T>
        <Button
          kind="quiet"
          label={running ? words.pauseTime : words.startTime}
          onPress={() =>
            move((d, at) => ({ ...d, timer: (running ? stopTimer : startTimer)(d.timer, at) }))
          }
          style={styles.timeButton}
        />
      </View>
      {apart ? (
        <View style={styles.buttons}>
          <Done {...step} />
          <Stuck {...step} />
        </View>
      ) : null}
      <PileRows />
      <LinkRow
        boxed
        title={words.helpWith.open}
        detail={words.helpWith.detail}
        onPress={() => setTips(true)}
      />
      <Sheet open={tips} onClose={() => setTips(false)} title={words.helpWith.open}>
        <View style={styles.tips}>
          {sortTips(draft.category).map((tip) => (
            <T key={tip}>{tip}</T>
          ))}
        </View>
        <CarefulWith />
      </Sheet>
    </View>
  );
}

/**
 * "I'm stuck on one thing" and "It's too much right now" are in sight the whole time. On a wide and
 * low screen (a phone on its side, a laptop) all three buttons are next to each other. With large
 * words on a small phone only "too much" stays down there, and the others are right under the time.
 */
function useButtons() {
  const { width, height } = useRoom();
  const beside = height < 900 && width >= 620;
  return { beside, apart: height < 520 && !beside };
}

export const sortingButtons = (step: StepProps) => ({ footer: <SortingButtons {...step} /> });

type InPlace = StepProps & { style?: StyleProp<ViewStyle> };

/** Outlined like the others until the time is up. It works the whole time. */
const Done = ({ notice, move, style }: InPlace) => (
  <Button
    kind={notice ? "primary" : "secondary"}
    label={words.done}
    onPress={() => move(sortNext)}
    style={style}
  />
);

function Stuck({ draft, edit, style }: InPlace) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button kind="secondary" label={words.stuck} onPress={() => setOpen(true)} style={style} />
      <StuckSheet
        open={open}
        draft={draft}
        onClose={() => setOpen(false)}
        onHelped={(reframeHelped) => {
          if (reframeHelped) edit({ reframeHelped });
          setOpen(false);
        }}
      />
    </>
  );
}

function SortingButtons(step: StepProps) {
  const { move } = step;
  const [tooMuch, setTooMuch] = useState(false);
  const { beside, apart } = useButtons();
  return (
    <View style={[styles.buttons, beside && styles.beside]}>
      {apart ? null : <Done {...step} style={beside ? styles.fill : styles.whole} />}
      <View style={[styles.beside, beside && styles.two]}>
        {apart ? null : <Stuck {...step} style={styles.fill} />}
        <Button
          kind="secondary"
          label={words.tooMuch.open}
          onPress={() => setTooMuch(true)}
          style={styles.fill}
        />
      </View>
      <TooMuch
        open={tooMuch}
        onClose={() => setTooMuch(false)}
        onRest={() => {
          setTooMuch(false);
          move((d, at) => ({ ...d, timer: stopTimer(d.timer, at) }));
        }}
        onStop={() => {
          setTooMuch(false);
          move(sortStop);
        }}
      />
    </View>
  );
}

/** Stopping is the solid button here. It leads to the last page and asks nothing on the way. */
function TooMuch({
  open,
  onClose,
  onRest,
  onStop,
}: {
  open: boolean;
  onClose: () => void;
  onRest: () => void;
  onStop: () => void;
}) {
  const router = useRouter();
  const { tooMuch } = words;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={tooMuch.title}
      buttons={
        <>
          <Button label={tooMuch.stop} onPress={onStop} />
          <Button label={tooMuch.rest} kind="secondary" onPress={onRest} />
          <Button
            kind="quiet"
            icon="life-buoy"
            label={kitWords.help}
            onPress={() => {
              onRest();
              router.push("/help");
            }}
          />
        </>
      }
    >
      <T>{tooMuch.body}</T>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  step: { gap: gap.group },
  time: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: space.m,
    // The button brings air of its own.
    marginBottom: -space.m,
  },
  timeButton: { paddingHorizontal: 0 },
  shrink: { flexShrink: 1 },
  tips: { gap: space.m },
  buttons: { gap: space.s },
  beside: { flexDirection: "row", gap: space.s },
  two: { flex: 2 },
  // As wide as the two under it.
  whole: { maxWidth: "100%" },
  fill: { flex: 1, paddingHorizontal: space.s },
});
