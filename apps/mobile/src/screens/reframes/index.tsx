import { beliefLabels, reframeWords } from "@clearing/content/reframes";
import { boxOfThing, keepsFirst, makeId, markHelped, saveOneThing } from "@clearing/core";
import type { Belief, MaybeBox, OneThing, ReframeCard } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { Button, Screen } from "@/components";
import { StepSwap } from "@/components/motion";
import { useWayBack } from "@/components/way-back";
import { commit, store, useDraft, useToday } from "@/data";
import { BoxForm } from "@/screens/maybe/box-form";
import { Saved } from "@/screens/maybe/saved";
import { now } from "@/services/clock";
import { AllThoughts } from "./all";
import { Goes, nothingYet } from "./goes";
import type { WhereItGoes } from "./goes";
import { Helped } from "./helped";
import { keptAlready } from "./keep";
import { InNotebook, Kept, Leaves, NO_SENTENCE, WriteSentence } from "./kept";
import { Start } from "./start";
import type { Reason } from "./start";
import { ThoughtPage } from "./thought-page";
import { dealThoughts, reasonFor } from "./thoughts";
import type { Moment, Thought } from "./thoughts";
import { TwoSided } from "./two-sided";

type Page =
  | { name: "start" }
  /** One thought at a time. Dealt once, so the order holds while they read. */
  | { name: "thought"; belief: Belief | null; pages: Thought[]; at: number }
  /** The line of a card that helped, to put in the notebook. */
  | { name: "helped"; belief: Belief | null; card: ReframeCard }
  /** What happens to the thing. */
  | { name: "goes"; belief: Belief | null }
  /** It stays, or it leaves on a day. */
  | { name: "kept"; belief: Belief | null }
  | { name: "leaves" }
  /** It goes in a Maybe box: which one, and then what to write on it. */
  | { name: "box"; belief: Belief | null }
  | { name: "boxed"; box: MaybeBox }
  /** `next` is false where they have said already what happens to the thing. */
  | { name: "sentence"; belief: Belief | null; next: boolean }
  | { name: "written"; belief: Belief | null; next: boolean }
  | { name: "sides" }
  | { name: "all" };

/** Where this moment came from, so that going back returns there even after a reload. */
const CAME_FROM = new Map<string | undefined, Href>([
  ["pause", "/pause"],
  ["sort", "/sort"],
  ["patterns", "/patterns"],
]);
const isBelief = (value: unknown): value is Belief =>
  typeof value === "string" && Object.hasOwn(beliefLabels, value);

/**
 * /reframes. Stuck on one thing: what makes it hard, a few other ways to look at it, one page at a
 * time, and then what happens to the thing. `?belief=<Belief>` opens on the thoughts for that
 * reason, `?page=sides` on the two lined pages, and `?page=all` on every thought. `?from=pause` is
 * about a thing in a store, or at the curb: there the choice is made in the Pause.
 */
export function ReframesScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<Record<"from", string>>();
  const leave = () =>
    router.canGoBack() ? router.back() : router.replace(CAME_FROM.get(from) ?? "/");
  return <StuckOnOne onLeave={leave} />;
}

/**
 * Every page they turn is remembered, so back always goes to the one before. What they have saved is
 * then there as they said it, and saving it again changes that and never makes a second.
 */
