import { onramp } from "@clearing/content/onramp";
import { todayPlan } from "@clearing/core";
import type { OnrampStep } from "@clearing/core";
import { Redirect, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Confirm, Flow } from "@/components";
import { store } from "@/data";
import { now } from "@/services/clock";
import { progressOf } from "./parts";
import { about, who } from "./steps/hello";
import { comesIn, room, wishes } from "./steps/home";
import { safety, sticking } from "./steps/questions";
import { reminder } from "./steps/reminder";
import { roadmap } from "./steps/roadmap";
import { tryDecide, tryGuess, tryRate, tryResult } from "./steps/try";
import type { Step } from "./steps/view";
import { useOnramp } from "./use-onramp";
import { useReminderOffer } from "./use-reminder-offer";

const STEPS: Record<Exclude<OnrampStep, "reminder">, Step> = {
  who,
  about,
  wishes,
  room,
  comesIn,
  sticking,
  safety,
  tryGuess,
  tryDecide,
  tryRate,
  tryResult,
  roadmap,
};

const isDue = () => todayPlan(store.getData(), now(), []).primary.kind === "welcome";

/** The first run (`/welcome`). Someone who has been through it goes to Today. */
export function WelcomeScreen() {
  // Asked when it opens and when they come back to it, maybe with a backup brought in. Not in
  // between: finishing changes the answer while this is still on screen.
  const [due, setDue] = useState(isDue);
  useFocusEffect(useCallback(() => setDue(isDue()), []));
  return due ? <Welcome /> : <Redirect href="/" />;
}

function Welcome() {
  const run = useOnramp();
  const offer = useReminderOffer(run);
  const [stopping, setStopping] = useState(false);
  const { draft, part } = run;
  const { body, ...view } =
    draft.step === "reminder" ? reminder(run, offer) : STEPS[draft.step](run);
  const first = draft.step === "who";
  return (
    <>
      <Flow
        step={`${draft.step} ${part}`}
        progress={progressOf(draft, part)}
        onBack={first ? undefined : run.back}
        onClose={first ? undefined : () => setStopping(true)}
        {...view}
      >
        {body}
      </Flow>
      <Confirm
        open={stopping}
        onClose={() => setStopping(false)}
        title={onramp.nav.stop.title}
        body={onramp.nav.stop.body}
        confirmLabel={onramp.nav.stop.stop}
        cancelLabel={onramp.nav.stop.stay}
        onConfirm={run.stop}
      />
    </>
  );
}
