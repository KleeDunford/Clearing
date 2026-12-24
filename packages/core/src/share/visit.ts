/**
 * The page someone reads before they visit a person they care about: when they're going, what
 * they'd like to do, what they'll offer. The lessons ask for some of it and the page can change it,
 * so it is kept once, with the profile's other answers, under the ids the lessons use.
 *
 * There are two notes on it. One is for this visit, and is put away once the visit has been. The
 * other is for every visit: what they are glad to do, what they can't, and what they have put down.
 */
import { patchMain, profileOf } from "../data";
import { addDays, DAY_CUTOFF_HOUR, daysBetween, isDateKey, journalDateFor } from "../time";
import type { Change, Data, DateKey, Id, Ms, PastVisit, Profile } from "../types";

export const VISIT_PARTS = ["morning", "midday", "afternoon", "evening"] as const;
export type VisitPart = (typeof VISIT_PARTS)[number];

export interface VisitPage {
  /** The day they're going, and the part of it, or "". */
  when: DateKey | "";
  part: VisitPart | "";
  /** Something they'd like to do together. */
  together: string;
  /** What they'll offer: the value of a choice, or "". */
  offer: string;
  /** Their own words for it, when they offer something else. */
  offerOwn: string;
  /** What they'll leave alone this time. */
  leave: string;

  /** For every visit. */
  glad: string;
  cant: string;
  /** What they're putting down: the value of a choice, or "". */
  putDown: string;
}

/** Where an answer is kept in `Profile.answers`, by the id of the question in the lessons. */
export const visitKey = (blockId: Id) => `visit:${blockId}`;

const LIMITS = "limits";
/** What is only about one visit. */
const ONE_VISIT = ["when", "part", "together", "offer", "offerOwn", "leave"] as const;

export function visitPage(data: Data): VisitPage {
  const { answers } = profileOf(data);
  const text = (id: string) => {
    const saved = answers[visitKey(id)];
    return typeof saved === "string" ? saved.trim() : "";
  };
  const limits = answers[visitKey(LIMITS)];
  const [glad = "", cant = ""] = Array.isArray(limits) ? limits.map((side) => side.trim()) : [];
  const when = text("when");
  const part = VISIT_PARTS.find((p) => p === text("part")) ?? "";
  return {
    when: isDateKey(when) ? when : "",
    part,
    together: text("together"),
    offer: text("offer"),
    offerOwn: text("offerOwn"),
    leave: text("leave"),
    glad,
    cant,
    putDown: text("putDown"),
  };
}

/** Whether there is anything about the next visit on it. */
export const hasPlan = (page: VisitPage): boolean => ONE_VISIT.some((key) => page[key] !== "");

/** Whether there is anything on it. "None of these" is an answer, but nothing to read in the car. */
export const hasVisitPage = (page: VisitPage): boolean =>
  hasPlan(page) || !!page.glad || !!page.cant || !["", "none"].includes(page.putDown);

/** Whether a profile, such as one in a backup file, has anything about visits in it. */
export const hasVisitWords = ({ answers, pastVisits, theirTown: town }: Profile): boolean =>
  !!pastVisits?.length ||
  !!(town?.police || town?.fire) ||
  Object.entries(answers).some(
    ([key, value]) =>
      key.startsWith(visitKey("")) && (Array.isArray(value) ? value.some(Boolean) : !!value),
  );

const kept = (page: VisitPage) => ({
  ...Object.fromEntries(ONE_VISIT.map((key) => [visitKey(key), page[key].trim()])),
  [visitKey(LIMITS)]: [page.glad.trim(), page.cant.trim()],
  [visitKey("putDown")]: page.putDown,
});

export function saveVisitPage(data: Data, page: VisitPage, now: Ms): Change[] {
  // A part of the day means nothing without the day, and their own words nothing without the choice.
  const part = page.when ? page.part : "";
  const offerOwn = page.offer === OWN_OFFER ? page.offerOwn : "";
  const answers = { ...profileOf(data).answers, ...kept({ ...page, part, offerOwn }) };
  return [patchMain(data, "profile", { answers }, now)];
}

/** The offer that is in their own words. */
export const OWN_OFFER = "own";

/* ------------------------------------------------------------ where a visit is */

/**
 * - `none`: there is no plan
 * - `open`: a plan with no day on it, or with one so long ago that it says nothing any more
 * - `coming`: it is on another day
 * - `today`: it is today, before it or in the middle of it
 * - `after`: it has been, and nothing has been said about it yet
 */
