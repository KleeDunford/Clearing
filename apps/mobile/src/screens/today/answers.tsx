import { patternWords } from "@clearing/content/patterns";
import { roomWords } from "@clearing/content/rooms";
import { letterWords } from "@clearing/content/safety";
import { leavingName } from "@clearing/content/sort";
import { today as words } from "@clearing/content/today";
import {
  addDays,
  addOwnWords,
  answerOffer,
  answerSafety,
  askWhereTomorrow,
  deleteOwnWords,
  journalDateFor,
  makeId,
  maybeNotToday,
  notFixedYet,
  notHereYet,
  patchMain,
  putAway,
  rateOnToday,
  resolveWaiting,
  ROOM_USES,
  ruleAbout,
  safetyNotQuite,
  safetyOf,
  sayHowItWent,
  sayNeeded,
  sayWhereItIs,
  stillLeaving,
  undoMaybeNotToday,
  undoOffer,
  undoPutAway,
  undoSafetyNotQuite,
  unrateOnToday,
  unsayWhereItIs,
  waitLonger,
} from "@clearing/core";
import type {
  Change,
  Data,
  EndedUp,
  Id,
  LeavingRef,
  LetterWent,
  Ms,
  TodayAction,
} from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { TextInstance } from "react-native";
import { Button, Card, ChoiceList, moveFocus, T } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData, useToday } from "@/data";
import { LastDay } from "@/screens/sort/last-day";
import { LeavingAnswers } from "@/screens/sort/leaving-answers";
import { useOpen } from "@/screens/tools/use-open";
import { now } from "@/services/clock";
import { space, useRoom } from "@/theme";
import { AnotherDay } from "./another-day";
import { NARROW } from "./fit";
import { offerWords, stepFor, wordsFor } from "./words";

/** The white card, or the rows. What is said back stands where the question was. */
type Place = "main" | "rows";
type Rule = (data: Data, now: Ms) => Change[];
export interface Answer {
  label: string;
  /** Said once in place of the question, with a way back. */
  said: string;
  rule: Rule;
  undo: Rule;
  /** A page it opens, where the rest of it is said. */
  opens?: string;
  /** It changed the order of the habits, so there is a way to look at it. */
  roadmap?: boolean;
  /** It goes back to the store now, and there can be a last day for that. */
  goesBack?: LeavingRef;
}
export type OnAnswer = (answer: Answer) => void;

/**
 * What is asked and answered on Today itself. What was said back stays where the question was until
 * they leave, so nothing new comes up under the button they have just pressed. The last answer can
 * be taken back.
 */
export function useAnswers() {
  const [given, setGiven] = useState<Partial<Record<Place, Answer>>>({});
  const [last, setLast] = useState<Place | null>(null);
  const open = useOpen();
  useChanged(given);
  // Leaving Today is long enough to be sure.
  useFocusEffect(
    useCallback(
      () => () => {
        setGiven({});
        setLast(null);
      },
      [],
    ),
  );
  const answerIn = (place: Place) => (answer: Answer) => {
    void commit(answer.rule(store.getData(), now()));
    if (answer.opens) return open(answer.opens);
    setGiven({ ...given, [place]: answer });
    setLast(place);
  };
  const undo = () => {
    if (!last) return;
    void commit(given[last]?.undo(store.getData(), now()) ?? []);
    setGiven({ ...given, [last]: undefined });
    setLast(null);
  };
  const said = (place: Place) => {
    const answer = given[place];
    return answer ? (
      <Said
        key={`${answer.label} ${answer.said}`}
        answer={answer}
        place={place}
        onUndo={last === place ? undo : undefined}
      />
    ) : null;
  };
  return { answerIn, said };
}

function Said({
  answer,
  place,
  onUndo,
}: {
  answer: Answer;
  place: Place;
  /** For the last answer. One before it stands. */
  onUndo?: () => void;
}) {
  const open = useOpen();
  const { from, id } = answer.goesBack ?? {};
  const goesBack = stillLeaving(useData()).find((it) => it.from === from && it.id === id);
  const today = useToday();
  // It is read out from here, and a second press lands on words and does nothing.
  const line = useRef<TextInstance>(null);
  useEffect(() => moveFocus(line), []);
  const inside = (
    <>
      <View style={styles.said}>
        <T ref={line} style={styles.words}>
          {goesBack?.plan.backBy
            ? words.endedUp.goesBack(goesBack.plan, today, leavingName(goesBack).many)
            : answer.said}
        </T>
        {onUndo ? (
          <Button kind="quiet" label={words.undo} onPress={onUndo} style={styles.undo} />
        ) : null}
      </View>
      {answer.roadmap ? (
        <Button label={words.seeRoadmap} kind="secondary" onPress={() => open("/roadmap")} />
      ) : null}
      {answer.goesBack ? <LastDay of={answer.goesBack} style={styles.last} /> : null}
    </>
  );
  return place === "main" ? <Card>{inside}</Card> : <View style={styles.answers}>{inside}</View>;
}

