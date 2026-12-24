import { MINUTE_MS, sortNext, sortStop, startTimer, stopTimer } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { sortWords } from "@clearing/content/sort";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Button, LinkRow, Sheet, T } from "@/components";
import { gap, space, useRoom } from "@/theme";
import { HelpSheet } from "./help-sheet";
import { PileRows } from "./pile-rows";
import type { StepProps } from "./session";
import { useSorted } from "./use-timer";

const words = sortWords.sorting;

/** Stays up while they sort: the piles, the time, and one row for when it gets hard to decide. */
export function SortingStep(step: StepProps) {
  const { draft, edit, move } = step;
  const [helping, setHelping] = useState(false);
  const { apart } = useButtons();
  const running = draft.timer.startedAt !== null;
  const minutes = Math.floor(useSorted(draft.timer) / MINUTE_MS);

  return (
    <View style={styles.step}>
      <PileRows />
      <View>
        <View style={styles.time}>
          <T style={styles.shrink}>{(running ? words.timeSpoken : words.pausedAt)(minutes)}</T>
          <Button
            kind="quiet"
            label={running ? words.pauseTime : words.startTime}
            onPress={() =>
              move((d, at) => ({ ...d, timer: (running ? stopTimer : startTimer)(d.timer, at) }))
            }
            style={styles.timeButton}
          />
        </View>
        <LinkRow
          boxed
          spot="hands"
          title={words.helpWith.open}
          detail={words.helpWith.detail}
          onPress={() => setHelping(true)}
        />
      </View>
      {apart ? <Done {...step} /> : null}
      <HelpSheet
        open={helping}
        draft={draft}
        onClose={() => setHelping(false)}
        onHelped={(reframeHelped) => {
          if (reframeHelped) edit({ reframeHelped });
          setHelping(false);
        }}
      />
    </View>
  );
}

/**
 * "It's too much right now" is on screen the whole time, whatever the phone. On a wide and low
 * screen (a phone on its side, a laptop) the two buttons are next to each other. With large words on
 * a small phone, the other one gives way and comes after the page.
 */
function useButtons() {
  const { width, height } = useRoom();
  const beside = height < 900 && width >= 560;
  return { beside, apart: height < 520 && !beside };
}

export const sortingButtons = (step: StepProps) => ({ footer: <SortingButtons {...step} /> });

/**
 * Outlined like the button under it until the time is up: the piles are the page. It works the
 * whole time.
 */
const Done = ({ reached, move, style }: StepProps & { style?: StyleProp<ViewStyle> }) => (
  <Button
    kind={reached ? "primary" : "secondary"}
    label={words.done}
    onPress={() => move(sortNext)}
    style={style}
  />
);

function SortingButtons(step: StepProps) {
  const { move } = step;
  const [tooMuch, setTooMuch] = useState(false);
  const { beside, apart } = useButtons();
  const fill = beside ? styles.fill : undefined;
  return (
    <View style={[styles.buttons, beside && styles.beside]}>
      {apart ? null : <Done {...step} style={fill} />}
      <Button
        kind="secondary"
        label={words.tooMuch.open}
        onPress={() => setTooMuch(true)}
        style={fill}
      />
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
  },
  timeButton: { paddingHorizontal: 0 },
  shrink: { flexShrink: 1 },
  buttons: { gap: space.s },
  beside: { flexDirection: "row" },
  fill: { flex: 1 },
});
