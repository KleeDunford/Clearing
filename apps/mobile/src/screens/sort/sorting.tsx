import { MINUTE_MS, sortNext, startTimer, stopTimer } from "@clearing/core";
import type { SortPile } from "@clearing/core";
import type { SpotName } from "@clearing/content";
import { kitWords } from "@clearing/content/kit";
import { pileLabels, sortWords } from "@clearing/content/sort";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, More, Sheet, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter } from "@/components/motion";
import { space, useTheme } from "@/theme";
import { CarefulWith } from "../safety/careful-with";
import type { StepProps } from "./session";
import { StuckSheet } from "./stuck-sheet";
import { useScreenOn, useSorted } from "./use-timer";

const words = sortWords.sorting;
const PILES: { pile: SortPile; art: SpotName }[] = [
  { pile: "keep", art: "shelf" },
  { pile: "letGo", art: "door" },
  { pile: "maybe", art: "box" },
];

/** Stays up while they sort. The three piles are big enough to read with the phone propped up. */
export function SortingStep({ draft, move }: StepProps) {
  const { color } = useTheme();
  const [tooMuch, setTooMuch] = useState(false);
  const running = draft.timer.startedAt !== null;
  const pause = () => move((d, at) => ({ ...d, timer: stopTimer(d.timer, at) }));
  const goOn = () => move((d, at) => ({ ...d, timer: startTimer(d.timer, at) }));
  const sorted = useSorted(draft.timer);
  useScreenOn(running);

  return (
    <>
      <View>
        {PILES.map(({ pile, art }, i) => (
          <View
            key={pile}
            style={[styles.pile, i > 0 && styles.ruled, { borderTopColor: color.line }]}
          >
            <Spot name={art} size={64} />
            <View style={styles.pileText}>
              <T as="display" accessibilityRole="text">
                {pileLabels[pile].label}
              </T>
              <T as="small" tone="inkSoft">
                {pileLabels[pile].detail}
              </T>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.time}>
        <View style={styles.timeText}>
          <Icon name="clock" size={20} color={color.inkSoft} />
          <T tone="inkSoft" style={styles.shrink}>
            {(running ? words.timeSpoken : words.pausedAt)(Math.floor(sorted / MINUTE_MS))}
          </T>
        </View>
        <Button
          kind="quiet"
          icon={running ? "pause" : "play"}
          label={running ? words.pauseTime : words.startTime}
          onPress={running ? pause : goOn}
          style={styles.timeButton}
        />
      </View>
      {sorted >= draft.minutes * MINUTE_MS ? (
        <Enter>
          <T accessibilityLiveRegion="polite">{words.timeReached}</T>
        </Enter>
      ) : null}
      <View>
        <Button
          kind="quiet"
          label={words.tooMuch.open}
          onPress={() => setTooMuch(true)}
          style={styles.start}
        />
        <More label={words.tipsTitle}>
          {words.tips.map((tip) => (
            <T key={tip}>{tip}</T>
          ))}
        </More>
        <CarefulWith />
      </View>
      <TooMuchSheet
        open={tooMuch}
        onClose={() => setTooMuch(false)}
        onRest={() => {
          setTooMuch(false);
          pause();
        }}
        onStop={() => {
          setTooMuch(false);
          move(sortNext);
        }}
      />
    </>
  );
}

function TooMuchSheet({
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
    <Sheet open={open} onClose={onClose} title={tooMuch.title}>
      <T>{tooMuch.body}</T>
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
    </Sheet>
  );
}

export function SortingFooter({ draft, edit, move }: StepProps) {
  const [stuck, setStuck] = useState(false);
  return (
    <>
      <Button label={words.done} onPress={() => move(sortNext)} />
      <Button kind="secondary" label={words.stuck} onPress={() => setStuck(true)} />
      <StuckSheet
        open={stuck}
        draft={draft}
        onClose={() => setStuck(false)}
        onHelped={(reframeHelped) => {
          if (reframeHelped) edit({ reframeHelped });
          setStuck(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pile: { flexDirection: "row", alignItems: "center", gap: space.l, paddingVertical: space.m },
  ruled: { borderTopWidth: 1 },
  pileText: { flex: 1 },
  time: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: space.m,
  },
  timeText: { flexDirection: "row", alignItems: "center", gap: space.s, flexShrink: 1 },
  timeButton: { paddingHorizontal: 0 },
  shrink: { flexShrink: 1 },
  start: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
