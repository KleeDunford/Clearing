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

/** The lines of a notebook behind words set as "written", one under each line of them. */
export function Ruled({ children, strong }: { children: ReactNode; strong?: boolean }) {
  const { color, textScale } = useTheme();
  const { scale: grown } = useRoom();
  const [height, setHeight] = useState(0);
  // The theme's size, then the phone's own.
  const line = type.written.line * scaleOf("written", textScale) * (grown / textScale);
  const lines = Math.max(1, Math.round(height / line));
  return (
    <View onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <View style={styles.lines} aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <View
            key={i}
            style={[
              styles.line,
              {
                top: Math.round((i + 1) * line - UNDER),
                backgroundColor: strong ? color.brand : color.line,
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
  line: { position: "absolute", left: 0, right: 0, height: 1 },
});