export type VisitStage = "none" | "open" | "coming" | "today" | "after";

/** Guesses, like the other hours in the app: nobody has tested them (P11). */
const STARTS: Record<VisitPart | "", number> = {
  morning: 7,
  midday: 11,
  afternoon: 13,
  evening: 17,
  // Nobody said. Any earlier, and a day that hasn't begun would open with a fight.
  "": 11,
};
/** From six on the day itself. An evening visit is asked about the day after. */
const EVENING = 18;
/** How long "How did it go?" is asked. After that the plan waits for a new day to be put on it. */
const ASK_DAYS = 7;
/** How long a page they have opened stays close by. */
const LATELY = 7;

const hourOf = (now: Ms) => {
  const hour = new Date(now).getHours();
  return hour < DAY_CUTOFF_HOUR ? hour + 24 : hour;
};

export function visitStage(data: Data, now: Ms): VisitStage {
  const page = visitPage(data);
  if (!hasPlan(page)) return "none";
  if (!page.when) return "open";
  const since = daysBetween(page.when, journalDateFor(now));
  if (since < 0) return "coming";
  if (since > ASK_DAYS) return "open";
  if (since > 0) return "after";
  return page.part !== "evening" && hourOf(now) >= EVENING ? "after" : "today";
}

/**
 * "How did it go?" With a line for next time, or without. The plan is over, and what they had
 * planned stays with the line. What is for every visit stays on the page.
 */
export function finishVisit(data: Data, note: string, now: Ms): Change[] {
  const page = visitPage(data);
  if (!hasPlan(page)) return [];
  const { answers, pastVisits = [] } = profileOf(data);
  const been = { on: page.when || journalDateFor(now), together: page.together, note: note.trim() };
  const empty = Object.fromEntries(ONE_VISIT.map((key) => [key, ""]));
  return [
    patchMain(
      data,
      "profile",
      {
        answers: { ...answers, ...kept({ ...page, ...empty }) },
        pastVisits: [...pastVisits, been],
      },
      now,
    ),
  ];
}

/** The lines they wrote for next time, the latest first, each with the day it is from. */
export const notesFromVisits = (data: Data): PastVisit[] =>
  (profileOf(data).pastVisits ?? []).filter((visit) => visit.note).reverse();

/** They opened one of these pages. It is written down once a day. */
export function lookedAt(data: Data, what: "fight" | "visit", now: Ms): Change[] {
  const today = journalDateFor(now);
  const before = profileOf(data).lookedAt;
  if (before?.[what] === today) return [];
  return [patchMain(data, "profile", { lookedAt: { ...before, [what]: today } }, now)];
}

/**
 * Whether a fight may be close: from the hour of a visit until the end of the next day, and for a
 * week after they last opened the page about it. A plan with no day on it counts as a visit on the
 * day they read it: that is what the page is for.
 */
export function fightMayBeClose(data: Data, now: Ms): boolean {
  const today = journalDateFor(now);
  const { lookedAt: looked, pastVisits = [] } = profileOf(data);
  if (looked?.fight && daysBetween(looked.fight, today) <= LATELY) return true;
  const yesterday = addDays(today, -1);
  const { when, part } = visitPage(data);
  if (when === today) return hourOf(now) >= STARTS[part];
  return [when, looked?.visit, pastVisits.at(-1)?.on].some(
    (day) => !!day && day >= yesterday && day <= today,
  );
}

/* ---------------------------------------------------------------- their people */

/** The name they gave in the last lesson: someone who can hear how this is for them. */
export function someoneForMe(data: Data): string {
  const name = data.course["supporter-4"]?.answers.myPerson;
  return typeof name === "string" ? name.trim() : "";
}

export interface TheirTown {
  police: string;
  fire: string;
}

/** The numbers they saved for the place where the other person lives. */
export const theirTown = (data: Data): TheirTown =>
  profileOf(data).theirTown ?? { police: "", fire: "" };

export const saveTheirTown = (data: Data, { police, fire }: TheirTown, now: Ms): Change[] => [
  patchMain(data, "profile", { theirTown: { police: police.trim(), fire: fire.trim() } }, now),
];

/**
 * What to dial for a number somebody typed, or null when it isn't a whole one. 911 isn't: it would
 * ring where they are, and the number is for a place where they aren't.
 */
export function dialable(typed: string): string | null {
  const digits = typed.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `${typed.trim().startsWith("+") ? "+" : ""}${digits}`;
}
