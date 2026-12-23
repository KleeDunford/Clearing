import { ownEvidence, ownReframes, sortReframes } from "@clearing/core";
import type { Belief, Id, SortDraft } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { toOptions } from "@clearing/content/pause";
import {
  beliefLabels,
  evidenceLine,
  REFRAME_CARDS,
  reframeWords,
  twoSidesWords,
} from "@clearing/content/reframes";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chips, More, Sheet, T } from "@/components";
import { StepSwap } from "@/components/motion";
import { store, useToday } from "@/data";
import { font, space, type, useTheme } from "@/theme";

interface Thought {
  /** Only a card's id is saved as what helped. */
  card: Id | null;
  key: string;
  from?: string;
  title?: string;
  body: string;
}

/**
 * One thought at a time, over the sorting screen: their own words first, then what their own
 * sessions showed, then the cards. Opened again for the next thing, it goes on where it was.
 * Past the last one there is still the page of two lists, which comes back to this screen.
 */
export function StuckSheet({
  open,
  draft,
  onClose,
  onHelped,
}: {
  open: boolean;
  draft: SortDraft;
  onClose: () => void;
  onHelped: (card: Id | null) => void;
}) {
  const router = useRouter();
  const today = useToday();
  const [belief, setBelief] = useState<Belief[]>([]);
  const [seen, setSeen] = useState<string[]>([]);

  // Read when the sheet opens. Nothing on this screen changes what it is made from.
  const data = store.getData();
  const thoughts: Thought[] = [
    ...ownReframes(data, belief).map((w) => ({
      card: null,
      key: w.id,
      from: reframeWords.ownTitle,
      body: w.text,
    })),
    ...ownEvidence(data, today, "sort").map((e) => ({
      card: null,
      key: e.kind,
      from: reframeWords.evidenceTitle,
      body: evidenceLine(e),
    })),
    ...sortReframes(REFRAME_CARDS, data, {
      category: draft.category,
      beliefs: belief.length ? belief : draft.beliefs,
    }).map((c) => ({ card: c.id, key: c.id, title: c.title, body: c.body })),
  ];
  const thought = thoughts.find((t) => !seen.includes(t.key));

  return (
    <Sheet open={open} onClose={onClose} title={reframeWords.title}>
      <StepSwap stepKey={thought?.key ?? "none"}>
        {thought ? <OneThought thought={thought} /> : <T>{reframeWords.noneFit}</T>}
      </StepSwap>
      {thought ? (
        <>
          <Button
            label={reframeWords.helps}
            onPress={() => {
              setSeen([...seen, thought.key]);
              onHelped(thought.card);
            }}
          />
          <Button
            kind="secondary"
            label={reframeWords.another}
            onPress={() => setSeen([...seen, thought.key])}
          />
          <More label={reframeWords.filterLabel}>
            <Chips
              single
              label={reframeWords.filterLabel}
              options={toOptions(beliefLabels)}
              value={belief}
              onChange={setBelief}
            />
          </More>
        </>
      ) : (
        <>
          <Button
            label={kitWords.goBack}
            onPress={() => {
              setSeen([]);
              onClose();
            }}
          />
          <Button
            kind="secondary"
            label={twoSidesWords.title}
            onPress={() => {
              onClose();
              router.push("/reframes?from=sort&page=sides");
            }}
          />
        </>
      )}
    </Sheet>
  );
}

function OneThought({ thought: { from, title, body } }: { thought: Thought }) {
  const { textScale } = useTheme();
  const written = {
    fontFamily: font.serifItalic,
    fontSize: type.heading.size * textScale,
    lineHeight: type.heading.line * textScale,
  };
  return (
    <View style={styles.thought}>
      {from ? (
        <T as="label" tone="inkSoft">
          {from}
        </T>
      ) : null}
      {title ? <T as="heading">{title}</T> : null}
      <T style={from ? written : undefined}>{body}</T>
    </View>
  );
}

const styles = StyleSheet.create({ thought: { gap: space.s } });
