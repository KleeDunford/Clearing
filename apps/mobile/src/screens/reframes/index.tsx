import { beliefLabels, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import { keepsFirst, markHelped } from "@clearing/core";
import type { Belief, ReframeCard } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { Button, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { StepSwap } from "@/components/motion";
import { commit, store, useDraft, useToday } from "@/data";
import { now } from "@/services/clock";
import { useDrawing } from "@/theme";
import { AfterDay } from "./after-day";
import { AllThoughts } from "./all";
import { useHardwareBack } from "./hardware-back";
import { Helped } from "./helped";
import { InNotebook, Kept, NO_SENTENCE, WriteSentence } from "./kept";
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
  | { name: "helped"; belief: Belief | null; thought: Thought }
  /** They keep it. */
  | { name: "kept" }
  | { name: "sentence" }
  | { name: "written" }
  /** Past the last thought. */
  | { name: "end" }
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
 * /reframes. Stuck on one thing: what makes it hard, then a few other ways to look at it, one page
 * at a time. `?belief=<Belief>` opens on the thoughts for that reason, `?page=sides` on the two
 * lists, `?page=all` on every thought, and `?from=reflect` on a kind thought about the day.
 */
export function ReframesScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<Record<"from", string>>();
  const leave = () =>
    router.canGoBack() ? router.back() : router.replace(CAME_FROM.get(from) ?? "/");
  return from === "reflect" ? <AfterDay onDone={leave} /> : <StuckOnOne onLeave={leave} />;
}

/** Every page they turn is remembered, so back always goes to the one before. */
function StuckOnOne({ onLeave: leave }: { onLeave: () => void }) {
  const router = useRouter();
  const today = useToday();
  const { spot } = useDrawing();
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
  const open = (next: Page) => {
    setBackward(false);
    setTrail([...trail, next]);
  };
  /** Kept, so that it comes up first another time. A fact from their notes needs no keeping. */
  const helps = (about: Belief | null, thought: Thought) => {
    if (thought.kind === "card" || thought.kind === "own")
      void commit(markHelped(store.getData(), thought.id, now()));
    open({ name: "helped", belief: about, thought });
  };
  const goBack = () => {
    // Saved is saved: from there, back leads out and not into the same form again.
    if (trail.length === 1 || trail.at(-1)?.name === "written") return leave();
    setBackward(true);
    setTrail(trail.slice(0, -1));
  };
  useHardwareBack(goBack);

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
        const keep = (kind?: "quiet") => (
          <Button kind={kind} label={reframeWords.keep} onPress={() => open({ name: "kept" })} />
        );
        return (
          <Screen
            back={goBack}
            footer={
              <>
                {saysKeep ? (
                  keep()
                ) : (
                  <Button label={reframeWords.helps} onPress={() => helps(about, thought)} />
                )}
                <Button
                  kind="secondary"
                  label={reframeWords.another}
                  onPress={() =>
                    open(at + 1 < pages.length ? { ...here, at: at + 1 } : { name: "end" })
                  }
                />
                {/* Always one press away. A thing still in the store is nobody's to keep. */}
                {saysKeep || !atHome ? null : keep("quiet")}
              </>
            }
          >
            <ThoughtPage thought={thought} about={beliefs} alone />
            {about === "memory" && atHome ? (
              <Button
                kind="quiet"
                icon="edit-2"
                label={reframeWords.write}
                onPress={() => open({ name: "sentence" })}
              />
            ) : null}
          </Screen>
        );
      }
      case "helped":
        return <Helped {...here} onBack={goBack} onDone={leave} />;
      case "kept":
        return <Kept onBack={goBack} onWrite={() => open({ name: "sentence" })} onDone={leave} />;
      case "sentence":
        return (
          <WriteSentence
            value={sentence}
            onChange={setSentence}
            draft={sentenceDraft}
            onBack={goBack}
            onSaved={() => open({ name: "written" })}
          />
        );
      case "written":
        return <InNotebook value={sentence} onDone={leave} />;
      case "end": {
        const { title, body } = reframeWords.end;
        return (
          <Screen
            title={title}
            back={goBack}
            footer={
              <>
                {atHome ? (
                  <Button label={reframeWords.toMaybe} onPress={() => router.push("/maybe/new")} />
                ) : null}
                <Button
                  kind={atHome ? "secondary" : "primary"}
                  label={twoSidesWords.title}
                  onPress={() => open({ name: "sides" })}
                />
              </>
            }
          >
            <Spot name={atHome ? "box" : "scales"} size={spot} trim />
            {atHome ? <T>{body}</T> : null}
          </Screen>
        );
      }
      case "sides":
        return <TwoSided onBack={goBack} />;
      case "all":
        return (
          <AllThoughts onPick={(card) => open(thoughts(reasonFor(card), card))} onBack={goBack} />
        );
    }
  };

  return (
    <StepSwap stepKey={trail.length} direction={backward ? "back" : "forward"}>
      {show()}
    </StepSwap>
  );
}
