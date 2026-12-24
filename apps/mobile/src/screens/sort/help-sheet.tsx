import { sortReframes } from "@clearing/core";
import type { Belief, Id, SortDraft } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { toOptions } from "@clearing/content/pause";
import {
  beliefLabels,
  REFRAME_CARDS,
  reframeWords,
  twoSidesWords,
} from "@clearing/content/reframes";
import { sortWords } from "@clearing/content/sort";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Line, Lines, LinkRow, Sheet, T, Written } from "@/components";
import { StepSwap } from "@/components/motion";
import { store, useToday } from "@/data";
import { gap, space } from "@/theme";
import { beliefArt } from "../reframes/thought-page";
import { FROM, theirThoughts } from "../reframes/thoughts";
import { CarefulWith } from "../safety/careful-with";

const { sorting, stuck } = sortWords;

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
/**
 * That they can keep it comes first when nobody has said why, and for a thing that holds a memory
 * or is part of them. Any other reason is answered first, and then this comes. Keeping it is one
 * press away under every thought.
 */
const keepFirst = (about: Belief | null) => about !== "control" && about !== "responsibility";

type Page = "help" | "ask" | "thoughts";

/**
 * Everything there is to help in the middle of a sort, behind one row: the thing they can't decide
 * about, the tips, and what to be careful with.
 *
 * For the thing: what makes it hard, if they want to say, then one thought at a time: their own
 * words, what their own sessions showed, the cards, and that they can keep it. It opens afresh for
 * the next thing, and past the last thought there is the page of two lists.
 */
export function HelpSheet({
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
  const [view, setView] = useState<Page>("help");
  const [belief, setBelief] = useState<Belief | null>(null);
  const [seen, setSeen] = useState<string[]>([]);

  const leave = (then: () => void) => {
    setView("help");
    then();
  };
  const think = (about: Belief | null) => {
    setBelief(about);
    setSeen((keys) => keys.filter((key) => key !== KEEP.key));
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
  const thoughts = [...others.slice(0, before), KEEP, ...others.slice(before)];
  const thought = view === "thoughts" ? thoughts.find((t) => !seen.includes(t.key)) : undefined;
  const helped = (by: Thought) => {
    setSeen([...seen, by.key]);
    leave(() => onHelped(by.card));
  };

  const buttons =
    view === "help" ? undefined : view === "ask" ? (
      <Button kind="quiet" label={kitWords.skip} onPress={() => think(null)} />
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
        view === "help" ? sorting.helpWith.open : view === "ask" ? stuck.ask : reframeWords.title
      }
      buttons={buttons}
    >
      <StepSwap stepKey={view === "thoughts" ? (thought?.key ?? "none") : view}>
        {view === "help" ? (
          <Help onStuck={() => setView("ask")} />
        ) : view === "ask" ? (
          <Lines label={stuck.ask}>
            {toOptions(beliefLabels).map(({ value, label, detail }) => (
              <Line
                key={value}
                spot={beliefArt[value]}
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

function Help({ onStuck }: { onStuck: () => void }) {
  return (
    <>
      <LinkRow
        boxed
        spot="hands"
        title={sorting.stuck}
        detail={sorting.stuckDetail}
        onPress={onStuck}
      />
      <View style={styles.tips}>
        <T as="heading">{sorting.helpWith.tipsTitle}</T>
        {sorting.tips.map((tip) => (
          <T key={tip}>{tip}</T>
        ))}
      </View>
      <CarefulWith />
    </>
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
  tips: { gap: space.m, marginTop: space.s },
});
