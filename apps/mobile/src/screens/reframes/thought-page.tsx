import { reframeWords } from "@clearing/content/reframes";
import type { Belief, ReframeCard } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T, Taped, Written } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { font, radius, space, useTheme } from "@/theme";
import type { Thought } from "./thoughts";

/** One drawing for each thing that makes it hard. */
export const beliefArt: Record<Belief, SpotName> = {
  emotional: "quilt",
  memory: "photo",
  control: "hands",
  responsibility: "thread",
};

const cardArt = (card: ReframeCard, about: readonly Belief[]): SpotName =>
  card.first
    ? "keep"
    : beliefArt[card.beliefs.find((b) => about.includes(b)) ?? card.beliefs[0] ?? "control"];

const FROM = {
  own: reframeWords.ownTitle,
  rule: reframeWords.ruleTitle,
  why: reframeWords.whyTitle,
  evidence: reframeWords.evidenceTitle,
} as const;

/**
 * One thought, and as much paper as it has words. A card of the app's is a white card. Something
 * of theirs is a note in their own writing, taped to the page, so nobody mistakes one for the
 * other. `about` is what they said makes it hard, and picks the drawing. `alone` when the thought
 * is the page, and its first line is the page's title.
 */
export function ThoughtPage({
  thought,
  about,
  alone,
  children,
}: {
  thought: Thought;
  about: readonly Belief[];
  alone?: boolean;
  /** At the foot of the paper. */
  children?: ReactNode;
}) {
  if (thought.kind === "card")
    return (
      <AppThought
        title={thought.card.title}
        body={thought.card.body}
        art={cardArt(thought.card, about)}
        alone={alone}
      >
        {children}
      </AppThought>
    );
  const level = alone ? 1 : undefined;
  return (
    <Taped style={styles.note}>
      <T as="label" tone="inkSoft">
        {FROM[thought.kind]}
      </T>
      {thought.kind === "evidence" ? (
        <T as="heading" level={level}>
          {thought.text}
        </T>
      ) : (
        <Written level={level}>{`“${thought.text}”`}</Written>
      )}
      {children}
    </Taped>
  );
}

/** A thought of the app's: about a thing, or about the day. */
export function AppThought({
  title,
  body,
  art,
  alone,
  children,
}: {
  title: string;
  body: string;
  art: SpotName;
  alone?: boolean;
  children?: ReactNode;
}) {
  const { color, textScale } = useTheme();
  const reading = {
    fontFamily: font.serif,
    fontSize: (alone ? 21 : 20) * textScale,
    lineHeight: (alone ? 32 : 30) * textScale,
  };
  return (
    <View style={[styles.card, { backgroundColor: color.card, borderColor: color.line }]}>
      <Spot name={art} size={alone ? 104 : 84} trim />
      <T as={alone ? "title" : "heading"}>{title}</T>
      <T style={reading}>{body}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, padding: space.xl, gap: space.m },
  note: { padding: space.xl, gap: space.m },
});
