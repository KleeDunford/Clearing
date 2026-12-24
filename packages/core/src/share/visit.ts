/**
 * The page someone reads before they visit a person they care about: when they're going, what
 * they'd like to do, what they'll offer. For two people who live together it is the same page about
 * a week. The lessons ask for some of it and the page can change it, so it is kept once, with the
 * profile's other answers, under the ids the lessons use.
 *
 * There are two notes on it. One is for this visit or this week, and is put away once that has been.
 * The other is for every one: what they are glad to do, and what they can't.
 */
import { patchMain, profileOf } from "../data";
import { addDays, DAY_CUTOFF_HOUR, daysBetween, isDateKey, journalDateFor } from "../time";
import type { Change, Data, DateKey, Id, Ms, PastVisit, Profile } from "../types";
import { livesTogether } from "./together";

export const VISIT_PARTS = ["morning", "midday", "afternoon", "evening"] as const;
export type VisitPart = (typeof VISIT_PARTS)[number];

export interface VisitPage {
  /** The day they're going, and the part of it, or "". Always "" for two who live together. */
  when: DateKey | "";
  part: VisitPart | "";
  /** Something they'd like to do together. */
  together: string;
  /** What they'll offer: the value of a choice, or "". */
  offer: string;
  /** Their own words for it, when they offer something else. */
  offerOwn: string;
  /** What they won't do: the value of a choice, or "". */
  putDown: string;
  /** Their own words for it. */
  putDownOwn: string;
  /** Something for themselves. */
  forMe: string;

  /** For every visit, or every week. */
  glad: string;
  cant: string;
}

/** Where an answer is kept in `Profile.answers`, by the id of the question in the lessons. */
export const visitKey = (blockId: Id) => `visit:${blockId}`;

const LIMITS = "limits";
/** The first day of the week the page is about. Kept for visits too, where nothing reads it. */
const SINCE = visitKey("since");
/** What is only about one visit. */
const ONE_VISIT = [
  "when",
  "part",
  "together",
  "offer",
  "offerOwn",
  "putDown",
  "putDownOwn",
  "forMe",
] as const;
/** "None of these" is an answer in a lesson, but nothing to read on the page. */
const NONE = "none";

const textIn = ({ answers }: Profile, id: string) => {
  const saved = answers[visitKey(id)];
  return typeof saved === "string" ? saved.trim() : "";
};

export function visitPage(data: Data): VisitPage {
  const { answers } = profileOf(data);
  const text = (id: string) => textIn(profileOf(data), id);
  const limits = answers[visitKey(LIMITS)];
  const [glad = "", cant = ""] = Array.isArray(limits) ? limits.map((side) => side.trim()) : [];
  // Nobody visits their own home, so a day from before they said so is left out.
  const when = livesTogether(data) ? "" : text("when");
  const part = VISIT_PARTS.find((p) => p === text("part")) ?? "";
  return {
    when: isDateKey(when) ? when : "",
    part: when ? part : "",
    together: text("together"),
    offer: text("offer"),
    offerOwn: text("offerOwn"),
    putDown: text("putDown"),
    putDownOwn: text("putDownOwn"),
    forMe: text("forMe"),
    glad,
    cant,
  };
}

/** Whether there is anything about the next visit, or this week, on it. */
export const hasPlan = (page: VisitPage): boolean =>
  ONE_VISIT.some((key) => page[key] !== "" && page[key] !== NONE);

/** Whether there is anything on it. */
export const hasVisitPage = (page: VisitPage): boolean =>
  hasPlan(page) || !!page.glad || !!page.cant;

/** What a profile, such as one in a backup file, has of theirs from the helping part. */
export function visitWordsIn(profile: Profile): {
  page: boolean;
  after: boolean;
  numbers: boolean;
} {
  const { answers, pastVisits, theirTown: town } = profile;
  return {
    page: Object.entries(answers).some(
      ([key, value]) =>
        key.startsWith(visitKey("")) &&
        key !== SINCE &&
        (Array.isArray(value) ? value.some(Boolean) : !!value),
    ),
    after: !!pastVisits?.length,
    numbers: !!(town?.police || town?.fire),
  };
}
export const hasVisitWords = (profile: Profile): boolean =>
  Object.values(visitWordsIn(profile)).some(Boolean);

const kept = (page: VisitPage) => ({
  ...Object.fromEntries(ONE_VISIT.map((key) => [visitKey(key), page[key].trim()])),
  [visitKey(LIMITS)]: [page.glad.trim(), page.cant.trim()],
});

