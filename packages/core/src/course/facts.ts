/**
 * What the app knows already, for a lesson that would otherwise ask it again or teach past it. A
 * card's block can wait for a fact, or make way for one.
 *
 * Exported from the package's index, not from ./index: Patterns reads the thoughts that helped, and
 * those read the course.
 */
import { checkInDue } from "../check-in";
import { list, safetyOf, settingsOf } from "../data";
import { headline, whenItComesIn } from "../insights";
import { roomInFocus } from "../rooms";
import { SAFETY_ITEMS } from "../safety";
import { howItWent } from "../sort";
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

/** Whether to show a block that waits for one fact, or makes way for others. */
export function lessonShows(
  data: Data,
  { when, unless = [] }: { when?: LessonFact; unless?: LessonFact | readonly LessonFact[] },
  today: DateKey,
): boolean {
  const known = (fact: LessonFact) => lessonFact(data, fact, today);
  return (!when || known(when)) && ![unless].flat().some(known);
}

/** The last time they guessed how a sort would feel, and the hardest moment they then said it had. */
export function lastGuess(data: Data): { guess: Rating10; was: Rating10 } | null {
  for (const sort of list(data, "sorts").reverse()) {
    const went = howItWent(sort);
    if (sort.predicted !== null && went) return { guess: sort.predicted, was: went.peak };
  }
  return null;
}
