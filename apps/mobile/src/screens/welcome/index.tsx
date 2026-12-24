import { onramp } from "@clearing/content/onramp";
import { onrampProgress, onrampStarted, profileOf, todayPlan } from "@clearing/core";
import type { LaterQuestions, OnrampStep } from "@clearing/core";
import { Redirect, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Confirm, Flow } from "@/components";
import { StepSwap } from "@/components/motion";
import { store } from "@/data";
import { now } from "@/services/clock";
import { about } from "./about";
import { Later } from "./later";
import { hope, letter, room, safety, together } from "./questions";
import type { Step } from "./step";
import { tryDecide, tryResult, tryThing } from "./try";
import { useOnramp } from "./use-onramp";
import { Who } from "./who";

const STEPS: Record<Exclude<OnrampStep, "who">, Step> = {
  together,
  about,
  hope,
  letter,
  tryThing,
  tryDecide,
  tryResult,
  room,
  safety,
};

/** Never been through it, or stopped half-way and come back for the rest. */
const isDue = () => {
  const data = store.getData();
  return todayPlan(data, now(), []).primary.kind === "welcome" || onrampStarted(data);
};

/**
 * The first run (`/welcome`), and the short questions of the second and third day (`?ask=habits`,
 * `?ask=home`). Someone who has been through it goes to Today.
 */
export function WelcomeScreen() {
  const { ask } = useLocalSearchParams<{ ask?: LaterQuestions }>();
  // Asked when it opens and when they come back to it, maybe with a backup brought in. Not in
  // between: finishing changes the answer while this is still on screen.
  const [due, setDue] = useState(isDue);
  useFocusEffect(useCallback(() => setDue(isDue()), []));
  const known = profileOf(store.getData()).roadmap.length > 0;
  if ((ask === "habits" || ask === "home") && known) return <Later key={ask} which={ask} />;
  return due ? <Welcome /> : <Redirect href="/" />;
}

function Welcome() {
  const run = useOnramp();
  const [stopping, setStopping] = useState(false);
  const { step } = run.draft;
  const leave = run.canLeave ? run.stop : () => setStopping(true);
  return (
    <>
      {/* The first screen is a page of its own. The rest are steps, which change by themselves. */}
      <StepSwap stepKey={step === "who" ? "who" : "steps"} style={{ flex: 1 }}>
        {step === "who" ? (
          <Who run={run} />
        ) : (
          <Flow
            step={step}
            progress={onrampProgress(run.draft)}
            onBack={run.back}
            onClose={leave}
            textSize
            {...STEPS[step](run)}
          />
        )}
      </StepSwap>
      <Confirm
        open={stopping}
        onClose={() => setStopping(false)}
        title={onramp.stop.title}
        body={onramp.stop.body}
        confirmLabel={onramp.stop.stop}
        cancelLabel={onramp.stop.stay}
        onConfirm={run.stop}
      />
    </>
  );
}
