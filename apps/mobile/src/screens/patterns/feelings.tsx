import { patternWords } from "@clearing/content/patterns";
import type { FeelingsAround } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import Svg from "react-native-svg";
import { T } from "@/components";
import { space, type, useTheme } from "@/theme";
import { Chart, useWordScale } from "./charts/chart";
import { Stroke } from "./charts/paint";
import { Section } from "./section";

const words = patternWords.feelings;
const SHOWN = 4;
const THICK = 14;

/** Each feeling on the days something tempted them, held up against the other days. */
export function FeelingsSection({ feelings }: { feelings: FeelingsAround }) {
  const { days, otherDays, counts, top } = feelings;
  const shown = counts.slice(0, SHOWN);
  const most = Math.max(...shown.flatMap((c) => [c.count / days, c.other / (otherDays || 1)]));
  return (
    <Section title={words.title} summary={words.summary(top)}>
      <Chart
        title={words.title}
        rows={counts.map((c) => words.row(c.key, c.count, days, c.other, otherDays))}
        draw={(width) => (
          <View style={styles.chart}>
            {otherDays > 0 && (
              <View style={styles.key}>
                <KeyLine label={words.series.those} />
                <KeyLine label={words.series.others} hollow />
              </View>
            )}
            {shown.map((c, i) => (
              <View key={c.key} style={styles.pair}>
                <T as="strong">{words.label(c.key)}</T>
                <Share
                  n={c.count}
                  of={days}
                  most={most}
                  width={width}
                  strong={c.key === top}
                  seed={i + 1}
                />
                {otherDays > 0 && (
                  <Share
                    n={c.other}
                    of={otherDays}
                    most={most}
                    width={width}
                    hollow
                    seed={i + 11}
                  />
                )}
              </View>
            ))}
          </View>
        )}
        note={words.caution}
      >
        {counts.length > SHOWN && (
          <T as="small" tone="inkSoft">
            {words.shown}
          </T>
        )}
      </Chart>
    </Section>
  );
}

/** A bar for the share of the days it was written on, and the days themselves in words. */
function Share({
  n,
  of,
  most,
  width,
  seed,
  ...look
}: {
  n: number;
  of: number;
  /** The biggest share on the chart, which gets the full width. */
  most: number;
  width: number;
  seed: number;
  strong?: boolean;
  hollow?: boolean;
}) {
  const { color } = useTheme();
  const label = words.part(n, of);
  const room = width - label.length * 0.58 * type.small.size * useWordScale() - space.m;
  const long = Math.max((n / of / most) * room, 6);
  return (
    <View style={styles.bar}>
      {n > 0 ? (
        <Svg width={long} height={THICK + 4}>
          <Stroke x={1.5} y={2} w={long - 3} h={THICK} seed={seed} {...look} />
        </Svg>
      ) : (
        // None at all is still a line at the start, so the row isn't read as missing.
        <View style={[styles.none, { backgroundColor: color.lineStrong }]} />
      )}
      <T as="small">{label}</T>
    </View>
  );
}

function KeyLine({ label, hollow }: { label: string; hollow?: boolean }) {
  return (
    <View style={styles.keyLine}>
      <Svg width={24} height={THICK + 4}>
        <Stroke x={1.5} y={2} w={21} h={THICK} hollow={hollow} />
      </Svg>
      <T as="small" style={styles.keyWords}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: space.l },
  key: { gap: space.xs },
  keyLine: { flexDirection: "row", alignItems: "center", gap: space.m },
  keyWords: { flex: 1 },
  pair: { gap: 2 },
  none: { width: 2, height: THICK, marginVertical: 2, marginRight: space.xs },
  bar: { flexDirection: "row", alignItems: "center", gap: space.s },
});
