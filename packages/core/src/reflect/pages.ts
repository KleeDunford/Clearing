/**
 * The days as pages of a notebook: how a saved one is read, how their own words on it are changed
 * or taken out, and how the days stand in a row. What came in and went out on a closed day stays
 * the way it was. Their words are theirs on any day.
 */
import { applyChanges, list, put } from "../data";
import { addDays } from "../time";
import type {
  Belief,
  Change,
  Data,
  DateKey,
  Id,
  Ms,
  PauseRecord,
  Reflection,
  SortSession,
} from "../types";
import { closingFor } from "./after";
import {
  answerWithLines,
  askedAgain,
  asAnswered,
  daysToRead,
  dayToRead,
  saysQuiet,
  saysSort,
  sortKey,
  sortsOn,
  withoutThings,
} from "./day";
import { notesOn } from "./notes";

/* ------------------------------------------------------ what they left where it was */

export interface LeftThere {
  /**
   * Those the app knows about: they said so under "Something is tempting me". A practice trip on
   * which nothing caught their eye is a line of its own: see `notesOn`.
   */
  known: PauseRecord[];
  /** Those they only counted, in the look-back. */
  others: number;
}

/** Things they wanted that day and left where they were. */
export function leftThere(
  data: Data,
  { pauseIds, urgesRidden }: Pick<Reflection, "pauseIds" | "urgesRidden">,
): LeftThere {
  const known = pauseIds
    .flatMap((id) => data.pauses[id] ?? [])
    .filter((p) => p.outcome === "left" || p.waitResult === "left")
    // Taken off the count again: then it isn't said.
    .slice(0, urgesRidden);
  const others = urgesRidden - known.length;
  return { known: known.filter((p) => !p.practiceTrip || p.item.trim()), others };
}

/** Things they put off deciding about on that day, and still haven't decided. */
export const stillWaiting = (data: Data, date: DateKey): PauseRecord[] =>
  list(data, "pauses").filter(
    (p) => p.journalDate === date && p.outcome === "waiting" && !p.waitResult,
  );

/* ------------------------------------------------------------------ the days in a row */

/** Nothing on it but the day itself, and how it was. */
export const isPlainDay = (data: Data, day: Reflection): boolean =>
  closingFor(day) === "quiet" &&
  saysQuiet(day) &&
  !sortsOn(data, day.id).some((sort) => saysSort(day, sort)) &&
  !notesOn(data, day).length;

/**
 * The rows of a list of days, newest first. Plain days that follow each other are one row, because
 * ten times "a quiet day" would bury the days with something to read.
 */
export function joinPlainDays<Row extends { date: DateKey }>(
  rows: readonly Row[],
  isPlain: (row: Row) => boolean,
): Row[][] {
  const joined: Row[][] = [];
  for (const row of rows) {
    const [last] = joined.at(-1)?.slice(-1) ?? [];
    const next = last && last.date === addDays(row.date, 1) && isPlain(last) && isPlain(row);
    if (next) joined.at(-1)!.push(row);
    else joined.push([row]);
  }
  return joined;
}

/** Their own sentence, for a place where it is read in passing. A thought only if they kept it. */
export const ownWordsOn = (day: Pick<Reflection, "learned" | "reframe" | "keepThought">): string =>
  day.learned || (day.keepThought ? day.reframe : "");

/**
 * The day the notebook opens on: the last one with their own words. Never the words of a hard day,
 * which nobody should walk into: the evening after one the notebook shows that day without them
 * (`covered`), and from the next look-back on it goes past it.
 */
export function openPage(data: Data): { day: Reflection; covered: boolean } | null {
  const [newest, ...older] = daysToRead(data);
  if (!newest) return null;
  const isHard = (day: Reflection) => closingFor(day) === "hard";
  if (isHard(newest)) return { day: newest, covered: true };
  const written = [newest, ...older].find((day) => ownWordsOn(day) && !isHard(day));
  return { day: written ?? newest, covered: false };
}

