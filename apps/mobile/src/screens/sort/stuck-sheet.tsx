import { keepsFirst, sortReframes } from "@clearing/core";
import type { Belief, Id, SortDraft } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import type { SpotName } from "@clearing/content";
import { REFRAME_CARDS, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import { sortReasons, sortWords } from "@clearing/content/sort";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Line, Lines, Sheet, T, Written } from "@/components";
import { StepSwap } from "@/components/motion";
import { store, useToday } from "@/data";
import { gap } from "@/theme";
import { beliefArt } from "../reframes/thought-page";
import { FROM, theirThoughts } from "../reframes/thoughts";

const { stuck } = sortWords;

interface Thought {
  /** Only a card's id is saved as what helped. */
  card: Id | null;
  key: string;
  from?: string;
  /** Words they wrote themselves. */
  own?: boolean;
  title?: string;
  body: string;
}
const KEEP: Thought = { card: null, key: "keep", ...stuck.keep };
/** It could still go back to the store: said first, and after it the other thoughts. */
const PAID: Thought = {
  card: null,
  key: "paid",
  title: stuck.paid.title,
  body: stuck.paid.body,
};
const NOT_MINE: Thought = {
  card: null,
  key: "notMine",
  title: stuck.notMine.title,
  body: stuck.notMine.body,
};

type Reason = ReturnType<typeof sortReasons>[number]["value"];
const reasonArt: Record<Reason, SpotName> = { ...beliefArt, paid: "door", notMine: "chairs" };
const isBelief = (reason: Reason | null): reason is Belief =>
  reason !== null && reason !== "paid" && reason !== "notMine";

/**
 * That they can keep it comes first when nobody has said why, and for a thing that holds a memory
 * or is part of them. Any other reason is answered first, and then this comes. Keeping it is one
 * press away under every thought.
 */
const keepFirst = (about: Belief | null) => keepsFirst(about ? [about] : []);

/**
 * One thing they can't decide about: what makes it hard, if they want to say, then one thought at a
 * time: their own words, what their own sessions showed, the cards, and that they can keep it. What
 * isn't theirs is not theirs to decide, so it has one answer. It opens afresh for the next thing, and
 * past the last thought there is the page of two lists.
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
  const [view, setView] = useState<"ask" | "thoughts">("ask");
  const [reason, setReason] = useState<Reason | null>(null);
  const belief = isBelief(reason) ? reason : null;
  const [seen, setSeen] = useState<string[]>([]);

  const leave = (then: () => void) => {
    setView("ask");
    then();
  };
  const think = (about: Reason | null) => {
    setReason(about);
    setSeen((keys) => keys.filter((key) => key !== KEEP.key && key !== PAID.key));
    setView("thoughts");
  };

  // Read when the sheet opens. Nothing on this screen changes what it is made from.
  const data = store.getData();
  const beliefs = belief ? [belief] : [];
  const others: Thought[] =
    view !== "thoughts"
      ? []
      : [
          ...theirThoughts(data, today, "sort", beliefs).flatMap((t) =>
            t.kind === "card"
              ? []
              : [
                  {
                    card: null,
                    key: t.id,
                    from: FROM[t.kind],
                    own: t.kind !== "evidence",
                    body: t.text,
                  },
                ],
          ),
          ...sortReframes(REFRAME_CARDS, data, {
            category: draft.category,
            beliefs: belief ? beliefs : draft.beliefs,
          })
            // KEEP says it in the words of a sort.
            .filter((c) => !c.first)
            .map((c) => ({ card: c.id, key: c.id, title: c.title, body: c.body })),
        ];
  const before = keepFirst(belief) ? 0 : 1;
  const thoughts =
    reason === "paid"
      ? [PAID, KEEP, ...others]
      : [...others.slice(0, before), KEEP, ...others.slice(before)];
  const thought =
    view !== "thoughts"
      ? undefined
      : reason === "notMine"
        ? NOT_MINE
        : thoughts.find((t) => !seen.includes(t.key));
  const helped = (by: Thought) => {
    setSeen([...seen, by.key]);
    leave(() => onHelped(by.card));
  };

  const buttons =
    view === "ask" ? (
      <Button kind="quiet" label={kitWords.skip} onPress={() => think(null)} />
    ) : thought === NOT_MINE ? (
      <Button label={stuck.notMine.done} onPress={() => leave(onClose)} />
    ) : thought ? (
      <>
        <Button
          label={thought === KEEP ? reframeWords.keep : reframeWords.helps}
          onPress={() => helped(thought)}
        />
        <Button
          kind="secondary"
          label={reframeWords.another}
          onPress={() => setSeen([...seen, thought.key])}
        />
        {thought === KEEP ? null : (
          <Button
            kind="quiet"
            label={reframeWords.keep}
            onPress={() => leave(() => onHelped(null))}
          />
        )}
      </>
    ) : (
      <>
        <Button
          label={kitWords.goBack}
          onPress={() => {
            setSeen([]);
            leave(onClose);
          }}
        />
        <Button
          kind="secondary"
          label={twoSidesWords.title}
          onPress={() => {
            leave(onClose);
            router.push("/reframes?from=sort&page=sides");
          }}
        />
      </>
    );

  return (
    <Sheet
      open={open}
      onClose={() => leave(onClose)}
      title={
        view === "ask" ? stuck.ask : thought === NOT_MINE ? stuck.notMine.label : reframeWords.title
      }
      buttons={buttons}
    >
      <StepSwap stepKey={view === "thoughts" ? (thought?.key ?? "none") : view}>
        {view === "ask" ? (
          <Lines label={stuck.ask}>
            {sortReasons(draft.category).map(({ value, label, detail }) => (
              <Line
                key={value}
                spot={reasonArt[value]}
                title={label}
                detail={detail}
                onPress={() => think(value)}
              />
            ))}
          </Lines>
        ) : thought ? (
          <OneThought thought={thought} />
        ) : (
          <T>{reframeWords.noneFit}</T>
        )}
      </StepSwap>
    </Sheet>
  );
}

function OneThought({ thought: { from, own, title, body } }: { thought: Thought }) {
  return (
    <View style={styles.thought}>
      {from ? (
        <T as="label" tone="inkSoft">
          {from}
        </T>
      ) : null}
      {title ? <T as="heading">{title}</T> : null}
      {own ? <Written>{body}</Written> : <T>{body}</T>}
    </View>
  );
}

const styles = StyleSheet.create({
  thought: { gap: gap.under },
});
