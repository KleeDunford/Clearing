import { pauseWords } from "@clearing/content/pause";
import { REFRAME_CARDS } from "@clearing/content/reframes";
import { pauseReframes } from "@clearing/core";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chips, T } from "@/components";
import { StepSwap } from "@/components/motion";
import { store, useToday } from "@/data";
import { space } from "@/theme";
import { ThoughtPage } from "../../reframes/thought-page";
import { cardThought, theirThoughts } from "../../reframes/thoughts";
import type { StepProps } from "../flow";

const words = pauseWords.reframes;

/** One thought at a time, theirs first. */
export function ThoughtsStep({ draft, set }: StepProps) {
  const router = useRouter();
  const today = useToday();
  // Dealt once, so the order holds while they read.
  const [pages] = useState(() => [
    ...theirThoughts(store.getData(), today, "pause", draft.beliefs),
    ...pauseReframes(REFRAME_CARDS, store.getData(), draft).map(cardThought),
  ]);
  const [at, setAt] = useState(() => {
    const last = draft.reframeHelped ?? draft.reframesSeen.at(-1);
    return Math.max(
      0,
      pages.findIndex((p) => p.id === last),
    );
  });
  const page = pages[at]!;
  const seen = draft.reframesSeen;
  const isNew = page.kind === "card" && !seen.includes(page.id);
  useEffect(() => {
    if (isNew) set({ reframesSeen: [...seen, page.id] });
  });

  return (
    <StepSwap stepKey={at} style={styles.step}>
      <ThoughtPage thought={page} about={draft.beliefs} />
      <View style={styles.actions}>
        {page.kind === "own" || page.kind === "card" ? (
          <Chips
            single
            label={words.helps}
            options={[{ value: page.id, label: words.helps }]}
            value={draft.reframeHelped ? [draft.reframeHelped] : []}
            onChange={([id = null]) => set({ reframeHelped: id })}
          />
        ) : null}
        <Button
          kind="quiet"
          label={words.another}
          onPress={() => setAt((at + 1) % pages.length)}
          style={styles.another}
        />
      </View>
      {at === pages.length - 1 ? (
        <>
          <T tone="inkSoft">{words.noMore}</T>
          <Button
            kind="quiet"
            label={words.more}
            onPress={() => router.push("/reframes?from=pause")}
            style={[styles.another, styles.left]}
          />
        </>
      ) : null}
    </StepSwap>
  );
}

const styles = StyleSheet.create({
  step: { gap: space.m },
  actions: { alignItems: "flex-start", gap: space.xs },
  another: { paddingHorizontal: 0 },
  left: { alignSelf: "flex-start" },
});
