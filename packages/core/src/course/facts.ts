/**
 * What the app knows already, for a lesson that would otherwise ask it again or teach past it. A
 * card's block can wait for a fact ("room") or for its absence ("!room").
 *
 * Exported from the package's index, not from ./index: Patterns reads the thoughts that helped, and
 * those read the course.
 */
import { checkInDue } from "../check-in";
import { list, safetyOf, settingsOf } from "../data";
import { headline, whenItComesIn } from "../insights";
import { roomInFocus } from "../rooms";
import { SAFETY_ITEMS } from "../safety";
import type { Data, DateKey, Rating10 } from "../types";

export type LessonFact =
  /** There is a room they are starting with. */
  | "room"
  /** The evening reminder is on. */
  | "reminder"
  /** They have rated a sort, and guessed before it. */
  | "guess"
  /** Every question on the safety list has an answer. */
  | "safetyDone"
  /** The monthly check is due. */
  | "checkDue"
  /** Patterns can say where things tempt them, or that no place stands out. */
  | "places"
  /** Not that yet, but Patterns has something else to say. */
  | "patterns";
export type LessonWhen = LessonFact | `!${LessonFact}`;

export function lessonFact(data: Data, fact: LessonFact, today: DateKey): boolean {
  switch (fact) {
    case "room":
      return roomInFocus(data) !== null;
    case "reminder":
      return settingsOf(data).reminder.on;
    case "guess":
      return lastGuess(data) !== null;
    case "safetyDone":
      return SAFETY_ITEMS.every((item) => safetyOf(data).answers[item]);
    case "checkDue":
      return checkInDue(data, today);
    case "places":
      return whenItComesIn(data, today).place.ready;
    case "patterns":
      return !whenItComesIn(data, today).place.ready && headline(data, today).length > 0;
  }
}

/** Whether to show a block. Several facts have to hold together. */
export function lessonShows(
  data: Data,
  when: LessonWhen | readonly LessonWhen[] | undefined,
  today: DateKey,
): boolean {
  return [when ?? []].flat().every((w) => {
    const not = w.startsWith("!");
    return lessonFact(data, (not ? w.slice(1) : w) as LessonFact, today) !== not;
  });
}

/** The last time they guessed how something would feel and then said how it was. */
export function lastGuess(data: Data): { guess: Rating10; was: Rating10 } | null {
  for (const { predicted, peak, end } of list(data, "sorts").reverse()) {
    const was = peak ?? end;
    if (predicted !== null && was !== null) return { guess: predicted, was };
  }
  return null;
}
