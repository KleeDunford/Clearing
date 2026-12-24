import { lessonWords } from "@clearing/content/learn";
import { roomWords } from "@clearing/content/rooms";
import { ownReframes, ownRules, roomInFocus } from "@clearing/core";
import type { Data } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Field, T, Written } from "@/components";
import { useData } from "@/data";
import { gap, space } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { Question } from "./reading";

interface Props<B> {
  block: B;
  value: Answer | undefined;
  onChange: (value: Answer) => void;
}

/**
 * A few words of their own, on the lines of a page. What the app knows already is shown as they
 * wrote it, with a way to change it.
 */
export function Write({ block, value, told, onChange }: Props<Block<"write">> & { told: boolean }) {
  const data = useData();
  const [changing, setChanging] = useState(false);
  const text = asText(value);
  const room = block.savesTo === "room.purpose" ? roomInFocus(data) : null;
  const name = room ? <T as="heading">{room.name}</T> : null;

  if (told && block.again && text && !changing)
    return (
      <View style={styles.known}>
        <Question>{block.again}</Question>
        {name}
        <Written ruled>{text}</Written>
        <Button
          kind="quiet"
          label={lessonWords.known.change}
          onPress={() => setChanging(true)}
          style={styles.change}
        />
      </View>
    );
  // An example from the room they have in mind says more than one from ours.
  const example = room ? roomWords.kinds[room.kind].purposes[0] : block.placeholder;
  return (
    <View style={styles.known}>
      <Already data={data} block={block} />
      {name}
      <Question>{block.label}</Question>
      <Field
        multiline
        asked
        autoFocus={changing}
        label={block.label}
        help={block.help}
        placeholder={example && lessonWords.example(example)}
        value={text}
        onChangeText={onChange}
      />
    </View>
  );
}

/** At most this many: the notebook has them all. */
const SOME = 3;

/** Rules and thoughts they wrote in other places, so that they don't write one twice. */
function Already({ data, block }: { data: Data; block: Block<"write"> }) {
  const rules = block.savesTo === "ownWords.rule";
  if (!rules && block.savesTo !== "ownWords.reframe") return null;
  const others = (rules ? ownRules(data) : ownReframes(data)).filter(
    (words) => words.id !== `course:${block.id}`,
  );
  if (!others.length) return null;
  return (
    <View style={styles.already}>
      <Question>{rules ? lessonWords.known.rules : lessonWords.known.thoughts}</Question>
      {others.slice(0, SOME).map(({ id, text }) => (
        <Written key={id}>{text}</Written>
      ))}
    </View>
  );
}

/** Two short lists, side by side when there is room. Saved as [left, right]. */
export function TwoSides({ block, value, onChange }: Props<Block<"twoSides">>) {
  const wide = useWindowDimensions().width >= 620;
  const [left = "", right = ""] = asList(value);
  const sides = [
    { label: block.left, text: left, change: (text: string) => onChange([text, right]) },
    { label: block.right, text: right, change: (text: string) => onChange([left, text]) },
  ];
  const fields = sides.map(({ label, text, change }) => (
    <View key={label} style={[styles.known, wide && styles.side]}>
      {wide ? null : <Question>{label}</Question>}
      <Field multiline asked label={label} value={text} onChangeText={change} />
    </View>
  ));
  return (
    <View style={styles.wrap}>
      {block.help ? <T tone="inkSoft">{block.help}</T> : null}
      {wide ? (
        <View style={styles.known}>
          {/* In a row of their own, so that both pages start at the same height. */}
          <View style={[styles.beside, styles.labels]}>
            {sides.map(({ label }) => (
              <View key={label} style={styles.side}>
                <Question>{label}</Question>
              </View>
            ))}
          </View>
          <View style={styles.beside}>{fields}</View>
        </View>
      ) : (
        <View style={styles.sides}>{fields}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  known: { gap: gap.under },
  already: { gap: gap.under, marginBottom: space.l },
  // Words alone, so they start where the other words do.
  change: { alignSelf: "flex-start", paddingHorizontal: 0 },
  wrap: { gap: space.m },
  sides: { gap: gap.group },
  beside: { flexDirection: "row", gap: gap.group },
  labels: { alignItems: "flex-end" },
  side: { flex: 1 },
});
