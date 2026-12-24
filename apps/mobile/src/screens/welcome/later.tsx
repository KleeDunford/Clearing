import type { SpotName } from "@clearing/content";
import { onramp } from "@clearing/content/onramp";
import { toOptions } from "@clearing/content/pause";
import {
  answerComesIn,
  answerLaterSafety,
  answerSticking,
  closeLater,
  laterPages,
  MAY_BE_MISSING,
  profileOf,
  safetyOf,
  stickingOf,
} from "@clearing/core";
import type {
  Change,
  Data,
  HomeQuestion,
  HowOften,
  LaterQuestions,
  LaterSafety,
  SafetyAnswer,
  StickingPoint,
} from "@clearing/core";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Chips, Flow, Group, Groups, TickList } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { Drawing } from "./drawing";
import { Thanks } from "./thanks";

type Question = StickingPoint | HomeQuestion;
type Save = (rule: (data: Data) => Change[]) => void;

/** What has an answer already, whichever question it is. */
function isAnswered(data: Data, question: Question): boolean {
  if (question === "comesIn") return profileOf(data).acquires.length > 0;
  return !!(
    safetyOf(data).answers[question as LaterSafety] ?? stickingOf(data)[question as StickingPoint]
  );
}

/** The short questions of the second and third day, a few to a page. Each is saved at once. */
export function Later({ which }: { which: LaterQuestions }) {
  const data = useData();
  const router = useRouter();
  // What was open when they came. An answer doesn't take its question off the page.
  const [pages] = useState<Question[][]>(() => laterPages(store.getData(), which));
  const [at, setAt] = useState(() =>
    Math.max(
      0,
      pages.findIndex((page) => page.some((question) => !isAnswered(store.getData(), question))),
    ),
  );
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const next = () => {
    if (at < pages.length - 1) return setAt(at + 1);
    tap("done");
    void commit(closeLater(store.getData(), which, true, now()));
    // Six answers put the habits in an order of their own, so that is what they see next.
    if (which === "habits") router.replace("/roadmap?new=1");
    else leave();
  };
  const save: Save = (rule) => void commit(rule(store.getData()));

  const page = pages[at];
  // Everything has its answer already, from here or from the pages it is about.
  if (!page) return <Redirect href="/" />;
  const comesIn = page.includes("comesIn");
  const { habits, home } = onramp;
  const drawing: SpotName =
    which === "habits" ? (at ? "drawer" : "door") : comesIn ? "bag" : "alarm";
  return (
    <Flow
      step={`${which} ${at}`}
      progress={{ at: at + 1, of: pages.length }}
      onBack={at > 0 ? () => setAt(at - 1) : undefined}
      onClose={leave}
      textSize
      above={<Drawing name={drawing} />}
      title={comesIn ? home.questions.comesIn : onramp[which].title}
      help={comesIn ? home.comesIn.help : which === "habits" && !at ? habits.help : undefined}
      next={{
        onPress: next,
        needs: !page.some((question) => isAnswered(data, question)) && onramp.needs,
      }}
      skip={next}
    >
      {comesIn ? (
        <TickList
          options={toOptions(home.comesIn.options)}
          value={profileOf(data).acquires}
          onChange={(routes) => save((d) => answerComesIn(d, routes, now()))}
          label={home.questions.comesIn}
        />
      ) : which === "habits" ? (
        <Habits points={page as StickingPoint[]} save={save} />
      ) : (
        <Safety items={page as LaterSafety[]} save={save} />
      )}
    </Flow>
  );
}

/** One short question and its answers, on a line. Pressed again, an answer stays. */
function Ask<V extends string>({
  label,
  options,
  value,
  onChange,
  thanks,
}: {
  label: string;
  options: { value: V; label: string }[];
  value: V | undefined;
  onChange: (value: V) => void;
  thanks?: string | false;
}) {
  return (
    <Group label={label}>
      <Chips
        single
        label={label}
        options={options}
        value={value ? [value] : []}
        onChange={([picked]) => picked && onChange(picked)}
      />
      {thanks === undefined ? null : <Thanks>{thanks}</Thanks>}
    </Group>
  );
}

const HOW_OFTEN = (Object.keys(onramp.habits.answers) as HowOften[]).map((value) => ({
  value,
  label: onramp.habits.answers[value],
}));

function Habits({ points, save }: { points: StickingPoint[]; save: Save }) {
  const said = stickingOf(useData());
  return (
    <Groups>
      {points.map((point) => (
        <Ask
          key={point}
          label={onramp.habits.questions[point]}
          options={HOW_OFTEN}
          value={said[point]}
          onChange={(answer) => save((d) => answerSticking(d, point, answer, now()))}
        />
      ))}
    </Groups>
  );
}

function Safety({ items, save }: { items: LaterSafety[]; save: Save }) {
  const { questions, answers, note } = onramp.home;
  const said = safetyOf(useData()).answers;
  // Once is enough for thanks.
  const first = items.find((item) => said[item] === "problem");
  return (
    <Groups>
      {items.map((item) => (
        <Ask
          key={item}
          label={questions[item]}
          options={(Object.keys(answers) as SafetyAnswer[])
            .filter((answer) => answer !== "na" || MAY_BE_MISSING.includes(item))
            .map((answer) => ({ value: answer, label: answers[answer] }))}
          value={said[item]}
          onChange={(answer) => save((d) => answerLaterSafety(d, item, answer, now()))}
          thanks={item === first && note}
        />
      ))}
    </Groups>
  );
}
