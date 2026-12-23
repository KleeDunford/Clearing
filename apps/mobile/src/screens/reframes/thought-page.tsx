import { reframeWords } from "@clearing/content/reframes";
import type { Belief } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { font, radius, space, useTheme } from "@/theme";
import type { Thought } from "./thoughts";

/** One drawing for each thing that makes it hard. */
export const beliefArt: Record<Belief, SpotName> = {
  emotional: "hands",
  memory: "window",
  control: "door",
  responsibility: "seedling",
};

const art = (thought: Thought, about: readonly Belief[]): SpotName =>
  thought.kind === "card"
    ? beliefArt[thought.card.beliefs.find((b) => about.includes(b)) ?? thought.card.beliefs[0]!]
    : ({ own: "notebook", why: "lamp", evidence: "calendar" } as const)[thought.kind];

/**
 * One thought on one sheet of paper, large and quiet. `about` is what they said makes it hard, and
 * picks the drawing. `tall` fills the screen it has to itself. Without it the page has a title over
 * it, so its own is smaller.
 */
export function ThoughtPage({
  thought,
  about,
  tall,
  children,
}: {
  thought: Thought;
  about: readonly Belief[];
  tall?: boolean;
  /** At the foot of the page. */
  children?: ReactNode;
}) {
  const { color, textScale } = useTheme();
  const title = tall ? "title" : "heading";
  const reading = {
    fontFamily: font.serif,
    fontSize: (tall ? 22 : 20) * textScale,
    lineHeight: (tall ? 34 : 30) * textScale,
  };
  return (
    <View
      style={[
        styles.page,
        tall && styles.tall,
        { backgroundColor: color.card, borderColor: color.line },
      ]}
    >
      <Spot name={art(thought, about)} size={tall ? 112 : 84} />
      {thought.kind === "card" ? (
        <>
          <T as={title}>{thought.card.title}</T>
          <T style={reading}>{thought.card.body}</T>
        </>
      ) : (
        <>
          <T as="label" tone="inkSoft">
            {
              {
                own: reframeWords.ownTitle,
                why: reframeWords.whyTitle,
                evidence: reframeWords.evidenceTitle,
              }[thought.kind]
            }
          </T>
          <T as={title}>{thought.kind === "evidence" ? thought.text : `“${thought.text}”`}</T>
        </>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tall: { flexGrow: 1, gap: space.l },
  page: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space.xl,
    paddingBottom: space.xl + 4,
    gap: space.m,
  },
});
