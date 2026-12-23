import { lessonWords } from "@clearing/content/learn";
import { patternWords } from "@clearing/content/patterns";
import { headline, lastGuess } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T, Written } from "@/components";
import { useData, useToday } from "@/data";
import { gap } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { KeyIdea, Question } from "./reading";

/** What they said earlier in the lesson, given back where it is of use. */
export function Wrote({ block, value }: { block: Block<"wrote">; value: Answer | undefined }) {
  const words = (asList(value)[1] ?? asText(value)).trim();
  if (!words) return null;
  return (
    <View style={styles.wrote}>
      <Question>{block.before}</Question>
      <Written>{words}</Written>
      {block.after ? <T>{block.after}</T> : null}
    </View>
  );
}

/** Something their own notes say already. */
export function Told({ block }: { block: Block<"told"> }) {
  const data = useData();
  const today = useToday();
  if (block.what === "guess") {
    const last = lastGuess(data);
    return last ? <T>{lessonWords.told.guess(last)}</T> : null;
  }
  return headline(data, today).map((line) => (
    <KeyIdea key={line.code}>
      {patternWords.headline(
        line,
        line.code === "roomBetter" ? data.rooms[line.roomId]?.name : undefined,
      )}
    </KeyIdea>
  ));
}

const styles = StyleSheet.create({ wrote: { gap: gap.under } });
