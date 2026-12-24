import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { T } from "@/components";
import { pen } from "@/components/art/ink";
import { space, type, useTheme } from "@/theme";
import { useWordScale } from "./chart";

export interface DayRow {
  key: string;
  label: string;
  /** A stroke for each. */
  days: number;
  /** Out of this many: the others are there too, and pale. */
  of?: number;
  /** After the strokes. */
  end?: string;
}

/** About how wide a letter is, as a part of the text size. */
const LETTER = 0.56;

/** Days, each a stroke of the pen, by what they were. The row the sentence is about is darker. */
export function DayRows({
  rows,
  top,
  width,
}: {
  rows: DayRow[];
  top: string | null;
  width: number;
}) {
  const scale = useWordScale();
  const names = Math.max(...rows.map((r) => r.label.length)) * LETTER * type.small.size * scale;
  const beside = names < width * 0.45;
  return (
    <View style={beside ? styles.tight : styles.loose}>
      {rows.map((row, i) => (
        <View key={row.key} style={beside && styles.across}>
          <T as="small" style={beside && { width: names }}>
            {row.label}
          </T>
          <View style={styles.strokes}>
            <Strokes
              days={row.days}
              of={row.of ?? row.days}
              strong={row.key === top}
              seed={i + 1}
            />
            {row.end ? (
              <T as="small" tone="inkSoft">
                {row.end}
              </T>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const FIVE = 5;
/** From one stroke to the next, and the sheet a group of five is drawn on. */
const STEP = 8;
const SHEET = { width: FIVE * STEP + 4, height: 26 };

/** In groups of five, as people count on paper, so that a longer row can be taken in. */
function Strokes({
  days,
  of,
  strong,
  seed,
}: {
  days: number;
  of: number;
  strong: boolean;
  seed: number;
}) {
  const groups = Math.ceil(of / FIVE);
  return Array.from({ length: groups }, (_, g) => {
    const here = Math.min(FIVE, of - g * FIVE);
    return (
      <Five
        key={g}
        dark={Math.min(here, Math.max(0, days - g * FIVE))}
        all={here}
        strong={strong}
        seed={seed * 31 + g * 7}
      />
    );
  });
}

function Five({
  dark,
  all,
  strong,
  seed,
}: {
  dark: number;
  all: number;
  strong: boolean;
  seed: number;
}) {
  const { color } = useTheme();
  // Each leans its own way a little, as a row of them does by hand.
  const [strokes] = useState(() =>
    Array.from({ length: FIVE }, (_, i) => {
      const x = 5 + i * STEP;
      const lean = ((seed + i * 5) % 7) / 4 - 0.7;
      const top = 3 + ((seed + i * 3) % 4) / 2;
      return pen(`M${x + 1 + lean} ${top}L${x - lean} 23`, 2.6, seed + i);
    }),
  );
  return (
    <Svg width={(SHEET.width * all) / FIVE} height={SHEET.height}>
      {strokes.slice(0, all).map((d, i) => (
        <Path
          key={i}
          d={d}
          fill={i >= dark ? color.lineStrong : strong ? color.brand : color.inkSoft}
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  tight: { gap: space.xs },
  loose: { gap: space.m },
  across: { flexDirection: "row", alignItems: "center", gap: space.m },
  strokes: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    flexShrink: 1,
    columnGap: space.xs,
  },
});
