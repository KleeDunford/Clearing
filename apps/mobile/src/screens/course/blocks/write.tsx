import { lessonWords } from "@clearing/content/learn";
import { roomWords } from "@clearing/content/rooms";
import { ownReframes, ownRules, roomInFocus } from "@clearing/core";
import type { Data } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Field, PickOrWrite, T, TickList, Written } from "@/components";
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
 * A few words of their own: ready ones to tap where there are any, and one line that grows as they
 * write. What the app knows already is shown as they wrote it, with a way to change it.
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
  // For a room they have picked, what people use such a room for.
  const ideas = room ? roomWords.kinds[room.kind].purposes : block.ideas;
  return (
    <View style={styles.known}>
      <Already data={data} block={block} />
      {name}
      <Question>{block.label}</Question>
      {ideas && block.help ? <T tone="inkSoft">{block.help}</T> : null}
      {ideas ? (
        <PickOrWrite
          label={block.label}
          ideas={ideas}
          own={{ label: lessonWords.own }}
          ownFirst={room?.kind === "other"}
          value={text}
          onChange={onChange}
        />
      ) : (
        <Field
          asked
          autoFocus={changing}
          label={block.label}
          help={block.help}
          placeholder={block.placeholder && lessonWords.example(block.placeholder)}
          value={text}
          onChangeText={onChange}
        />
      )}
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

/**
 * Two short lists, side by side when there is room: ready lines to tap, and one to write on. Saved as
 * [left, right], each as the lines they picked with their own under them.
 */
export function TwoSides({ block, value, onChange }: Props<Block<"twoSides">>) {
  const wide = useWindowDimensions().width >= 620;
  const [left = "", right = ""] = asList(value);
  return (
    <View style={styles.wrap}>
      {block.help ? <T tone="inkSoft">{block.help}</T> : null}
      <View style={wide ? styles.beside : styles.sides}>
        <Side
          label={block.left}
          ideas={block.ideas.left}
          text={left}
          wide={wide}
          onChange={(text) => onChange([text, right])}
        />
        <Side
          label={block.right}
          ideas={block.ideas.right}
          text={right}
          wide={wide}
          onChange={(text) => onChange([left, text])}
        />
      </View>
    </View>
  );
}

function Side({
  label,
  ideas,
  text,
  wide,
  onChange,
}: {
  label: string;
  ideas: readonly string[];
  text: string;
  wide: boolean;
  onChange: (text: string) => void;
}) {
  const lines = text.split("\n");
  const picked = ideas.filter((idea) => lines.includes(idea));
  const own = lines.filter((line) => !ideas.includes(line)).join(" ");
  const save = (ready: readonly string[], theirs: string) =>
    onChange([...ready, ...(theirs ? [theirs] : [])].join("\n"));
  return (
    <View style={[styles.known, wide && styles.side]}>
      <Question>{label}</Question>
      <TickList
        label={label}
        options={ideas.map((idea) => ({ value: idea, label: idea }))}
        value={picked}
        onChange={(next) => save(next, own)}
      />
      <Field label={lessonWords.own} value={own} onChangeText={(next) => save(picked, next)} />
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
  side: { flex: 1 },
});
