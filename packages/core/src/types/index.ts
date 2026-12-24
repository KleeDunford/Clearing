/**
 * Every record Clearing stores. This file is the contract between the rules (packages/core),
 * the words (packages/content) and the screens (apps/mobile).
 *
 * All data lives on the person's device first. Each record is small, has its own id, and carries
 * `updatedAt`, so storage, backup files and optional sync all treat it the same way.
 */

export type Id = string;
/** A journal date, YYYY-MM-DD. The day turns over at 4 am local time (see time/). */
export type DateKey = string;
/** Milliseconds since the epoch. */
export type Ms = number;
/** A 0 to 10 rating: 0 is none, 10 is the most I can imagine. */
export type Rating10 = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface Stamped {
  id: Id;
  createdAt: Ms;
  updatedAt: Ms;
}

/* --------------------------------------------------------------- vocabulary */

/**
 * What makes a thing hard to pass up or to part with. Four kinds of belief that drive saving
 * (evidence.md F7), and two reasons people give that none of the four says: it costs next to
 * nothing, and they could mend it.
 */
export type Belief =
  | "emotional"
  | "memory"
  | "control"
  | "responsibility"
  | "deal"
  | "repair"
  /** They paid for it, and it could still go back. For a thing they have. */
  | "paid"
  /** It belongs to somebody else. For a thing they have. */
  | "notMine";

/** How something comes into the home. Free things count as much as bought ones (F4). */
export type Route = "bought" | "free" | "gift" | "found";

export type Place =
  | "shop"
  /** A store on the web. */
  | "online"
  /** Something secondhand or free that a person posted online: gone when somebody else is faster. */
  | "post"
  | "thrift"
  | "curbside"
  | "freeTable"
  | "person"
  | "home"
  | "other";

export type Feeling =
  | "calm"
  | "hopeful"
  | "proud"
  | "tired"
  | "lonely"
  | "anxious"
  | "sad"
  | "angry"
  | "ashamed"
  | "bored"
  | "overwhelmed"
  | "irritated";

export type DayPart = "morning" | "midday" | "afternoon" | "evening" | "night";

export type SortCategory =
  | "rubbish"
  | "packaging"
  | "junkMail"
  | "expiredFood"
  | "papers"
  | "clothes"
  | "kitchen"
  | "books"
  | "craft"
  | "electronics"
  | "tools"
  | "furniture"
  | "gifts"
  | "keepsakes"
  /** Parcels, and things that were never used: they can still go back. */
  | "newThings"
  | "mixed";

/** Where a let-go thing goes. `putOut`: posted for free, or out at the curb with a sign. */
export type WayOut = "donate" | "giveTo" | "putOut" | "recycle" | "bin" | "sell" | "return";

/** Which piles a sort had at the end. Which, not how many: nothing here counts things (P12). */
export type SortPile = "keep" | "letGo" | "maybe";

/** How a let-go pile, or a Maybe box they let go, leaves the home: see sort/leaving. */
export interface LeavingPlan {
  /** Null for one thing that makes room for another: nobody is asked which way that goes. */
  way: WayOut | null;
  when: DateKey;
  done: boolean;
  /** The day it left. A record from before this was kept goes by its last change. */
  leftOn?: DateKey;
  /** On this day they said "not today", or picked another, so nothing asks again before the next one. */
  notToday?: DateKey;
  /** For something that goes back to a store: the last day it can, if they know it. */
  backBy?: DateKey;
  /** That day had passed, they read it, and answered. It is said once. */
  lateSaid?: boolean;
  /** They deleted the look-back of the day it left, so it doesn't bring that day up again. */
  offTheDays?: boolean;
}

/** Part of a let-go pile that leaves another way than the rest of it. */
export interface OtherWay {
  /** What it is, in their words. */
  what: string;
  /** Null once they have kept it after all. */
  plan: LeavingPlan | null;
}

/* --------------------------------------------------- the person and the plan */

/** Who opened the app: the person themselves, or someone who cares about them (Q2). */
export type Audience = "me" | "supporter";

/** The five habits of the roadmap. The biggest sticking point comes first. */
export type HabitKey = "reflect" | "pause" | "sort" | "place" | "safe";

