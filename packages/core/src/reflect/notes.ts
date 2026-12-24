/**
 * What else there was on a day, beside what came in, what went out and the sorting: a memory they
 * wrote down, a step for a room or for their safety, a letter they dealt with, a box, a room they
 * looked at. A line each, for the look-back and the notebook. Whatever they told the app about a day
 * is said somewhere on it, so a day with something in it is never called quiet (a test goes through
 * every kind). Nothing here counts anything.
 */
import { list, safetyOf } from "../data";
import { safetyNotes } from "../safety/notes";
import type { SafetyNote } from "../safety/notes";
import { journalDateFor } from "../time";
import type {
  Data,
  DateKey,
  Id,
  LetterFrom,
  LetterStepId,
  Ms,
  Reflection,
  SafetyItem,
  WentOut,
} from "../types";
import { boxLine, lookedInto } from "./day";

type Kind =
  | { kind: "memory"; item: string }
  /** Something that tempted them, and that they gave time. */
  | { kind: "waited"; item: string }
  /** A practice trip, however it ended. What came along is on the list of what came in. */
  | { kind: "trip" }
  /** A Maybe box they looked into, and one they made by itself. A sort says that it had one. */
  | { kind: "box" | "boxMade"; id: Id; label: string }
  /** One thing they decided about by itself. */
  | { kind: "decided"; id: Id; item: string }
  | { kind: "checkIn" }
  | { kind: "roomStep"; roomId: Id; step: string }
  /** They said how a room is, and it doesn't work better than before. */
  | { kind: "roomRated"; roomId: Id }
  | { kind: "step"; item: SafetyItem; step: string }
  /** The letter they put in, and the day that was in it. */
  | { kind: "letterCame"; from: LetterFrom }
  | { kind: "visit"; from: LetterFrom }
  | { kind: "letterStep"; from: LetterFrom; step: LetterStepId };
type Note = Kind | Exclude<SafetyNote, { kind: "steps" | "letter" }>;
/** `key` is one name for the line, the same every time: with it they can take it out of the day. */
export type DayNote = Note & { on: DateKey; at: Ms; key: string };

/** Worked out once for everything as it is, because a list of days asks for every one of them. */
const known = new WeakMap<Data, Map<DateKey, DayNote[]>>();

function byDay(data: Data): Map<DateKey, DayNote[]> {
  const before = known.get(data);
  if (before) return before;
  const days = new Map<DateKey, DayNote[]>();
  for (const note of [...forHome(data), ...fromTools(data)].sort((a, b) => a.at - b.at))
    days.set(note.on, [...(days.get(note.on) ?? []), note]);
  known.set(data, days);
  return days;
}
const noteOf = (on: DateKey, at: Ms, key: string, note: Note): DayNote => ({
  ...note,
  on,
  at,
  key,
});

/** Rooms, the safety list and letters. */
function forHome(data: Data): DayNote[] {
  const notes: DayNote[] = [];
  /** Steps of the safety list by day, in the words they saw. */
  const told = new Set<string>();
  const better = new Set<string>();
  for (const note of safetyNotes(data)) {
    const { on, at } = note;
    if (note.kind === "steps")
      for (const step of note.steps) {
        told.add(`${on} ${step}`);
        notes.push(
          noteOf(on, at, `step:${note.item}:${step}`, { kind: "step", item: note.item, step }),
        );
      }
    else if (note.kind === "letter")
      for (const step of note.steps)
        notes.push(
          noteOf(on, at, `letterStep:${step}`, { kind: "letterStep", from: note.from, step }),
        );
    else {
      if (note.kind === "roomBetter") better.add(`${note.roomId}:${on}`);
      const what = "roomId" in note ? note.roomId : "item" in note ? note.item : note.from;
      notes.push({ ...note, key: `${note.kind}:${what}` });
    }
  }
  for (const { id: roomId, steps } of list(data, "rooms"))
    for (const { id, text: step, doneAt } of steps) {
      if (doneAt === null) continue;
      const on = journalDateFor(doneAt);
      // The same step on the safety list was done with it, and is said there.
      if (!told.has(`${on} ${step}`))
        notes.push(noteOf(on, doneAt, `roomStep:${id}`, { kind: "roomStep", roomId, step }));
    }
  for (const { roomId, journalDate: on, createdAt: at } of list(data, "roomRatings"))
    if (!better.has(`${roomId}:${on}`))
      notes.push(noteOf(on, at, `roomRated:${roomId}`, { kind: "roomRated", roomId }));
  for (const { from, day, savedAt, went = [], settledAt } of safetyOf(data).letters ?? []) {
    notes.push(
      noteOf(journalDateFor(savedAt), savedAt, "letterCame", { kind: "letterCame", from }),
    );
    // It comes first on its day. For one that was settled before it nobody came.
    const over = !!settledAt && !!day && journalDateFor(settledAt) < day;
    const days = [...went.map((w) => w.day), ...(day && !over ? [day] : [])];
    for (const on of new Set(days)) notes.push(noteOf(on, 0, "visit", { kind: "visit", from }));
  }
  return notes;
}

/** The tools: something tempting, one thing on its own, a Maybe box, a memory and the check. */
function fromTools(data: Data): DayNote[] {
  return [
    ...list(data, "memories").map(({ id, item, journalDate, createdAt }) =>
      noteOf(journalDate, createdAt, `memory:${id}`, { kind: "memory", item }),
    ),
    ...list(data, "pauses").flatMap(
      ({ id, item, journalDate, createdAt, outcome, practiceTrip }) => [
        ...(practiceTrip ? [noteOf(journalDate, createdAt, `trip:${id}`, { kind: "trip" })] : []),
        ...(outcome === "waiting"
          ? [noteOf(journalDate, createdAt, `waited:${id}`, { kind: "waited", item })]
          : []),
      ],
    ),
    ...list(data, "sorts").flatMap(({ id, firstTry, area, journalDate, createdAt }) =>
      firstTry
        ? [noteOf(journalDate, createdAt, `decided:${id}`, { kind: "decided", id, item: area })]
        : [],
    ),
    ...list(data, "maybeBoxes").flatMap((box) => {
      const { id, label, sortId, journalDate, createdAt, revisitedAt } = box;
      const on = lookedInto(box);
      return [
        ...(sortId === null
          ? [noteOf(journalDate, createdAt, `boxMade:${id}`, { kind: "boxMade", id, label })]
          : []),
        ...(on ? [noteOf(on, revisitedAt!, `box:${id}`, { kind: "box", id, label })] : []),
      ];
    }),
    ...list(data, "checkIns").map(({ id, journalDate, createdAt }) =>
      noteOf(journalDate, createdAt, `checkIn:${id}`, { kind: "checkIn" }),
    ),
  ];
}

/**
 * In the order they did them, without those they took out of the day. A box or a thing that left that
 * day is on the list of what went out already.
 */
export const notesOn = (
  data: Data,
  {
    id,
    wentOut,
    linesOut = [],
  }: { id: DateKey; wentOut: readonly WentOut[] } & Pick<Reflection, "linesOut">,
): readonly DayNote[] =>
  (byDay(data).get(id) ?? []).filter(
    (note) =>
      !linesOut.includes(note.key) &&
      !(note.kind === "box" && wentOut.some((w) => w.id === boxLine(note.id))) &&
      !(note.kind === "decided" && wentOut.some((w) => w.sortId === note.id)),
  );
