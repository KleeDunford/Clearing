import { beliefLabels, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import { markHelped } from "@clearing/core";
import type { Belief } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button, Empty, Screen } from "@/components";
import { StepSwap } from "@/components/motion";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { AllThoughts } from "./all";
import { useHardwareBack } from "./hardware-back";
import { Helped } from "./helped";
import { Start } from "./start";
import { ThoughtPage } from "./thought-page";
import { dealThoughts } from "./thoughts";
import type { Moment, Thought } from "./thoughts";
import { TwoSided } from "./two-sided";

type Page =
  | { name: "start" }
  /** One thought at a time. Dealt once, so the order holds while they read. */
  | { name: "thought"; belief: Belief; pages: Thought[]; at: number }
  | { name: "helped"; belief: Belief; thought: Thought }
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
 * /reframes. Stuck on one thing: what makes it hard, then other ways to look at it, one page at a
 * time. Every page they turn is remembered, so back always goes to the one before.
 * `?belief=<Belief>` opens on the thoughts for that reason, and `?page=sides` on the two lists.
 * Back from there leads out again, because that page is what they asked for.
 */
export function ReframesScreen() {
  const router = useRouter();
  const today = useToday();
  const { from, belief, page } = useLocalSearchParams<Record<"from" | "belief" | "page", string>>();
  // "I'm stuck on one thing" is about a thing at home. A thing still in the store is a Pause.
  const moment: Moment = from === "pause" ? "pause" : "sort";
  const thoughts = (about: Belief, first?: string): Page => ({
    name: "thought",
    belief: about,
    pages: dealThoughts(store.getData(), today, moment, about, first),
    at: 0,
  });
  const [trail, setTrail] = useState<Page[]>(() => [
    isBelief(belief) ? thoughts(belief) : { name: page === "sides" ? "sides" : "start" },
  ]);
  const [backward, setBackward] = useState(false);
  const open = (next: Page) => {
    setBackward(false);
    setTrail([...trail, next]);
  };
  const read = (about: Belief, first?: string) => open(thoughts(about, first));
  /** Kept, so that it comes up first another time. A fact from their notes needs no keeping. */
  const helps = (about: Belief, thought: Thought) => {
    if (thought.kind === "card" || thought.kind === "own")
      void commit(markHelped(store.getData(), thought.id, now()));
    open({ name: "helped", belief: about, thought });
  };
  const leave = () =>
    router.canGoBack() ? router.back() : router.replace(CAME_FROM.get(from) ?? "/");
  const goBack = () => {
    if (trail.length === 1) return leave();
    setBackward(true);
    setTrail(trail.slice(0, -1));
  };
  useHardwareBack(goBack);

  const show = (): { body: ReactNode; footer?: ReactNode } => {
    const here = trail.at(-1)!;
    switch (here.name) {
      case "start":
        return {
          body: (
            <Start
              onPick={read}
              onSides={() => open({ name: "sides" })}
              onAll={() => open({ name: "all" })}
            />
          ),
        };
      case "thought": {
        const { belief: about, pages, at } = here;
        const thought = pages[at]!;
        return {
          body: <ThoughtPage thought={thought} about={[about]} tall />,
          footer: (
            <>
              <Button label={reframeWords.helps} onPress={() => helps(about, thought)} />
              <Button
                kind="secondary"
                label={reframeWords.another}
                onPress={() =>
                  open(at + 1 < pages.length ? { ...here, at: at + 1 } : { name: "end" })
                }
              />
            </>
          ),
        };
      }
      case "helped":
        return { body: <Helped {...here} onDone={leave} /> };
      case "end": {
        const { title, body, maybe } = reframeWords.end;
        const atHome = moment === "sort";
        return {
          body: <Empty art="box" title={title} body={atHome ? `${body} ${maybe}` : body} />,
          footer: (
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
          ),
        };
      }
      case "sides":
        return { body: <TwoSided /> };
      case "all":
        return { body: <AllThoughts onPick={(c) => read(c.beliefs[0] ?? "control", c.id)} /> };
    }
  };
  const { body, footer } = show();

  return (
    <Screen back={goBack} footer={footer}>
      <StepSwap stepKey={trail.length} direction={backward ? "back" : "forward"}>
        {body}
      </StepSwap>
    </Screen>
  );
}