/* ------------------------------------------------------------- their words, on any day */

/** What they wrote after a sort. */
export type SortNotes = Pick<SortSession, "hardest" | "easier">;

export interface WordsOfDay {
  learned: string;
  reframe: string;
  keepThought: boolean;
  /** By the id of the sort. */
  notes: Record<Id, SortNotes>;
}

/** Everything they wrote on a day themselves, to change. */
export function wordsOfDay(data: Data, date: DateKey): WordsOfDay {
  const day = data.reflections[date];
  return {
    learned: day?.learned ?? "",
    reframe: day?.reframe ?? "",
    keepThought: !!day?.keepThought,
    notes: Object.fromEntries(
      sortsOn(data, date)
        .filter((s) => s.hardest || s.easier)
        .map(({ id, hardest, easier }) => [id, { hardest, easier }]),
    ),
  };
}

/** Changes their words on a saved day, however long ago it was. Whatever else is on it stays. */
export function changeWords(
  data: Data,
  date: DateKey,
  { notes = {}, ...edits }: Partial<WordsOfDay>,
  now: Ms,
): Change[] {
  const day = data.reflections[date];
  if (!day) return [];
  const { keepThought, question, ...rest } = { ...day, ...edits };
  const reframe = rest.reframe.trim();
  const words = { learned: rest.learned.trim(), reframe };
  const changed =
    words.learned !== day.learned ||
    reframe !== day.reframe ||
    !!(keepThought && reframe) !== !!day.keepThought;
  return [
    ...(changed
      ? [
          put("reflections", {
            ...rest,
            ...words,
            ...(question && reframe ? { question } : null),
            ...(keepThought && reframe ? { keepThought } : null),
            updatedAt: now,
          }),
        ]
      : []),
    ...Object.entries(notes).flatMap(([id, said]) => changeNotes(data, id, said)),
  ];
}

function changeNotes(data: Data, id: Id, notes: SortNotes): Change[] {
  const sort = data.sorts[id];
  const said = { hardest: notes.hardest.trim(), easier: notes.easier.trim() };
  if (!sort || (sort.hardest === said.hardest && sort.easier === said.easier)) return [];
  // Barely later than its last change: the day its pile left can be read from that.
  return [put("sorts", { ...sort, ...said, updatedAt: sort.updatedAt + 1 })];
}

/* --------------------------------------------------------------- taking a line out */

/** One line that can be taken out of a day. `at` counts the sentences, from 0. */
export type OwnLine =
  | { in: "learned" | "reframe"; at: number }
  | { in: "hardest" | "easier"; id: Id; at: number }
  | { in: "cameIn" | "wentOut" | "arrived" | "sorted"; id: Id }
  /** What else there was on the day, by the key of the line. */
  | { in: "note"; id: string }
  | { in: "belief"; belief: Belief }
  | { in: "leftThere" | "feelings" };

/** Without one of these, the day isn't one on which nothing happened. */
const THINGS: readonly OwnLine["in"][] = [
  ...(["cameIn", "wentOut", "arrived", "leftThere", "sorted", "note"] as const),
];

/** One name for a line, to tell it from every other on the same day. */
export const lineKey = (line: OwnLine): string =>
  JSON.stringify([
    line.in,
    "id" in line ? line.id : "",
    "at" in line ? line.at : "",
    "belief" in line ? line.belief : "",
  ]);

/**
 * The sentences of a text, each with the space after it, so that joined they are the text again. A
 * new line ends one too. "Mr." doesn't: a word of up to three letters with a period after it stays
 * with what follows, and too few pieces are better than half a name.
 */