/** Singleton, id "main". */
export interface Profile extends Stamped {
  audience: Audience;
  /** What a clear room would let them do, in their words or picked from a list. */
  values: string[];
  why: string;
  /** Which routes things usually come in by. */
  acquires: Route[];
  /** Onramp answers, by question id. */
  answers: Record<string, string | number | string[]>;
  /** The roadmap: every habit, biggest sticking point first. Empty before the onramp is done. */
  roadmap: HabitKey[];
  /** When a change to the roadmap was last made or offered, so the app doesn't keep asking. */
  roadmapAskedOn?: DateKey;
  firstRoomId: Id | null;
  onrampDoneAt: Ms | null;
  /** Set when the person first sees the "this is self-help, not treatment" screen. */
  acknowledgedAt: Ms | null;
  /** Habits they have said are settled. The first one in `roadmap` not listed here is in focus. */
  settled?: HabitKey[];
  /** Thoughts they said help, outside a Pause or a Sort: "<journalDate>:<reframe id>", oldest first. */
  helped?: string[];
  /** Patterns they have been shown, by a short name of ours ("place", "feeling-lonely"): those stay. */
  patternsShown?: string[];
  /** The rule that was offered at the end of "Something is tempting me". There is never another. */
  ruleOffered?: RuleOffer;
  /** The ones Today told them about, on the last day it did. */
  patternToday?: { on: DateKey; keys: string[] };
  /** The short questions left for the second and third day: when each was answered or put away. */
  asked?: Partial<Record<LaterQuestions, DateKey>>;
  /** For someone who cares about another person: whether they live together. Asked once. */
  liveTogether?: "yes" | "no" | "skipped";
  /** The visits that have been, or the weeks for two people who live together, oldest first. */
  pastVisits?: PastVisit[];
  /** The full numbers for the police and the fire department where that person lives, as typed. */
  theirTown?: { police: string; fire: string };
  /** The day they last opened the page for after a fight, and a page for a visit with no day on it. */
  lookedAt?: Partial<Record<"fight" | "visit", DateKey>>;
}

/** A rule for buying online, and one for the night. */
export type RuleOffer = "online" | "night";

/** A visit that has been, or a line about one or about a week: what they had planned to do, and the line. */
export interface PastVisit {
  /** The day of the visit, or the first day of the week. */
  on: DateKey;
  together: string;
  note: string;
  /** The day they wrote the line on. */
  wroteOn?: DateKey;
}

/** `habits`: what gets in the way. `home`: how things come in, and the rest of the safety questions. */
export type LaterQuestions = "habits" | "home";

export type ThemeChoice = "system" | "light" | "dark";
export type TextSize = "normal" | "large" | "larger";

/** Singleton, id "main". Stays on this device: never synced. */
export interface Settings extends Stamped {
  theme: ThemeChoice;
  textSize: TextSize;
  reduceMotion: boolean;
  haptics: boolean;
  /** Evening reminder. `time` is "HH:MM", 24-hour. `weekdays` 0 = Sunday. */
  reminder: { on: boolean; time: string; weekdays: number[] };
  /** A daytime nudge at a time the person's own reflections show is tempting. Off by default. */
  nudge: { on: boolean; time: string; weekdays: number[] };
  /** Hide item names and notes on the Today screen, for shared homes. */
  discreet: boolean;
  /**
   * The evening look-back is one page: what they did. Left out until they choose: then it is short
   * for somebody who has a letter about their home (core's `isShort`).
   */
  shortLookBack?: boolean;
  /** When a backup file was last made on this device. */
  backedUpAt?: Ms;
  /** They have put away the note about this many records that couldn't be read. More brings it back. */
  unreadableSeen?: number;
  /** They said no to a daytime nudge built from their own notes: not offered again before this date. */
  nudgeAskAgain?: DateKey;
  /** The day they last answered one of the gentle questions on Today. One a day at most. */
  askedOn?: DateKey;
  /** What Today has offered, so that it can step back by itself or be put away. See today/offered. */
  onToday?: Record<string, OnToday>;
  /** The day the evening reminder was offered on Today. It is offered once. */
  reminderOffered?: DateKey;
  /** The day Today offered to hide names, to somebody who shares a home. It is offered once. */
  hidingOffered?: DateKey;
  /** For each kind of "you may need less of this" offer: not before this date. See needless/. */
  lessAskAgain?: Partial<Record<LessKind, DateKey>>;
  /** For each lesson put forward: on how many days since they last opened it, and the last one. */
  lessonsShown?: Record<Id, { days: number; last: DateKey }>;
}

