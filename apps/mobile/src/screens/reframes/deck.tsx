import { reframeWords, REFRAME_CARDS, twoSidesWords } from "@clearing/content/reframes";
import { rankReframes } from "@clearing/core";
import type { Belief, DateKey, Id } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Empty, Screen } from "@/components";
import { StepSwap } from "@/components/motion";
import { store, useToday } from "@/data";
import { useHardwareBack } from "./hardware-back";
import { Helped } from "./helped";
import { ThoughtPage } from "./thought-page";
import { cardById, cardThought, theirThoughts } from "./thoughts";
import type { Moment, Thought } from "./thoughts";

/** Theirs, then every card about this reason. After a card picked by name, the others like it. */
function deal(belief: Belief, first: Id | undefined, moment: Moment, today: DateKey): Thought[] {
  const data = store.getData();
  const picked = first ? cardById(first) : undefined;
  const cards = rankReframes(REFRAME_CARDS, data, {
    moment,
    beliefs: [belief],
    exclude: picked ? [picked.id] : [],
  }).filter((card) => card.beliefs.includes(belief));
  return picked
    ? [picked, ...cards].map(cardThought)
    : [...theirThoughts(data, today, moment, [belief]), ...cards.map(cardThought)];
}

export interface DeckProps {
  belief: Belief;
  /** The card to open at, when they picked one from the whole list. */
  first?: Id;
  moment: Moment;
  onBack: () => void;
  onDone: () => void;
  onSides: () => void;
}

/** One thought at a time, large and quiet. Back turns back a page. */
export function Deck({ belief, first, moment, onBack, onDone, onSides }: DeckProps) {
  const router = useRouter();
  const today = useToday();
  // Dealt once, so the order holds while they read.
  const [pages] = useState(() => deal(belief, first, moment, today));
  const [at, setAt] = useState(0);
  const [helped, setHelped] = useState(false);
  const [backward, setBackward] = useState(false);
  const thought = pages[at];

  const turn = (to: number) => {
    setBackward(to < at);
    setAt(to);
  };
  const goBack = () => {
    if (helped) {
      setBackward(true);
      setHelped(false);
    } else if (at > 0) turn(at - 1);
    else onBack();
  };
  useHardwareBack(goBack);

  if (thought && helped)
    return <Helped thought={thought} belief={belief} onBack={goBack} onDone={onDone} />;

  // Past the last one. Not knowing yet is an answer too.
  if (!thought) {
    const { title, body, maybe } = reframeWords.noneFit;
    const atHome = moment === "sort";
    return (
      <Screen
        back={goBack}
        footer={
          <>
            {atHome ? (
              <Button label={reframeWords.toMaybe} onPress={() => router.push("/maybe")} />
            ) : null}
            <Button kind="secondary" label={twoSidesWords.title} onPress={onSides} />
          </>
        }
      >
        <Empty art="box" title={title} body={atHome ? `${body} ${maybe}` : body} />
      </Screen>
    );
  }

  return (
    <Screen
      back={goBack}
      footer={
        <>
          <Button
            label={reframeWords.helps}
            onPress={() => {
              setBackward(false);
              setHelped(true);
            }}
          />
          <Button kind="secondary" label={reframeWords.another} onPress={() => turn(at + 1)} />
        </>
      }
    >
      <StepSwap stepKey={at} direction={backward ? "back" : "forward"}>
        <ThoughtPage thought={thought} />
      </StepSwap>
    </Screen>
  );
}