/* ---------------------------------------------------------------- the questions */

type Of<K extends TodayAction["kind"]> = Extract<TodayAction, { kind: K }>;
const ASKED = [
  ...["goingOut", "letGo", "waiting", "maybe", "endedUp", "safety", "letterWent"],
  ...["pattern", "offer"],
];
export type Asked =
  | Of<"goingOut">
  | Of<"letGo">
  | Of<"waiting">
  | Of<"maybe">
  | Of<"endedUp">
  | Of<"safety">
  | Of<"letterWent">
  | Of<"pattern">
  | Of<"offer">;
export const isAsked = (action: TodayAction): action is Asked => ASKED.includes(action.kind);

/** Whether a row can be answered where it stands. What they weren't sure of has its page for that. */
export const isAskedHere = (action: TodayAction, data: Data): action is Asked =>
  isAsked(action) && (action.kind !== "safety" || answersTo(action, data).answers.length > 0);

/** The answers, and under them the quieter ones: another day, or not to say. */
interface Choices {
  answers: Answer[];
  quiet: Answer[];
}

function answersTo(action: Asked, data: Data): Choices {
  switch (action.kind) {
    // Which day it left, and moving it to another, are asked in place: see <LeavingAnswers>.
    case "goingOut":
    case "letGo":
      return { answers: [], quiet: [] };
    case "letterWent": {
      const { said, skip } = words.letterWent;
      const { letters, answers: list, fixedAt } = safetyOf(data);
      const answer = (label: string, back: string, how: LetterWent | null): Answer => ({
        label,
        said: back,
        rule: (d, at) => sayHowItWent(d, how, at),
        undo: (d, at) => [patchMain(d, "safety", { letters, answers: list, fixedAt }, at)],
      });
      return {
        answers: letterWords.went
          .options(action.from)
          .map(({ value, label }) => answer(label, said[value], value)),
        quiet: [answer(skip, said.skipped, null)],
      };
    }
    case "pattern": {
      const { save, said, see } = words.pattern;
      const text = patternWords.worth.rule(action.show);
      const id: Id = makeId(now(), randomUUID());
      const [first] = action.show;
      const about = (first && ruleAbout(first)) ?? undefined;
      const keep: Answer = {
        label: save,
        said,
        rule: (d, at) => addOwnWords(d, { id, kind: "rule", text, about }, at),
        undo: (d) => deleteOwnWords(d, id),
      };
      const all = { label: see, said: "", rule: () => [], undo: () => [], opens: action.route };
      return text ? { answers: [keep], quiet: [all] } : { answers: [all], quiet: [] };
    }
    case "waiting": {
      const { id, mayBeGone, online } = action;
      const { waitUntil, waitFrom = null } = data.pauses[id] ?? {};
      const answer = (key: "left" | "took" | "gone" | "notToday", rule: Rule): Answer => ({
        label:
          online && (key === "left" || key === "took")
            ? words.waiting.online[key]
            : words.waiting[key],
        said: words.waiting.said[key],
        rule,
        undo: (d, at) =>
          waitLonger(d, id, { waitUntil: waitUntil ?? journalDateFor(at), waitFrom }, at),
      });
      const leave: Rule = (d, at) => resolveWaiting(d, id, "left", at);
      const later: Rule = (d, at) =>
        waitLonger(d, id, { waitUntil: addDays(journalDateFor(at), 1), waitFrom: null }, at);
      return {
        answers: [
          answer("left", leave),
          answer("took", (d, at) => resolveWaiting(d, id, "took", at)),
        ],
        quiet: [
          answer("notToday", later),
          // Where they saw it, somebody else can have it by now.
          ...(mayBeGone ? [answer("gone", leave)] : []),
        ],
      };
    }
    case "maybe": {
      const { id, route } = action;
      const box = data.maybeBoxes[id];
      // What happens to the box is said on its page, which opens on that question.
      const needed = (yes: boolean): Answer => ({
        label: yes ? words.maybe.yes : words.maybe.no,
        said: "",
        opens: route,
        rule: (d, at) => sayNeeded(d, id, yes, at),
        undo: () => [],
      });
      const later: Answer = {
        label: words.maybe.notToday,
        said: words.maybe.said,
        rule: (d, at) => maybeNotToday(d, id, at),
        undo: (d, at) => (box ? undoMaybeNotToday(d, box, at) : []),
      };
      return { answers: [needed(false), needed(true)], quiet: [later] };
    }
    case "endedUp": {
      const { pauseId, byMail } = action;
      const before = data.pauses[pauseId];
      const undo: Rule = (d, at) => unsayWhereItIs(d, pauseId, at, before);
      const answer = (key: EndedUp | "skipped"): Answer => ({
        label: key === "skipped" ? words.endedUp.skip : words.endedUp.answers[key],
        said: words.endedUp.said[key],
        rule: (d, at) => sayWhereItIs(d, pauseId, key, at),
        undo,
        ...(key === "sendingBack" ? { goesBack: { from: "pause", id: pauseId } } : null),
      });
      const notHere: Answer = {
        label: words.endedUp.notHere,
        said: words.endedUp.said.notHere,
        rule: (d, at) => notHereYet(d, pauseId, at),
        undo,
      };
      const notToday: Answer = {
        label: words.endedUp.notToday,
        said: words.endedUp.said.notToday,
        rule: (d, at) => askWhereTomorrow(d, pauseId, at),
        undo,
      };
      return {
        answers: [
          ...(byMail ? [notHere] : []),
          answer("hasPlace"),
          answer("notYet"),
          answer("leftAgain"),
          answer("sendingBack"),
        ],
        quiet: [notToday, answer("skipped")],
      };
    }
    case "safety": {
      const { item, state } = action;
      const step = stepFor(data, action);
      if (step)
        return {
          answers: [
            {
              label: words.safety.did,
              said: words.safety.said.did(step.next),
              rule: step.done,
              undo: step.undo,
            },
          ],
          quiet: [],
        };
      // Its question, and what a letter says, are on their own pages.
      if (state === "unsure" || item === "housing") return { answers: [], quiet: [] };
      return {
        answers: [
          {
            label: words.safety.fixed,
            said: words.safety.said.fixed,
            rule: (d, at) => answerSafety(d, item, "ok", at),
            undo: (d, at) => notFixedYet(d, item, at),
          },
          {
            label: words.safety.notQuite,
            said: words.safety.said.notQuite,
            rule: (d, at) => safetyNotQuite(d, item, at),
            undo: (d, at) => undoSafetyNotQuite(d, data, at),
          },
        ],
        quiet: [],
      };
    }
    case "offer": {
      const { offer } = action;
      const { yes, no, done } = offerWords(offer);
      const page = offer.kind === "reminder" ? "/settings/reminders" : undefined;
      const changesRoadmap =
        offer.kind === "suggestion" ||
        offer.kind === "again" ||
        (offer.kind === "less" && offer.less.kind === "nextHabit" && !!offer.less.next);
      const answer = (is: boolean): Answer => ({
        label: is ? yes : no,
        said: (is && done) || words.noted,
        rule: (d, at) => answerOffer(d, offer, is, at),
        undo: (_, at) => undoOffer(data, at),
        opens: is ? page : undefined,
        roadmap: is && changesRoadmap,
      });
      // How a room is working is said with one of five answers: see <Levels>.
      return offer.kind === "room"
        ? { answers: [], quiet: [answer(false)] }
        : { answers: [answer(true), answer(false)], quiet: [] };
    }
  }
}