/** One offer on Today. */
export interface OnToday {
  /** On how many days it was there without being taken up, and the last of them. */
  days: number;
  last: DateKey;
  /** Put away until this day. */
  back?: DateKey;
}

/** What the app can offer to thin out once a habit has settled. */
export type LessKind = "fewerReminders" | "shorterLookBack" | "nextHabit";

/* ------------------------------------------------------------------- course */

/** One per course day, id "me-1" … or "supporter-1" … */
export interface CourseProgress extends Stamped {
  cardIndex: number;
  /** Highest card reached, so a finished day can be browsed freely. */
  furthest: number;
  answers: Record<string, string | number | string[]>;
  completedAt: Ms | null;
}

/* ----------------------------------------------------- practice: Pause, Sort */

export type PauseQuestionId =
  | "alreadyHave"
  | "useSoon"
  | "whereLive"
  | "getLater"
  | "helpsGoal"
  /** Can they pay for it without borrowing? Asked where it has a price, or is in a store. */
  | "canPay"
  /** Is this to replace something you lost? For a home that was emptied. Never counted. */
  | "replacesLost";
export type PauseAnswer = "yes" | "no" | "unsure";
export type PauseVerdict = "needed" | "notNeeded" | "between";
export type PauseOutcome = "left" | "waiting" | "took";

export interface PauseRecord extends Stamped {
  journalDate: DateKey;
  item: string;
  photoId: Id | null;
  place: Place;
  route: Route;
  /** They did not say where they were: `place` is then a default, and Patterns leaves it out. */
  placeSkipped?: boolean;
  price: number | null;
  answers: Partial<Record<PauseQuestionId, PauseAnswer>>;
  /** The exact spot it would live in, if they could name one. */
  homeSpot: string;
  verdict: PauseVerdict | null;
  /** True when the person changed the suggested verdict. Always allowed. */
  verdictChanged: boolean;
  beliefs: Belief[];
  feeling: Feeling | null;
  reframesSeen: Id[];
  reframeHelped: Id | null;
  urgeBefore: Rating10 | null;
  urgeAfter: Rating10 | null;
  messageToSelf: string;
  outcome: PauseOutcome;
  /** For "waiting": when the app asks again, and what they decided then. */
  waitUntil: DateKey | null;
  /** "Later today": not before this moment on that day. */
  waitFrom?: Ms;
  waitResult: "left" | "took" | null;
  /** A practice trip: go, look, leave empty-handed (non-acquiring exposure, F10). */
  practiceTrip: boolean;
  /** What would have to leave first so that this has a spot, in their words, and the plan for it. */
  letGoWhat?: string;
  /** Null once they keep that after all. */
  letGoPlan?: LeavingPlan | null;
  /** It came home with no empty spot for it. What they said some days later, asked once. */
  endedUp?: EndedUp | "skipped";
  /** It hadn't come yet when they were asked, so that is asked again on this day. */
  askWhereOn?: DateKey;
  /** The day of `waitResult`, for a record that has changed since. Read it with `decidedOn`. */
  decidedOn?: DateKey;
}
/** Where a thing that came home without a spot is now. */
export type EndedUp =
  | "hasPlace"
  | "notYet"
  | "leftAgain"
  /** It goes back to the store: `letGoWhat` is then the thing itself, and `letGoPlan` the day. */
  | "sendingBack";

