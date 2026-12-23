import { patternWords } from "@clearing/content/patterns";
import type { DateKey, PracticeWeek } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { T } from "@/components";
import { space, useTheme } from "@/theme";
import { Chart } from "./charts/chart";
import { dayName, dayShort } from "./dates";
import { Section } from "./section";

const words = patternWords.practice;
const TALL = 150;
const PITCH = 15;

/** A dot for each time, because each one counts the same. Weeks away are not in the data at all. */
export function PracticeSection({
  weeks,
  total,
  today,
  totalSaid,
}: {
  weeks: PracticeWeek[];
  total: number;
  today: DateKey;
  /** The headline already says how many weeks. */
  totalSaid: boolean;
}) {
  const more = total > weeks.length ? words.shown(weeks.length) : "";
  return (
    <Section
      title={words.title}
      summary={[totalSaid ? "" : words.summary(total), more].filter(Boolean)}
    >
      <Chart
        rows={weeks.map((w) => words.row(dayName(w.start, today), w.lookBacks, w.practice))}
        draw={(width) => (
          <>
            <Dots weeks={weeks} width={width} />
            <View style={styles.dates}>
              <T as="small" tone="inkSoft">
                {dayShort(weeks[0]!.start, today)}
              </T>
              <T as="small" tone="inkSoft">
                {dayShort(weeks.at(-1)!.start, today)}
              </T>
            </View>
          </>
        )}
        note={words.about}
      >
        <View style={styles.key}>
          <KeyLine label={words.series.lookBacks} />
          <KeyLine label={words.series.practice} full />
        </View>
      </Chart>
    </Section>
  );
}

function Dots({ weeks, width }: { weeks: PracticeWeek[]; width: number }) {
  const most = Math.max(...weeks.map((w) => w.lookBacks + w.practice));
  const slot = Math.min(width / weeks.length, 56);
  const pitch = Math.min(PITCH, TALL / most, slot - 2);
  const height = most * pitch + 2;
  const left = (width - slot * weeks.length) / 2;
  return (
    <Svg width={width} height={height}>
      {weeks.flatMap((week, w) =>
        Array.from({ length: week.lookBacks + week.practice }, (_, i) => (
          <Dot
            key={`${week.start} ${i}`}
            x={left + slot * (w + 0.5)}
            y={height - 1 - pitch * (i + 0.5)}
            r={pitch * 0.36}
            full={i >= week.lookBacks}
          />
        )),
      )}
    </Svg>
  );
}

function Dot({ x, y, r, full }: { x: number; y: number; r: number; full?: boolean }) {
  const { color } = useTheme();
  return (
    <Circle
      cx={x}
      cy={y}
      r={r}
      fill={full ? color.brand : "none"}
      stroke={color.brand}
      strokeWidth={Math.min(1.75, r * 0.4)}
    />
  );
}

function KeyLine({ label, full }: { label: string; full?: boolean }) {
  return (
    <View style={styles.keyLine}>
      <Svg width={16} height={16} aria-hidden>
        <Dot x={8} y={8} r={5.4} full={full} />
      </Svg>
      <T as="small">{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  dates: { flexDirection: "row", justifyContent: "space-between", gap: space.m },
  key: { flexDirection: "row", flexWrap: "wrap", columnGap: space.xl, rowGap: space.xs },
  keyLine: { flexDirection: "row", alignItems: "center", gap: space.s },
});
