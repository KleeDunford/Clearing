import { patternWords } from "@clearing/content/patterns";
import { roomWords } from "@clearing/content/rooms";
import { ROOM_USES } from "@clearing/core";
import type { RoomUse } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { T } from "@/components";
import { pen } from "@/components/art/ink";
import { space, useTheme } from "@/theme";
import { ByHand } from "./by-hand";
import { useWordScale } from "./chart";

/** The five answers about a room as they stand on its question, and the two that were theirs. */
export function ThenNow({ from, to }: { from: RoomUse; to: RoomUse }) {
  const scale = useWordScale();
  const { then, now } = patternWords.pen;
  return (
    <View style={styles.rows}>
      {ROOM_USES.map((use) => {
        const theirs = use === from || use === to;
        return (
          <View key={use} style={styles.row}>
            <View style={[styles.margin, { width: 44 * scale }]}>
              {use === from ? <ByHand>{then}</ByHand> : null}
              {use === to ? <ByHand strong>{now}</ByHand> : null}
            </View>
            <Mark theirs={theirs} now={use === to} seed={use} />
            <T as="small" tone={theirs ? "ink" : "inkQuiet"} style={styles.answer}>
              {roomWords.card.use(use)}
            </T>
          </View>
        );
      })}
    </View>
  );
}

/** A tick of the pen from the word in the margin to the answer. */
function Mark({ theirs, now, seed }: { theirs: boolean; now: boolean; seed: number }) {
  const { color } = useTheme();
  const [d] = useState(() => pen("M2 8R8 6.5 18 8", 2.4, seed));
  return (
    <Svg width={20} height={14}>
      {theirs && <Path d={d} fill={now ? color.brand : color.inkSoft} />}
    </Svg>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space.xs },
  row: { flexDirection: "row", alignItems: "center", gap: space.s },
  margin: { alignItems: "flex-end" },
  answer: { flex: 1 },
});