export interface SortSession extends Stamped {
  journalDate: DateKey;
  /** One bag, one shelf, one surface. In their words. */
  area: string;
  roomId: Id | null;
  category: SortCategory;
  plannedMinutes: number;
  actualSeconds: number;
  /** Discomfort: the guess before, the highest during, and at the end (F11). */
  /** Null when they started without a guess. */
  predicted: Rating10 | null;
  peak: Rating10 | null;
  end: Rating10 | null;
  /** Optional, never scored, never ranked (I4). */
  counts: { keep: number; letGo: number; maybe: number } | null;
  beliefs: Belief[];
  hardest: string;
  easier: string;
  reframeHelped: Id | null;
  letGoPlan: LeavingPlan | null;
  /** What was in the let-go pile, in a word or two of theirs. */
  letGoWhat?: string;
  /** The parts of that pile that leave another way. */
  alsoLeaves?: OtherWay[];
  /** The piles they said they had. Left out when they didn't say. */
  piles?: SortPile[];
  maybeBoxId: Id | null;
  /** Stopped before the timer. Counts exactly the same. */
  stoppedEarly: boolean;
  /**
   * One thing on its own and not a spot: the try in the welcome, or the one they were stuck on
   * (`saveOneThing`, which took no minutes).
   */
  firstTry: boolean;
  /** There is more to do in this spot, so it is offered again: see sort/places. */
  unfinished?: boolean;
  /**
   * The spot waits where they pick an area and in its room, and nothing else brings it up: it was
   * too much, or they put the offer away.
   */
  leaveAlone?: "tooMuch" | "putAway";
}

export interface MaybeBox extends Stamped {
  journalDate: DateKey;
  label: string;
  where: string;
  revisitOn: DateKey;
  sortId: Id | null;
  /** Null until the app has asked. */
  neededAnything: boolean | null;
  outcome: "letGo" | "keptSome" | "waitMore" | null;
  revisitedAt: Ms | null;
  note: string;
  /** "Not today" on this day, once it had come up: nothing asks again before the next one. */
  notToday?: DateKey;
  /** For a box they let go: it leaves the same way as a let-go pile. */
  letGoPlan?: LeavingPlan | null;
  /** At the last look they took something out and kept it, and the rest leaves or waits. */
  tookOut?: boolean;
}

/** "Take a photo and write one sentence." The photo stays on this device (X4). */
export interface Memory extends Stamped {
  journalDate: DateKey;
  item: string;
  sentence: string;
  photoId: Id | null;
}

/** A reframe in the person's own words, or a personal rule from Day 10. */
export interface OwnWords extends Stamped {
  kind: "reframe" | "rule";
  text: string;
  belief: Belief | null;
  /** They asked not to be shown this one again of an evening. It stays in the notebook. */
  notAgain?: boolean;
  /** For a rule: the pattern it was made from, such as "place-online". */
  about?: string;
}

/* --------------------------------------------------------------- reflection */

export interface CameIn {
  id: Id;
  what: string;
  /** Null while nobody has said how. */
  route: Route | null;
  pauseId: Id | null;
}
export interface WentOut {
  id: Id;
  what: string;
  /**
   * Null while nobody has said where it went. "others": somebody else took it, so it is no decision
   * of theirs, and nothing asks about it or counts it as practice.
   */
  way: WayOut | "others" | null;
  sortId: Id | null;
}

/** `id` is that of the Pause it was bought in. */
export interface Arrived {
  id: Id;
  what: string;
}

/** One per journal date; `id` is the date. A quiet day is still a full reflection. */
export interface Reflection extends Stamped {
  cameIn: CameIn[];
  wentOut: WentOut[];
  pauseIds: Id[];
  sortIds: Id[];
  /** Whatever was to leave and has been on the "went out" list once, also when it was taken off. */
  boxIds?: Id[];
  /** What they had bought in an online store, and that came on this day. It came in on this one. */
  arrived?: Arrived[];
  urgesRidden: number;
  feelings: Feeling[];
  beliefs: Belief[];
  /** One kinder thought, in their own words. Optional. */
  reframe: string;
  /** The question that thought answers, in the words they saw: without it the answer says little. */
  question?: string;
  /** They chose to be shown that thought again on other evenings. Without it, it stays in its day. */
  keepThought?: boolean;
  /** The thought from another day that was shown on this evening: see `pastThought`. */
  thoughtShown?: string;
  /** A thing was taken out of the closed day, so its page doesn't claim that nothing came or went. */
  thingsTakenOut?: boolean;
  /** Lines about sorting, and about what else there was, that were taken out of the closed day. */
  linesOut?: string[];
  /** What they wanted to remember about the day: a note, about anything at all. Optional. */
  learned: string;
  /** 1 hard … 5 good. */
  dayRating: 1 | 2 | 3 | 4 | 5 | null;
}

