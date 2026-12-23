import type { DiscomfortGap } from "@clearing/core";
import { gapLine, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space, useTheme } from "@/theme";
import type { Colors } from "@/theme";

const MARK = 36;

/**
 * The guess, the hardest moment and how it is now, on three copies of the same 0 to 10 line, so
 * what happened can be seen against what they expected. The sentence says all of it too.
 */
export function Gap({ gap }: { gap: DiscomfortGap }) {
  const { color } = useTheme();
  const { guess, hardest, now } = sortWords.gap;
  return (
    <View style={styles.wrap}>
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.lines}
      >
        <Line label={guess} at={gap.predicted} fill={color.page} text="ink" />
        <Line label={hardest} at={gap.peak} fill={color.goldWash} text="ink" />
        {gap.end !== null ? (
          <Line label={now} at={gap.end} fill={color.brand} text="onBrand" />
        ) : null}
      </View>
      <T>{gapLine(gap)}</T>
    </View>
  );
}

function Line({
  label,
  at,
  fill,
  text,
}: {
  label: string;
  at: number;
  fill: string;
  text: keyof Pick<Colors, "ink" | "onBrand">;
}) {
  const { color } = useTheme();
  return (
    <View style={styles.line}>
      <T as="small" tone="inkSoft" style={styles.label}>
        {label}
      </T>
      <View style={styles.track}>
        <View style={[styles.rule, { backgroundColor: color.lineStrong }]} />
        <View style={[styles.end, styles.start, { backgroundColor: color.lineStrong }]} />
        <View style={[styles.end, styles.stop, { backgroundColor: color.lineStrong }]} />
        <View style={styles.along}>
          <View
            style={[
              styles.mark,
              { left: `${at * 10}%`, backgroundColor: fill, borderColor: color.ink },
            ]}
          >
            <T as="label" tone={text} maxFontSizeMultiplier={1.2}>
              {at}
            </T>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.l },
  lines: { gap: space.m },
  // Beside its line when there is room, above it when there isn't.
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.m },
  label: { flexGrow: 1, flexShrink: 1, flexBasis: 136, maxWidth: 200 },
  track: { height: MARK + 4, flexGrow: 4, flexBasis: 180, justifyContent: "center" },
  rule: { height: 1.5, borderRadius: 1 },
  end: { position: "absolute", width: 1.5, height: 10, top: (MARK + 4) / 2 - 5 },
  start: { left: 0 },
  stop: { right: 0 },
  along: { position: "absolute", left: MARK / 2, right: MARK / 2, top: 2, bottom: 2 },
  mark: {
    position: "absolute",
    width: MARK,
    height: MARK,
    marginLeft: -MARK / 2,
    borderRadius: MARK / 2,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
