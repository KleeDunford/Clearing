import { reframeWords } from "@clearing/content/reframes";
import type { Belief } from "@clearing/core";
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

const art = (thought: Thought): SpotName =>
  thought.kind === "card"
    ? beliefArt[thought.card.beliefs[0] ?? "control"]
    : ({ own: "notebook", why: "lamp", evidence: "calendar" } as const)[thought.kind];

/** One thought on one sheet of paper, large and quiet. */
export function ThoughtPage({ thought }: { thought: Thought }) {
  const { color, textScale } = useTheme();
  const reading = {
    fontFamily: font.serif,
    fontSize: 21 * textScale,
    lineHeight: 32 * textScale,
  };
  return (
    <View style={[styles.page, { backgroundColor: color.card, borderColor: color.line }]}>
      <Spot name={art(thought)} size={88} />
      {thought.kind === "card" ? (
        <>
          <T as="title">{thought.card.title}</T>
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
          <T as="title">{thought.kind === "evidence" ? thought.text : `“${thought.text}”`}</T>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space.xl,
    paddingBottom: space.xl + 4,
    gap: space.m,
  },
});
