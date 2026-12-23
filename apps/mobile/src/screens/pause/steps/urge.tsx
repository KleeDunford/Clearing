import { feelingLabels, pauseStepWords, toOptions } from "@clearing/content/pause";
import { beliefLabels } from "@clearing/content/reframes";
import type { Rating10 } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Chips, Group, Groups, HelpLink, Icon, More, RatingTen, T } from "@/components";
import { Enter } from "@/components/motion";
import { space, type, useTheme } from "@/theme";
import type { StepProps } from "../flow";

export function UrgeStep({ draft, set }: StepProps) {
  const words = pauseStepWords(draft.length).urge;
  // Folded away until it is wanted, but never when there is an answer in it.
  const [showFeelings] = useState(draft.feeling !== null);
  const feelings = (
    <>
      <Chips
        single
        label={words.feelingLabel}
        options={toOptions(feelingLabels)}
        value={draft.feeling ? [draft.feeling] : []}
        onChange={([feeling = null]) => set({ feeling })}
      />
      <HelpLink />
    </>
  );
  return (
    <Groups>
      <RatingTen
        label={words.ratingLabel}
        low={words.low}
        high={words.high}
        value={draft.urgeBefore}
        onChange={(urgeBefore) => set({ urgeBefore })}
      />
      <Group label={words.beliefsLabel}>
        <Chips
          label={words.beliefsLabel}
          options={toOptions(beliefLabels)}
          value={draft.beliefs}
          onChange={(beliefs) => set({ beliefs })}
        />
      </Group>
      {showFeelings ? (
        <Group label={words.feelingLabel}>{feelings}</Group>
      ) : (
        <More label={words.feelingLabel}>{feelings}</More>
      )}
    </Groups>
  );
}

/**
 * The same question again. The two answers take the place of the line under the title, so nothing
 * moves under their finger and they are in sight on any phone.
 */
export function UrgeAgainStep({ draft, set }: StepProps) {
  const all = pauseStepWords(draft.length);
  const words = all.urgeAgain;
  const { color, textScale } = useTheme();
  const { urgeBefore: before, urgeAfter: after } = draft;
  const both = before !== null && after !== null;
  return (
    <>
      <View
        accessibilityLiveRegion="polite"
        style={{ minHeight: type.number.line * textScale, justifyContent: "center" }}
      >
        <T tone="inkSoft" style={both && styles.gone} aria-hidden={both}>
          {words.help}
        </T>
        {both ? (
          <Enter style={styles.numbers}>
            <Reading label={words.before} value={before} />
            <Icon name="arrow-right" color={color.inkQuiet} />
            <Reading label={words.now} value={after} />
          </Enter>
        ) : null}
      </View>
      <RatingTen
        label={words.ratingLabel}
        low={all.urge.low}
        high={all.urge.high}
        value={after}
        onChange={(urgeAfter) => set({ urgeAfter })}
      />
      {both && after < before ? (
        <Enter>
          <T>{words.eased}</T>
        </Enter>
      ) : null}
    </>
  );
}

function Reading({ label, value }: { label: string; value: Rating10 }) {
  const { textScale } = useTheme();
  // "Before 10, Now 10" has to fit on one line of a small phone, in large text too.
  const large = textScale > 1 && {
    fontSize: type.title.size * textScale,
    lineHeight: type.title.line * textScale,
  };
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.reading}>
      <T as="small" tone="inkSoft">
        {label}
      </T>
      <T as="number" style={large}>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  gone: { opacity: 0 },
  numbers: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
  },
  reading: { flexDirection: "row", alignItems: "center", gap: space.s },
});
