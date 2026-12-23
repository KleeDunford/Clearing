/** The two-minute try: pick a thing, guess, decide, rate, and see how it went against the guess. */
import { onramp } from "@clearing/content/onramp";
import { toOptions } from "@clearing/content/pause";
import { canContinue, firstTryResult } from "@clearing/core";
import type { FirstTry } from "@clearing/core";
import { Button, ChoiceList, Field, HelpLink, RatingTen, T } from "@/components";
import { Enter } from "@/components/motion";
import { now } from "@/services/clock";
import { Drawing } from "../drawing";
import { GoOn } from "../go-on";
import { Jars } from "../jars";
import { Subject } from "../subject";
import type { Step } from "./view";

const fresh = (): FirstTry => ({
  thing: "",
  predicted: null,
  decision: null,
  end: null,
  startedAt: now(),
  endedAt: null,
});

export const tryGuess: Step = (o) => (o.part === 0 ? pick(o) : guess(o));

const pick: Step = ({ draft, change, next, skip }) => {
  const words = onramp.tryGuess;
  const { unnamed } = words;
  const thing = draft.firstTry?.thing ?? "";
  const picked = () =>
    next({
      firstTry: {
        ...(draft.firstTry ?? fresh()),
        thing: thing.trim() || unnamed,
        startedAt: now(),
      },
    });
  return {
    above: <Drawing name="box" />,
    title: words.title,
    help: words.body,
    body: (
      <Field
        {...words.thing}
        value={thing === unnamed ? "" : thing}
        onChangeText={(text) =>
          change({ firstTry: { ...(draft.firstTry ?? fresh()), thing: text } })
        }
        maxLength={60}
        returnKeyType="done"
        onSubmitEditing={picked}
      />
    ),
    footer: (
      <>
        <Button label={words.button} onPress={picked} />
        <Button label={words.skip} kind="quiet" onPress={skip} />
      </>
    ),
  };
};

const guess: Step = ({ draft, change, next, skip }) => {
  const words = onramp.tryGuess;
  const mine = draft.firstTry ?? fresh();
  return {
    above: <Subject>{mine.thing}</Subject>,
    title: words.question,
    body: (
      <RatingTen
        {...onramp.discomfort}
        value={mine.predicted}
        onChange={(predicted) => change({ firstTry: { ...mine, predicted } })}
        label={words.question}
      />
    ),
    footer: <GoOn ready={canContinue(draft)} onNext={next} onSkip={skip} skipLabel={words.skip} />,
  };
};

export const tryDecide: Step = ({ draft, change, next, skip }) => {
  const words = onramp.tryDecide;
  const mine = draft.firstTry!;
  return {
    above: <Subject>{mine.thing}</Subject>,
    title: words.title,
    help: words.body,
    body: (
      <ChoiceList
        options={toOptions(words.options)}
        value={mine.decision}
        onChange={(decision) => change({ firstTry: { ...mine, decision, endedAt: now() } })}
        label={words.title}
      />
    ),
    footer: (
      <GoOn
        ready={canContinue(draft)}
        onNext={next}
        onSkip={skip}
        skipLabel={onramp.tryGuess.skip}
      />
    ),
  };
};

export const tryRate: Step = ({ draft, change, next, skip }) => {
  const words = onramp.tryRate;
  const mine = draft.firstTry!;
  return {
    above: <Subject>{mine.thing}</Subject>,
    title: words.title,
    help: words.question,
    body: (
      <>
        <RatingTen
          {...onramp.discomfort}
          value={mine.end}
          onChange={(end) => change({ firstTry: { ...mine, end } })}
          label={words.question}
        />
        <HelpLink label={onramp.about.help} />
      </>
    ),
    footer: <GoOn ready={canContinue(draft)} onNext={next} onSkip={skip} />,
  };
};

export const tryResult: Step = ({ draft, next }) => {
  const result = firstTryResult(draft);
  const { predicted, end } = draft.firstTry ?? {};
  const has = result && predicted != null && end != null;
  const words = has ? onramp.tryResult[result](predicted, end) : null;
  return {
    title: words?.title ?? onramp.tryRate.title,
    body: has ? (
      <>
        <Jars guess={predicted} end={end} />
        <Enter index={5}>
          <T>{words?.text}</T>
        </Enter>
        <Enter index={5}>
          <T tone="inkSoft">{onramp.tryResult.note}</T>
        </Enter>
      </>
    ) : null,
    footer: <Button label={onramp.nav.continue} onPress={() => next()} />,
  };
};
