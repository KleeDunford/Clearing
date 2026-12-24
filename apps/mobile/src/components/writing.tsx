import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { type, useRoom, useTheme } from "@/theme";
import { scaleOf, T } from "./text";
import type { TProps } from "./text";

/**
 * Something a person said or wrote, in the serif italic: their own words, or a visitor's.
 * `ruled` puts the lines of a notebook under it, for the pages of the notebook.
 */
export function Written({ ruled, ...rest }: Omit<TProps, "as"> & { ruled?: boolean }) {
  const words = <T {...rest} as="written" />;
  return ruled ? <Ruled>{words}</Ruled> : words;
}

/**
 * The lines of a notebook behind words set as "written", one under each line of them. Under what
 * has been written they are faint. Where somebody can write (`to`), they are as strong as the
 * border of a box would be, and stronger while they do.
 */
export function Ruled({
  children,
  to,
  above = 0,
  below = 0,
}: {
  children: ReactNode;
  to?: "write" | "writing" | "error";
  /** Room inside, over the first line of words and under the last. */
  above?: number;
  below?: number;
}) {
  const { color, textScale } = useTheme();
  const { scale: grown } = useRoom();
  const [height, setHeight] = useState(0);
  // The theme's size, then the phone's own.
  const line = type.written.line * scaleOf("written", textScale) * (grown / textScale);
  const lines = Math.max(1, Math.round((height - above - below) / line));
  const ink = {
    write: color.lineStrong,
    writing: color.brand,
    error: color.clay,
  };
  return (
    <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <View style={styles.lines} aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <View
            key={i}
            style={[
              styles.line,
              {
                top: Math.round(above + (i + 1) * line - UNDER),
                height: to === "writing" || to === "error" ? 2 : 1,
                backgroundColor: to ? ink[to] : color.line,
              },
            ]}
          />
        ))}
      </View>
      {children}
    </View>
  );
}

/** From the foot of a line of words to the rule they stand on. */
const UNDER = 5;

const styles = StyleSheet.create({
  lines: { ...StyleSheet.absoluteFill, overflow: "visible", pointerEvents: "none" },
  line: { position: "absolute", left: 0, right: 0 },
});