/**
 * What puts away something the app offers by itself, or asks by itself: the X, or "Not today" inside
 * a safety step. A promise has none: it is answered.
 */
export function awayFor(action: TodayAction, data: Data): Answer | null {
  const title = wordsFor(action, data).title;
  const { said } = words.putAway;
  const answer = (line: string): Answer => ({
    label: words.putAway.label(title),
    said: line,
    rule: (d, at) => putAway(d, action, at),
    undo: (d, at) => undoPutAway(d, action, data, at),
  });
  switch (action.kind) {
    case "questions":
    case "checkIn":
    case "offer":
      return answer(said.questions);
    case "safety":
    case "backup":
      return answer(said[action.kind]);
    case "place":
      return action.running ? null : answer(said.place);
    case "lesson":
    case "lookBack":
    case "yesterday":
    case "roomStep":
      return answer(said.week);
    default:
      return null;
  }
}

/* ---------------------------------------------------------------- how they look */

/**
 * The answers to a question, in place. Two that are as good as each other stand side by side, and
 * putting it off is under them in plain words. For something unsafe there is a page about it too.
 */
export function Answers({
  action,
  onAnswer,
  onOpen,
  lead,
  whole = true,
}: {
  action: Asked;
  onAnswer: OnAnswer;
  onOpen: (route: string) => void;
  /** On the white card, where the one thing to do has the main button. */
  lead?: boolean;
  /** False where there was no room for the words of a safety step. */
  whole?: boolean;
}) {
  const narrow = useRoom().width < NARROW;
  const data = useData();
  const { answers, quiet } = answersTo(action, data);
  if (action.kind === "goingOut")
    return <LeavingAnswers onToday it={action.it} onAnswer={onAnswer} />;
  if (action.kind === "letGo") {
    const it = stillLeaving(data).find((l) => l.from === action.from && l.id === action.id);
    // By the name in the question, which can be hidden.
    const named = it && { ...it, what: action.what ?? "", name: action.item ?? "" };
    return named ? <LeavingAnswers onToday it={named} onAnswer={onAnswer} /> : null;
  }
  // On the card the X says "not today". In a row it is one of the answers.
  const away = action.kind === "safety" && !lead ? awayFor(action, data) : null;
  const row: { label: string; onPress: () => void }[] = [
    ...(away ? [{ label: words.safety.notToday, onPress: () => onAnswer(away) }] : []),
    ...quiet.map((answer) => ({ label: answer.label, onPress: () => onAnswer(answer) })),
  ];
  if (action.kind === "safety") {
    const page = (
      <Button
        label={wordsFor(action, data).button}
        kind={lead ? "primary" : "secondary"}
        onPress={() => onOpen(action.route)}
      />
    );
    // Nobody can say they did what they haven't read. Its own page has it, and the same buttons.
    if (!whole || !answers.length)
      return (
        <View>
          {page}
          <Quiet row={row} />
        </View>
      );
    // The page of a letter helps with the step: the words to say, the note, the number.
    if (action.item === "housing")
      return (
        <View>
          {page}
          <Quiet
            row={[{ label: answers[0]!.label, onPress: () => onAnswer(answers[0]!) }, ...row]}
          />
        </View>
      );
    row.push({ label: words.safety.how, onPress: () => onOpen(action.route) });
  }
  const pair = answers.length === 2 && !narrow;
  return (
    <View>
      {action.kind === "offer" && action.offer.kind === "room" ? (
        <Levels roomId={action.offer.id} name={action.offer.name} onAnswer={onAnswer} />
      ) : null}
      <View style={[styles.answers, pair && styles.pair]}>
        {answers.map((answer) => (
          <Button
            key={answer.label}
            label={answer.label}
            kind={lead && action.kind === "safety" ? "primary" : "secondary"}
            onPress={() => onAnswer(answer)}
            style={pair && styles.half}
          />
        ))}
      </View>
      <Quiet row={row}>
        {action.kind === "waiting" || action.kind === "maybe" ? (
          <AnotherDay action={action} onAnswer={onAnswer} style={styles.link} />
        ) : null}
      </Quiet>
    </View>
  );
}

