import { feelingLabels, pauseStepWords, toOptions } from "@clearing/content/pause";
import { beliefLabels } from "@clearing/content/reframes";
import type { Rating10 } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Chips, Icon, More, RatingTen, T } from "@/components";
import { Enter } from "@/components/motion";
import { space, useTheme } from "@/theme";
import { Ask } from "../ask";
import type { StepProps } from "../flow";

export function UrgeStep({ draft, set }: StepProps) {
  const words = pauseStepWords(draft.length).urge;
  // Folded away until it is wanted, but never when there is an answer in it.
  const [showFeelings] = useState(draft.feeling !== null);
  const feelings = (
    <Chips
      single
      label={words.feelingLabel}
      options={toOptions(feelingLabels)}
      value={draft.feeling ? [draft.feeling] : []}
      onChange={([feeling = null]) => set({ feeling })}
    />
  );
  return (
    <>
      <RatingTen
        label={words.ratingLabel}
        low={words.low}
        high={words.high}
        value={draft.urgeBefore}
        onChange={(urgeBefore) => set({ urgeBefore })}
      />
      <Ask label={words.beliefsLabel}>
        <Chips
          label={words.beliefsLabel}
          options={toOptions(beliefLabels)}
          value={draft.beliefs}
          onChange={(beliefs) => set({ beliefs })}
        />
      </Ask>
      {showFeelings ? (
        <Ask label={words.feelingLabel}>{feelings}</Ask>
      ) : (
        <More label={words.feelingLabel}>{feelings}</More>
      )}
    </>
  );
}

/** The same question again, with the first answer beside the new one. */
export function UrgeAgainStep({ draft, set }: StepProps) {
  const all = pauseStepWords(draft.length);
  const words = all.urgeAgain;
  const { color } = useTheme();
  const { urgeBefore: before, urgeAfter: after } = draft;
  return (
    <>
      <RatingTen
        label={words.ratingLabel}
        low={all.urge.low}
        high={all.urge.high}
        value={after}
        onChange={(urgeAfter) => set({ urgeAfter })}
      />
      {before !== null && after !== null ? (
        <Enter style={styles.both}>
          <View style={styles.numbers}>
            <Reading label={words.before} value={before} />
            <View style={styles.then}>
              <Icon name="arrow-right" color={color.inkQuiet} />
            </View>
            <Reading label={words.now} value={after} />
          </View>
          {after < before ? <T center>{words.eased}</T> : null}
        </Enter>
      ) : null}
    </>
  );
}

function Reading({ label, value }: { label: string; value: Rating10 }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.reading}>
      <T as="number">{value}</T>
      <T as="small" tone="inkSoft">
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  both: { gap: space.l, paddingTop: space.l },
  numbers: { flexDirection: "row", justifyContent: "center", gap: space.xl },
  reading: { alignItems: "center", minWidth: 72 },
  then: { height: 50, justifyContent: "center" },
});
