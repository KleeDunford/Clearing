/** The days on which they were here, and what they did about their home on one of them. */
import { list, profileOf } from "../data";
import { practiceDates } from "../roadmap";
import { activeRooms } from "../rooms";
import { safetyNotes, safetyOpen, visitOn } from "../safety";
import type { SafetyNow } from "../safety";
import { addDays, journalDateFor } from "../time";
import type {
  CollectionName,
  Data,
  DateKey,
  Id,
  LetterFrom,
  LetterStepId,
  SafetyItem,
} from "../types";
import { nameFor } from "./half-done";

/** Everything they write or do is in one of these. The others are written by the app itself. */
const THEIRS = [
  ...["course", "pauses", "sorts", "maybeBoxes", "memories", "ownWords", "reflections"],
  ...["rooms", "roomRatings", "checkIns", "drafts"],
] as CollectionName[];

/** Whatever they did counts: a lesson, a sort, one step for the stove, a line in the notebook. */
export function datesUsed(data: Data): Set<DateKey> {
  const days = new Set<DateKey>([
    ...Object.keys(data.reflections),
    ...practiceDates(data, "pause"),
    ...practiceDates(data, "sort"),
    ...practiceDates(data, "safe"),
    journalDateFor(profileOf(data).onrampDoneAt ?? 0),
  ]);
  for (const collection of THEIRS)
    for (const { createdAt, updatedAt } of list(data, collection)) {
      days.add(journalDateFor(createdAt));
      days.add(journalDateFor(updatedAt));
    }
  return days;
}

/** One thing they did for their home on a day. The words are in content/safety. */
export type DidForHome =
  | { kind: "step"; item: SafetyItem; step: string }
  | { kind: "right"; item: SafetyItem }
  | { kind: "letter"; from: LetterFrom; step: LetterStepId }
  /** A step in a room. Without its words when names stay off Today. */
  | { kind: "room"; step: string | null }
  /** `area` is null when it has no name, or when names stay off Today. */
  | { kind: "sort"; id: Id; area: string | null };

export interface SoFar {
  did: DidForHome[];
  /** What comes first tomorrow. Null when all of it is right, and when tomorrow is the day itself. */
  next: SafetyNow | null;
}

/**
 * The evening card of somebody with a letter: what they did for it today, and what is next (E17).
 * Null when it was nothing: then nothing is said about it.
 */
export function soFarToday(data: Data, today: DateKey): SoFar | null {
  const notes = safetyNotes(data).filter(({ on }) => on === today);
  // Once something is right, that says it all, and its steps aren't told one by one.
  const right = notes.flatMap((note) => (note.kind === "right" ? note.item : []));
  const did = notes.flatMap((note): DidForHome[] => {
    if (note.kind === "steps")
      return right.includes(note.item)
        ? []
        : note.steps.map((step) => ({ kind: "step", item: note.item, step }));
    if (note.kind === "right") return [{ kind: "right", item: note.item }];
    if (note.kind === "letter")
      return note.steps.map((step) => ({ kind: "letter", from: note.from, step }));
    return [];
  });
  // One that was ticked off with a step for their safety is there already.
  const told = notes.flatMap((note) => (note.kind === "steps" ? note.steps : []));
  for (const { doneAt, text } of activeRooms(data).flatMap((room) => room.steps))
    if (doneAt && journalDateFor(doneAt) === today && !told.includes(text))
      did.push({ kind: "room", step: nameFor(data, text) });
  for (const { id, area, journalDate, firstTry } of list(data, "sorts"))
    if (journalDate === today && !firstTry)
      did.push({ kind: "sort", id, area: nameFor(data, area) });
  const tomorrow = addDays(today, 1);
  const next = visitOn(data, tomorrow) ? null : (safetyOpen(data, tomorrow)[0] ?? null);
  return did.length ? { did, next } : null;
}