export function saveVisitPage(data: Data, page: VisitPage, now: Ms): Change[] {
  // A part of the day means nothing without the day, and their own words nothing without the choice.
  const part = page.when ? page.part : "";
  const offerOwn = page.offer === OWN ? page.offerOwn : "";
  const putDownOwn = page.putDown === OWN ? page.putDownOwn : "";
  const since = weekIsOver(data, now) ? { [SINCE]: journalDateFor(now) } : null;
  const answers = {
    ...profileOf(data).answers,
    ...kept({ ...page, part, offerOwn, putDownOwn }),
    ...since,
  };
  return [patchMain(data, "profile", { answers }, now)];
}

/** One answer from a lesson. */
export function saveVisitAnswer(
  data: Data,
  blockId: Id,
  answer: Profile["answers"][string],
  now: Ms,
): Change[] {
  const { answers } = profileOf(data);
  const since = weekIsOver(data, now) ? { [SINCE]: journalDateFor(now) } : null;
  return [
    patchMain(
      data,
      "profile",
      { answers: { ...answers, [visitKey(blockId)]: answer, ...since } },
      now,
    ),
  ];
}

/** The offer, or the thing they won't do, that is in their own words. */
export const OWN = "own";

/** The same page for the week that starts now. */
export const anotherWeek = (data: Data, now: Ms): Change[] => [
  patchMain(
    data,
    "profile",
    { answers: { ...profileOf(data).answers, [SINCE]: journalDateFor(now) } },
    now,
  ),
];

/* ------------------------------------------------------------ where a visit is */

/**
 * - `none`: there is no plan
 * - `open`: a plan with no day on it, or with one so long ago that it says nothing any more
 * - `coming`: it is on another day
 * - `today`: it is today, before it or in the middle of it. For two who live together: this week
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
/**
 * From six on the day itself. A visit in the evening is asked about the day after, and so is one
 * without a time: it may not have begun.
 */
const EVENING = 18;
/** A week starts on the day they write it, whichever that is. */
const WEEK = 7;
/** How long "How did it go?" is asked. After that the plan waits for a new day to be put on it. */
const ASK_DAYS = 7;
/** How long a page they have opened stays close by. */
const LATELY = 7;

const hourOf = (now: Ms) => {
  const hour = new Date(now).getHours();
  return hour < DAY_CUTOFF_HOUR ? hour + 24 : hour;
};

/** On which day of their week it is, from 0. */
function dayOfWeek(data: Data, now: Ms): number {
  const since = textIn(profileOf(data), "since");
  return isDateKey(since) ? daysBetween(since, journalDateFor(now)) : 0;
}
/** Nothing says when it began, or it is over: what they write now is about a new one. */
const weekIsOver = (data: Data, now: Ms) =>
  !textIn(profileOf(data), "since") || dayOfWeek(data, now) >= WEEK;

export function visitStage(data: Data, now: Ms): VisitStage {
  const page = visitPage(data);
  if (!hasPlan(page)) return "none";
  if (livesTogether(data)) {
    const day = dayOfWeek(data, now);
    return day < WEEK ? "today" : day <= WEEK + ASK_DAYS ? "after" : "open";
  }
  if (!page.when) return "open";
  const since = daysBetween(page.when, journalDateFor(now));
  if (since < 0) return "coming";
  if (since > ASK_DAYS) return "open";
  if (since > 0) return "after";
  const byEvening = page.part !== "" && page.part !== "evening";
  return byEvening && hourOf(now) >= EVENING ? "after" : "today";
}

/** The first day of the week the page is about, or "" when it isn't about one. */
export function weekFrom(data: Data): DateKey | "" {
  const since = livesTogether(data) ? textIn(profileOf(data), "since") : "";
  return isDateKey(since) ? since : "";
}

/**
 * "How did it go?" With a line for next time, or without. The plan is over, and what they had
 * planned stays with the line. What is for every visit stays on the page.
 */
export function finishVisit(data: Data, note: string, now: Ms): Change[] {
  const page = visitPage(data);
  if (!hasPlan(page)) return [];
  const { answers, pastVisits = [] } = profileOf(data);
  const on = weekFrom(data) || page.when || journalDateFor(now);
  const been = { on, together: page.together, note: note.trim() };
  const empty = Object.fromEntries(ONE_VISIT.map((key) => [key, ""]));
  return [
    patchMain(
      data,
      "profile",
      {
        answers: { ...answers, ...kept({ ...page, ...empty }), [SINCE]: "" },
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
 * day they read it: that is what the page is for. For two who live together any day may be the one,
 * so then it is close once they have opened that page.
 */
export function fightMayBeClose(data: Data, now: Ms): boolean {
  const today = journalDateFor(now);
  const { lookedAt: looked, pastVisits = [] } = profileOf(data);
  if (looked?.fight && daysBetween(looked.fight, today) <= LATELY) return true;
  if (livesTogether(data)) return false;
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