function StuckOnOne({ onLeave: leave }: { onLeave: () => void }) {
  const today = useToday();
  const { from, belief, page } = useLocalSearchParams<Record<"from" | "belief" | "page", string>>();
  // "I'm stuck on one thing" is about a thing at home. A thing still in the store is a Pause.
  const moment: Moment = from === "pause" ? "pause" : "sort";
  const atHome = moment === "sort";
  const thoughts = (about: Belief | null, picked?: ReframeCard): Page => ({
    name: "thought",
    belief: about,
    pages: dealThoughts(store.getData(), today, moment, about, picked),
    at: 0,
  });
  const [trail, setTrail] = useState<Page[]>(() => [
    isBelief(belief)
      ? thoughts(belief)
      : { name: page === "sides" || page === "all" ? page : "start" },
  ]);
  const [backward, setBackward] = useState(false);
  /** These are kept up here, so that a look at the page before loses nothing. */
  const [reason, setReason] = useState<Reason | null>(null);
  const [sentence, setSentence, sentenceDraft] = useDraft("reframes:sentence", NO_SENTENCE);
  const [goes, setGoes] = useState<WhereItGoes>(() => nothingYet(today));
  /** One thing, however often they go back and change what happens to it. */
  const [thingId] = useState(() => makeId(now(), randomUUID()));
  const [noteId] = useState(() => makeId(now(), randomUUID()));
  const boxId = boxOfThing(thingId);
  const [helpedBy, setHelpedBy] = useState<string | null>(null);
  /** The line of each card that is in the notebook now, in their words or as it was. */
  const [lines, setLines] = useState<Record<string, string>>({});
  const open = (next: Page) => {
    setBackward(false);
    setTrail([...trail, next]);
  };
  /** Whatever they chose under a thought. A thing still in the store is decided in the Pause. */
  const onward = (about: Belief | null) =>
    atHome ? open({ name: "goes", belief: about }) : leave();
  /** Marked, so that it comes up first another time. What is theirs is in the notebook already. */
  const helps = (about: Belief | null, thought: Thought) => {
    if (thought.kind === "card" || thought.kind === "own") {
      void commit(markHelped(store.getData(), thought.id, now()));
      setHelpedBy(thought.id);
    }
    if (thought.kind === "card" && !keptAlready(thought.card.keep))
      open({ name: "helped", belief: about, card: thought.card });
    else onward(about);
  };
  const saveThing = (
    about: Belief | null,
    { what, ...how }: Pick<OneThing, "what" | "goes" | "plan" | "box">,
  ) =>
    saveOneThing(
      store.getData(),
      { id: thingId, what, belief: about, helped: helpedBy, ...how },
      now(),
    );
  const itGoes = (about: Belief | null, { choice, item, plan }: WhereItGoes) => {
    const data = store.getData();
    const save = (to: OneThing["goes"]) =>
      void commit(saveThing(about, { what: item, goes: to, plan }));
    if (choice === "keep" || choice === "letGo") {
      save(choice);
      return open(choice === "keep" ? { name: "kept", belief: about } : { name: "leaves" });
    }
    // They had saved another answer and came back. Now it goes in a box, or stays where it is.
    const before = data.sorts[thingId];
    if (choice === "maybe") {
      if (before && !data.maybeBoxes[boxId]) save("maybe");
      return open({ name: "box", belief: about });
    }
    if (before) save("keep");
    leave();
  };
  const goBack = () => {
    if (trail.length === 1) return leave();
    setBackward(true);
    setTrail(trail.slice(0, -1));
  };
  // Each page answers one Back by itself. These are the pages behind it.
  useWayBack(trail.length - 1, goBack);

  const show = () => {
    const here = trail.at(-1)!;
    switch (here.name) {
      case "start":
        return (
          <Start
            reason={reason}
            onReason={setReason}
            // Going on without an answer is an answer too: they aren't sure.
            onNext={() => open(thoughts(isBelief(reason) ? reason : null))}
            onSides={() => open({ name: "sides" })}
            onAll={() => open({ name: "all" })}
            onBack={goBack}
          />
        );
      case "thought": {
        const { belief: about, pages, at } = here;
        const thought = pages[at]!;
        const beliefs = about ? [about] : [];
        // "You can keep this", where that is the first thing to say. Its answer is the button.
        const saysKeep = thought.kind === "card" && !!thought.card.first && keepsFirst(beliefs);
        const last = at + 1 === pages.length;
        return (
          <Screen
            back={goBack}
            sheet
            footer={
              <>
                {saysKeep ? (
                  <Button
                    label={reframeWords.keep}
                    onPress={() => itGoes(about, { ...goes, choice: "keep" })}
                  />
                ) : (
                  <Button label={reframeWords.helps} onPress={() => helps(about, thought)} />
                )}
                {last ? null : (
                  <Button
                    kind="secondary"
                    label={reframeWords.another}
                    onPress={() => open({ ...here, at: at + 1 })}
                  />
                )}
                {/* Always one press away, whatever they have decided. */}
                {atHome ? (
                  <Button kind="quiet" label={reframeWords.decided} onPress={() => onward(about)} />
                ) : null}
              </>
            }
          >
            <ThoughtPage thought={thought} about={beliefs} alone />
            {about === "memory" && atHome ? (
              <Button
                kind="quiet"
                icon="edit-2"
                label={reframeWords.write}
                onPress={() => open({ name: "sentence", belief: about, next: true })}
              />
            ) : null}
          </Screen>
        );
      }
      case "helped":
        return (
          <Helped
            card={here.card}
            belief={here.belief}
            last={!atHome}
            kept={lines[here.card.id] ?? null}
            onKept={(text) => setLines({ ...lines, [here.card.id]: text })}
            onBack={goBack}
            onDone={() => onward(here.belief)}
          />
        );
      case "goes":
        return (
          <Goes
            value={goes}
            onChange={setGoes}
            notMine={here.belief === "notMine"}
            onBack={goBack}
            onNext={() => itGoes(here.belief, goes)}
          />
        );
      case "kept":
        return (
          <Kept
            notMine={here.belief === "notMine"}
            onBack={goBack}
            onWrite={() => open({ name: "sentence", belief: here.belief, next: false })}
            onDone={leave}
          />
        );
      case "leaves":
        return <Leaves value={goes} onBack={goBack} onDone={leave} />;
      case "box":
        return (
          <BoxForm
            box={store.getData().maybeBoxes[boxId]}
            one={{
              id: boxId,
              label: goes.item.trim(),
              save: (box) =>
                saveThing(here.belief, { what: goes.item.trim() || box.label, goes: "maybe", box }),
            }}
            onSaved={(box) => open({ name: "boxed", box })}
            onLeave={goBack}
          />
        );
      case "boxed":
        return <Saved box={here.box} onBack={goBack} onDone={leave} />;
      case "sentence":
        return (
          <WriteSentence
            id={noteId}
            value={sentence}
            onChange={setSentence}
            draft={sentenceDraft}
            onBack={goBack}
            onSaved={() => {
              // They have said what it is: nobody asks it twice.
              if (!goes.item.trim()) setGoes({ ...goes, item: sentence.item });
              open({ ...here, name: "written" });
            }}
          />
        );
      case "written":
        return (
          <InNotebook
            value={sentence}
            onNext={here.next ? () => onward(here.belief) : null}
            onBack={goBack}
            onDone={leave}
          />
        );
      case "sides":
        return <TwoSided onBack={goBack} onDone={leave} />;
      case "all":
        return (
          <AllThoughts
            moment={moment}
            onPick={(card) => open(thoughts(reasonFor(card), card))}
            onBack={goBack}
          />
        );
    }
  };

  return (
    <StepSwap stepKey={trail.length} direction={backward ? "back" : "forward"}>
      {show()}
    </StepSwap>
  );
}