/* ---------------------------------------------------- rooms, safety, check-in */

export type RoomKind =
  | "kitchen"
  | "bedroom"
  | "bathroom"
  | "living"
  | "hall"
  | "dining"
  | "office"
  | "garage"
  | "outside"
  | "other";

export interface RoomStep {
  id: Id;
  text: string;
  safety: boolean;
  doneAt: Ms | null;
}

export interface Room extends Stamped {
  name: string;
  kind: RoomKind;
  /** What the room is for: "cook dinner at the stove". */
  purpose: string;
  steps: RoomStep[];
  order: number;
  archived: boolean;
}

/** 1: can't be used for its purpose … 5: works the way I want. Our own scale (Q4). */
export type RoomUse = 1 | 2 | 3 | 4 | 5;

export interface RoomRating extends Stamped {
  roomId: Id;
  journalDate: DateKey;
  use: RoomUse;
  note: string;
}

export type SafetyItem =
  | "exits"
  | "paths"
  | "stairs"
  | "stove"
  | "heaters"
  | "alarms"
  | "outlets"
  | "bathroom"
  | "bed"
  | "water"
  | "housing";
export type SafetyAnswer = "ok" | "problem" | "unsure" | "na";

/** Singleton, id "main". */
export interface Safety extends Stamped {
  answers: Partial<Record<SafetyItem, SafetyAnswer>>;
  /** When each problem was marked fixed. */
  fixedAt: Partial<Record<SafetyItem, Ms>>;
  /** The first steps they have done for a problem, in the words they saw. */
  stepsDone?: Partial<Record<SafetyItem, { text: string; doneAt: Ms }[]>>;
  /** From before each thing was put off by itself. Nothing reads it any more. */
  notToday?: DateKey;
  /** "Not today", for one thing: the day it was put off on. */
  putOff?: Partial<Record<SafetyItem, DateKey>>;
  /** From here its steps start again. What was done before stays kept. */
  again?: Partial<Record<SafetyItem, Ms>>;
  /** "Not quite", after the last step: it waits behind whatever else isn't right. */
  notQuite?: Partial<Record<SafetyItem, Ms>>;
  /** Letters about their home, and inspections, oldest first. Only the last one can be open. */
  letters?: Letter[];
}

export type LetterFrom = "landlord" | "city" | "court" | "unsure";
/** What there is to do about a letter. Which of them, and in what order, is up to who it is from. */
export type LetterStepId =
  "who" | "call" | "clerk" | "legal" | "note" | "answer" | "names" | "someone" | "list";
/** How the day went: it passed, they are coming back, or something else. */
export type LetterWent = "passed" | "back" | "else";
export interface Letter {
  from: LetterFrom;
  /** The inspection or the hearing. Null when no day is known. */
  day: DateKey | null;
  /** What it names, in their words. */
  about: string;
  savedAt: Ms;
  /** `day`: for asking somebody to be there, the day they were told. */
  done: { step: LetterStepId; doneAt: Ms; day?: DateKey }[];
  /** The days there have been. `how` is null when they didn't want to say. */
  went?: { day: DateKey; how: LetterWent | null; at: Ms }[];
  /** When it was behind them. */
  settledAt?: Ms;
}

/** Monthly self-check: five questions of our own, 0 to 4 each. A trend, never a label (S10). */
export type CheckInQuestionId = "space" | "lettingGo" | "bringingIn" | "distress" | "life";
export interface CheckIn extends Stamped {
  journalDate: DateKey;
  answers: Record<CheckInQuestionId, 0 | 1 | 2 | 3 | 4>;
  note: string;
}

/* -------------------------------------------------------- the glade (rewards) */

