import { lessonWords } from "@clearing/content/learn";
import { patternWords } from "@clearing/content/patterns";
import { headline, lastGuess, safetyOpen } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T, Written } from "@/components";
import { useData, useToday } from "@/data";
import { gap, space } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { KeyIdea, Question } from "./reading";

/** What they said earlier in the lesson, given back where it is of use. */
export function Wrote({ block, value }: { block: Block<"wrote">; value: Answer | undefined }) {
  const words = asText(value).trim();
  if (!words) return null;
  return (
    <View style={styles.wrote}>
      <Question>{block.before}</Question>
      <Written>{words}</Written>
      {block.after ? <T>{block.after}</T> : null}
    </View>
  );
}

/** More would be a talking-to. */
const REPLIES = 2;

/** To the second of two sides: what they tapped or wrote there, each with something to say to it. */
export function Replies({ block, value }: { block: Block<"replies">; value: Answer | undefined }) {
  const written = (asList(value)[1] ?? "").trim();
  const lines = written.split("\n");
  const to = block.to.filter(({ line }) => lines.includes(line)).slice(0, REPLIES);
  const said = to.length ? to : [{ line: written, reply: block.own }];
  return said.map(({ line, reply }) => (
    <View key={line} style={styles.reply}>
      <Written>{line}</Written>
      <T>{reply}</T>
    </View>
  ));
}

/** Something their own notes say already. */
export function Told({ block }: { block: Block<"told"> }) {
  const data = useData();
  const today = useToday();
  if (block.what === "guess") {
    const last = lastGuess(data);
    return last ? <T>{lessonWords.told.guess(last)}</T> : null;
  }
  if (block.what === "safety") {
    const [first] = safetyOpen(data, today);
    return first ? <T>{lessonWords.told.safety(first.item)}</T> : null;
  }
  return headline(data, today).map((line) => (
    <KeyIdea key={line.code}>{patternWords.headline(line, { rooms: data.rooms })}</KeyIdea>
  ));
}

const styles = StyleSheet.create({ wrote: { gap: gap.under }, reply: { gap: space.xs } });
