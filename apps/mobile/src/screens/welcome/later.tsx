import type { SpotName } from "@clearing/content";
import { onramp } from "@clearing/content/onramp";
import { toOptions } from "@clearing/content/pause";
import {
  answerComesIn,
  answerLaterSafety,
  answerSticking,
  closeLater,
  homeQuestions,
  MAY_BE_MISSING,
  profileOf,
  safetyOf,
  STICKING_POINTS,
  stickingOf,
} from "@clearing/core";
import type {
  Change,
  Data,
  HomeQuestion,
  HowOften,
  LaterQuestions,
  SafetyAnswer,
  StickingPoint,
} from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ChoiceList, Flow, HelpLink, TickList } from "@/components";
import type { FlowProps } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { Drawing } from "./drawing";
import { Thanks } from "./thanks";
import { useBeat } from "./use-beat";

type View = Pick<FlowProps, "above" | "title" | "help" | "children"> & {
  /** Whether there is an answer to go on with. */
  answered: boolean;
};
/** Saves an answer. With `on`, the next question comes by itself. */
type Save = (rule: (data: Data) => Change[], on?: boolean) => void;

const ART: Record<StickingPoint | HomeQuestion, SpotName> = {
  incoming: "door",
  deciding: "hands",
  noPlace: "shelf",
  gettingAround: "hall",
  thread: "drawer",
  unaware: "notebook",
  comesIn: "bag",
  paths: "path",
  exits: "door",
  stove: "kettle",
  heaters: "armchair",
  alarms: "alarm",
};

/** The short questions of the second and third day, one to a page. Every answer is saved at once. */
export function Later({ which }: { which: LaterQuestions }) {
  const data = useData();
  const router = useRouter();
  const beat = useBeat();
  // What was open when they came. An answer doesn't take its question off the list.
  const [questions] = useState<readonly (StickingPoint | HomeQuestion)[]>(() =>
    which === "home" ? homeQuestions(store.getData()) : STICKING_POINTS,
  );
  const [at, setAt] = useState(() =>
    which === "home"
      ? 0
      : Math.max(
          0,
          STICKING_POINTS.findIndex((point) => !stickingOf(store.getData())[point]),
        ),
  );
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const next = () => {
    beat.stop();
    if (at < questions.length - 1) return setAt(at + 1);
    tap("done");
    void commit(closeLater(store.getData(), which, true, now()));
    // Six answers put the habits in an order of their own, so that is what they see next.
    if (which === "habits") router.replace("/roadmap?new=1");
    else leave();
  };
  const save: Save = (rule, on) => {
    beat.stop();
    void commit(rule(store.getData()));
    if (on) beat.after(next);
  };

  const question = questions[at];
  if (!question) return null;
  const { answered, children, ...view } =
    question === "comesIn"
      ? comesIn(data, save)
      : which === "home"
        ? safety(question as Exclude<HomeQuestion, "comesIn">, data, save)
        : sticking(question as StickingPoint, data, save);
  return (
    <Flow
      step={question}
      progress={{ at: at + 1, of: questions.length }}
      onBack={at > 0 ? () => setAt(at - 1) : undefined}
      onClose={leave}
      above={<Drawing name={ART[question]} />}
      over={onramp[which].over}
      {...view}
      help={view.help ?? (at === 0 ? onramp[which].help : undefined)}
      next={{ onPress: next, needs: !answered && onramp.needs }}
      skip={next}
    >
      {children}
    </Flow>
  );
}

const HOW_OFTEN = (Object.keys(onramp.habits.answers) as HowOften[]).map((value) => ({
  value,
  label: onramp.habits.answers[value],
}));

function sticking(point: StickingPoint, data: Data, save: Save): View {
  const title = onramp.habits.questions[point];
  const value = stickingOf(data)[point] ?? null;
  return {
    title,
    answered: value !== null,
    children: (
      <ChoiceList
        options={HOW_OFTEN}
        value={value}
        onChange={(answer) => save((d) => answerSticking(d, point, answer, now()), true)}
        label={title}
      />
    ),
  };
}

function comesIn(data: Data, save: Save): View {
  const { questions, comesIn } = onramp.home;
  const { acquires } = profileOf(data);
  return {
    title: questions.comesIn,
    help: comesIn.help,
    answered: acquires.length > 0,
    children: (
      <TickList
        options={toOptions(comesIn.options)}
        value={acquires}
        onChange={(routes) => save((d) => answerComesIn(d, routes, now()))}
        label={questions.comesIn}
      />
    ),
  };
}

function safety(item: Exclude<HomeQuestion, "comesIn">, data: Data, save: Save): View {
  const { questions, answers, note, dangerHelp } = onramp.home;
  const value = safetyOf(data).answers[item] ?? null;
  const options = (Object.keys(answers) as SafetyAnswer[])
    .filter((answer) => answer !== "na" || MAY_BE_MISSING.includes(item))
    .map((answer) => ({ value: answer, label: answers[answer] }));
  return {
    title: questions[item],
    answered: value !== null,
    children: (
      <>
        <ChoiceList
          options={options}
          value={value}
          // A "no" is met with a word of thanks, so it waits for them to go on.
          onChange={(answer) =>
            save((d) => answerLaterSafety(d, item, answer, now()), answer !== "problem")
          }
          label={questions[item]}
        />
        <Thanks>{value === "problem" && note}</Thanks>
        <HelpLink label={dangerHelp} />
      </>
    ),
  };
}