/** What is as good as an answer, in plain words under them. `children` is one more of the kind. */
function Quiet({
  row,
  children,
}: {
  row: { label: string; onPress: () => void }[];
  children?: ReactNode;
}) {
  if (!row.length && !children) return null;
  return (
    <View style={styles.quiet}>
      {row.map((button) => (
        <Button key={button.label} kind="quiet" {...button} style={styles.link} />
      ))}
      {children}
    </View>
  );
}

/** How a room is working now, in one tap. */
function Levels({ roomId, name, onAnswer }: { roomId: Id; name: string; onAnswer: OnAnswer }) {
  const before = useData();
  const { levels, ask } = roomWords.rate;
  return (
    <ChoiceList
      label={ask(name)}
      options={ROOM_USES.map((value) => ({ value, label: levels[value] }))}
      value={null}
      onChange={(use) =>
        onAnswer({
          label: levels[use],
          said: words.room.said,
          rule: (d, at) => rateOnToday(d, roomId, use, at),
          undo: (d, at) => unrateOnToday(d, roomId, before, at),
        })
      }
    />
  );
}

const styles = StyleSheet.create({
  answers: { gap: space.s },
  pair: { flexDirection: "row", alignItems: "stretch" },
  half: { flex: 1, paddingHorizontal: space.s },
  // Its buttons bring air of their own.
  quiet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: space.m,
    marginBottom: -10,
  },
  link: { minHeight: 48, paddingHorizontal: space.xs, paddingVertical: space.s },
  // The button brings enough air of its own.
  said: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.s },
  // With big words the button goes under them.
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
  undo: { minHeight: 48, paddingHorizontal: space.s, paddingVertical: space.s },
  last: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