export function sentencesOf(text: string): string[] {
  const pieces = text.match(/[^.!?…\n]*(?:[.!?…]+["'”’)\]]*(?:\s+|$)|[.!?…]+|\n+|$)/g) ?? [];
  const sentences: string[] = [];
  let open = false;
  for (const piece of pieces) {
    if (!piece) continue;
    if (open) sentences[sentences.length - 1] += piece;
    else sentences.push(piece);
    const so = sentences.at(-1)!;
    open = !/[.!?…]["'”’)\]]*\s+$|\n\s*$/.test(so) || /(^|\s)\p{L}{1,3}\.\s+$/u.test(so);
  }
  return sentences.filter((sentence, i) => sentence.trim() || i > 0);
}

/** A day as it was when they began to take lines out: every one of them can be put back into it. */
export interface DayBefore {
  day: Reflection;
  sorts: SortSession[];
}
export function dayBefore(data: Data, date: DateKey): DayBefore | null {
  const day = dayToRead(data, date);
  return day && { day, sorts: sortsOn(data, date) };
}

/**
 * The day without these lines, on any day. Called again with one line less, that one is back. The
 * rest of the day stays as it is now. What a line said had left, or had been bought after waiting,
 * waits again while it is out.
 */
export function takeOutLines(
  data: Data,
  { day: before, sorts }: DayBefore,
  lines: readonly OwnLine[],
  now: Ms,
): Change[] {
  const live = data.reflections[before.id];
  if (!live) return [];
  const taken = new Set(lines.map(lineKey));
  const out = (line: OwnLine) => taken.has(lineKey(line));
  const rest = (text: string, line: (at: number) => OwnLine) =>
    sentencesOf(text)
      .filter((_, at) => !out(line(at)))
      .join("")
      .trim();
  const reframe = rest(before.reframe, (at) => ({ in: "reframe", at }));
  const things = lines.some((l) => THINGS.includes(l.in));
  const linesOut = [
    ...(before.linesOut ?? []),
    ...lines.flatMap((l) => (l.in === "sorted" ? sortKey(l.id) : l.in === "note" ? l.id : [])),
  ];
  const stays = { ...live };
  // Each of these is said again below, when the day still has it.
  for (const said of ["keepThought", "question", "arrived", "thingsTakenOut", "linesOut"] as const)
    delete stays[said];
  const arrived = (before.arrived ?? []).filter(({ id }) => !out({ in: "arrived", id }));
  const wentOut = before.wentOut.filter(({ id }) => !out({ in: "wentOut", id }));
  const cameIn = before.cameIn.filter(({ id }) => !out({ in: "cameIn", id }));
  const was = dayToRead(data, live.id)!;
  const answers = answerWithLines(data, live.id, { was, is: { cameIn, wentOut } }, now);
  const after = applyChanges(data, answers);
  const again = askedAgain(after, before, { cameIn, wentOut });
  const day: Reflection = {
    ...stays,
    // With what was added after they had looked back, so nothing they take out comes in again.
    ...{ pauseIds: before.pauseIds, sortIds: before.sortIds },
    ...(before.boxIds && { boxIds: before.boxIds }),
    learned: rest(before.learned, (at) => ({ in: "learned", at })),
    reframe,
    ...(before.question && reframe ? { question: before.question } : null),
    ...(before.keepThought && reframe ? { keepThought: true } : null),
    ...(arrived.length ? { arrived } : null),
    cameIn,
    wentOut,
    urgesRidden: out({ in: "leftThere" }) ? 0 : before.urgesRidden,
    feelings: out({ in: "feelings" }) ? [] : before.feelings,
    beliefs: before.beliefs.filter((belief) => !out({ in: "belief", belief })),
    ...(things || before.thingsTakenOut ? { thingsTakenOut: true } : null),
    ...(linesOut.length ? { linesOut } : null),
    updatedAt: now,
  };
  return [
    ...answers,
    put("reflections", withoutThings(asAnswered(after, day), again)),
    ...sorts.flatMap(({ id, hardest, easier }) =>
      changeNotes(after, id, {
        hardest: rest(hardest, (at) => ({ in: "hardest", id, at })),
        easier: rest(easier, (at) => ({ in: "easier", id, at })),
      }),
    ),
  ];
}