export type LedgerKind =
  | "welcome"
  | "journal"
  | "practice"
  | "journalMilestone"
  | "spend"
  /** Paid by earlier versions. */
  | "stamp"
  | "practiceMilestone";

/**
 * Seeds. The balance is always the sum of the ledger. Ids are derived from what was earned
 * ("jg:2027-01-05"), so an edit, a retry or a second device can never pay twice (I2). An amount of
 * 0 is something that counted while the seed tin was full.
 */
export interface LedgerEntry extends Stamped {
  kind: LedgerKind;
  amount: number;
  journalDate: DateKey;
}

export type VisitorId = string;
export type ThingId = string;
export type AreaId = string;

/** One visit to the glade; id "<journalDate>:<visitorId>". */
export interface Visit extends Stamped {
  journalDate: DateKey;
  visitorId: VisitorId;
  /** Which part of the visitor's story this visit told, from 0. */
  chapter: number;
  /**
   * Set when the visitor came for company and told no chapter: a running count that picks one of
   * their small lines. `chapter` is then the part they will tell next.
   */
  line?: number;
  /** A thing the visitor offers, or asks for. Null on most visits. */
  offer: { kind: "gives" | "asks"; thingId: ThingId } | null;
  /** "declined" is celebrated exactly like the others: it is practice (I5). */
  offerResult: "accepted" | "declined" | "passedOn" | null;
  seenAt: Ms | null;
}

/** Singleton, id "main". */
export interface Glade extends Stamped {
  /** Fixed number of spots. An open spot is what brings visitors (I5). */
  spots: (ThingId | null)[];
  /** The spring stays full through this journal date. */
  springUntil: DateKey | null;
  /** Parts of the clearing that are open. Never closes again (I3, I6). */
  areas: AreaId[];
  /** Room improvements that have already opened a part: "<roomId>:<journalDate>". */
  roomsRewarded?: string[];
  /** Seasonal flowers: temporary by design, and always described that way. */
  flowers: { kind: string; plantedOn: DateKey; until: DateKey }[];
  /** A meal set out for one visitor, who will come next. */
  meal: { visitorId: VisitorId; setOn: DateKey } | null;
  /** Seeds are scattered for the small birds, who come by through this journal date. */
  birdsUntil?: DateKey | null;
  /** Makes the nightly draw differ between people and stay the same across retries. */
  salt: string;
}

export interface ThankYou extends Stamped {
  journalDate: DateKey;
  visitorId: VisitorId;
  thingId: ThingId;
  text: string;
}

/* --------------------------------------------------------- the whole database */

/**
 * What can be left half-way and picked up again: the flows, and any other page that is typed on
 * (the app's useDraft). Those have a name of their own, such as "words:notebook:reframe:new".
 */
export type DraftName = "pause" | "sort" | "checkIn" | "lookBack" | "maybe" | `words:${string}`;

/**
 * Something left half-way; id is its DraftName. It is on this device and in a copy they save, never
 * online. `shape` is the app version's idea of what `value` holds: a draft from an older shape is let go.
 */
export interface Draft extends Stamped {
  shape: number;
  value: unknown;
}

export interface Collections {
  profile: Profile;
  settings: Settings;
  course: CourseProgress;
  pauses: PauseRecord;
  sorts: SortSession;
  maybeBoxes: MaybeBox;
  memories: Memory;
  ownWords: OwnWords;
  reflections: Reflection;
  rooms: Room;
  roomRatings: RoomRating;
  safety: Safety;
  checkIns: CheckIn;
  ledger: LedgerEntry;
  visits: Visit;
  glade: Glade;
  thankYous: ThankYou;
  drafts: Draft;
}
export type CollectionName = keyof Collections;

/** Everything the app knows, in memory. Read it with the selectors in data/. */
export type Data = { [C in CollectionName]: Record<Id, Collections[C]> };

/**
 * One write. Rules in core never touch storage: they take `Data` and return a list of changes,
 * and the app's store applies them in one step. `value: null` deletes.
 */
export type Change = {
  [C in CollectionName]: { collection: C; id: Id; value: Collections[C] | null };
}[CollectionName];
