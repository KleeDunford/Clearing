import type { Belief, ReframeCard } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T, Taped, Written } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { font, radius, space, useDrawing, useTheme } from "@/theme";
import { HopeNote } from "./hope-note";
import { FROM } from "./thoughts";
import type { Thought } from "./thoughts";

/** One drawing for each thing that makes it hard. */
export const beliefArt: Record<Belief, SpotName> = {
  emotional: "quilt",
  memory: "photo",
  control: "hands",
  responsibility: "thread",
  repair: "toolbox",
  deal: "priceTag",
  paid: "bag",
  notMine: "bundle",
};

const cardArt = (card: ReframeCard, about: readonly Belief[]): SpotName =>
  card.first
    ? "keep"
    : card.where === "online"
      ? "priceTag"
      : beliefArt[card.beliefs.find((b) => about.includes(b)) ?? card.beliefs[0] ?? "control"];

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
      {thought.kind === "hope" ? (
        <HopeNote level={level} />
      ) : (
        <View style={styles.theirs}>
          <T as="small" tone="inkSoft">
            {FROM[thought.kind]}
          </T>
          {thought.kind === "evidence" ? (
            <T as="heading" level={level}>
              {thought.text}
            </T>
          ) : (
            <Written level={level}>{`“${thought.text}”`}</Written>
          )}
        </View>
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
  const { spot, card } = useDrawing();
  const reading = {
    fontFamily: font.serif,
    fontSize: (alone ? 21 : 20) * textScale,
    lineHeight: (alone ? 32 : 30) * textScale,
  };
  return (
    <View style={[styles.card, { backgroundColor: color.card, borderColor: color.line }]}>
      <Spot name={art} size={alone ? spot : card} trim />
      <T as={alone ? "title" : "heading"}>{title}</T>
      <T style={reading}>{body}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, padding: space.xl, gap: space.m },
  note: { padding: space.xl, gap: space.m },
  theirs: { gap: space.xs },
});
