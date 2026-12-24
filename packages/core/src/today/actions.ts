/** Everything Today can hold out. The words are in content/today, the drawings in the app. */
import type { LessonReason } from "../course";
import type { Tempting } from "../insights/headline";
import type { LessOffer } from "../needless";
import type { RoadmapSuggestion } from "../roadmap";
import type { SafetyNow } from "../safety";
import type { Leaving, LeavingRef } from "../sort/leaving";
import type {
  DateKey,
  DayPart,
  HabitKey,
  Id,
  LaterQuestions,
  LeavingPlan,
  LetterFrom,
  Place,
  WayOut,
} from "../types";
import type { SoFar } from "./been-here";
import type { PlaceLeft } from "./half-done";
import type { TheirAction } from "./theirs";

/**
 * Something they said they would come back to, once its day is here. Each is asked about by itself,
 * and answered where it stands. A name is null when they gave none, or when names stay off Today.
 */
export type Promised =
  /**
   * What goes out today, from the morning until it is asked about in the evening. Its answers work
   * all day: `answerLeaving`. The names in it are blank when they stay off Today.
   */
  | { kind: "goingOut"; route: null; it: Leaving }
  /** A thing they are waiting on. Without a name it goes by where they saw it. */
  | {
      kind: "waiting";
      route: null;
      id: Id;
      item: string | null;
      place?: Place;
      /** The day they saw it, for one without a name. */
      seenOn?: DateKey;
      price?: number;
      /** It is in an online store. */
      online?: boolean;
      /** The note they wrote for this day, as they wrote it. */
      note?: string;
      /** They said that they'd have to borrow to pay for it. */
      cantPay?: boolean;
      /** They said that there is no empty spot for it. */
      noSpot?: boolean;
      /** Where they saw it, it may be somebody else's by now. */
      mayBeGone?: boolean;
    }
  | { kind: "maybe"; route: string; id: Id; item: string | null }
  /** A let-go pile, a Maybe box, or a thing that makes room, that was to leave by now: `answerLeaving`. */
  | ({ kind: "letGo"; route: null; way: WayOut | null } & LeavingRef & {
        /** Only with a last day it can go back: that is said beside the question. */
        plan?: LeavingPlan;
        /** What was in the pile, in their words. */
        what: string | null;
        /** The spot it came from, or the name of the box. */
        item: string | null;
      });

/** One gentle question now and then. */
export type Offer =
  | { kind: "reminder" }
  | { kind: "suggestion"; change: RoadmapSuggestion }
  /** A habit they called settled, when their latest check says that it got harder. */
  | { kind: "again"; habit: HabitKey }
  | { kind: "less"; less: LessOffer }
  | { kind: "room"; id: Id; name: string };

/** A question about them. Never more than one at a time, and one X means none for a week. */
export type Asking =
  /** A few short questions. `setup` is the welcome they stopped half-way. */
  | { kind: "questions"; route: string; which: LaterQuestions | "setup" }
  /** It came home some days ago with no spot for it. No screen of its own: see `sayWhereItIs`. */
  | {
      kind: "endedUp";
      route: null;
      pauseId: Id;
      item: string | null;
      /** It may still be on its way: see `notHereYet`. */
      byMail?: boolean;
    }
  | { kind: "checkIn"; route: "/check-in" }
  | { kind: "offer"; route: null; offer: Offer };

export type TodayAction =
  | { kind: "welcome"; route: "/welcome"; started: boolean }
  | Promised
  | Asking
  | TheirAction
  /**
   * The day of the inspection or the hearing: what they wrote about it, in their words, and the list
   * to show. Nothing else leads that day.
   */
  | { kind: "visit"; route: "/safety/send"; from: LetterFrom; about: string }
  /** Somebody is coming back, on a day they don't know yet or haven't put in. */
  | { kind: "letterBack"; route: "/safety/letter?edit=new"; from: LetterFrom }
  /** The day in their letter is behind them. Asked until they say, or skip it: `sayHowItWent`. */
  | { kind: "letterWent"; route: null; from: LetterFrom; day: DateKey }
  /**
   * Each of those three while names are hidden: that there is something, and never what. Its page
   * says it, and asks.
   */
  | {
      kind: "quietLetter";
      route: "/safety/letter" | "/safety/letter?edit=new";
      say: "today" | "back" | "went";
      day: DateKey;
    }
  /** What tempts them most, on one day, once, with the rule that fits: `worthKnowing`. */
  | { kind: "pattern"; route: "/patterns"; show: Tempting[] }
  /**
   * Something at home that isn't right, or that is worth a look, until it is fixed: see
   * `safetyForToday`. It is answered in place, or on its own page.
   */
  | ({ kind: "safety" } & Omit<SafetyNow, "leads">)
  | { kind: "lesson"; route: string; dayId: Id; started: boolean; reason: LessonReason }
  /**
   * `started`: some of it is written and not saved yet. `soFar`: for somebody with a letter, what
   * they did for it today and what is next.
   */
  | { kind: "lookBack"; route: string; date: DateKey; started?: boolean; soFar?: SoFar }
  /** Yesterday can still be written until tonight's turnover. */
  | { kind: "yesterday"; route: string; date: DateKey; started?: boolean }
  /** A spot they are sorting this minute, or left with more to do. */
  | ({ kind: "place" } & PlaceLeft)
  /** Their words are in one place: core's `needsCopy`. `afterGap`: whatever was offered before. */
  | { kind: "backup"; route: "/settings/backup"; afterGap?: boolean }
  /**
   * Nothing leads. `until`: when the next thing comes. "nothing" when they have put the look-back
   * away. Only with no row under it is the day theirs.
   */
  | { kind: "rest"; route: null; until: "evening" | "tomorrow" | "nothing" };

/** What kind of day it is here. "again" is after some days away, when nothing is due. */
export type TodayMood = "day" | "again" | "done" | "hard";

/** "Something is tempting me", "sort a small area", "stuck on one thing" (P6). */
export const HELP_NOW = [
  { kind: "talk", route: "/help?need=talk" },
  { kind: "tempted", route: "/pause" },
  { kind: "sort", route: "/sort" },
  { kind: "stuck", route: "/reframes" },
] as const;
export type HelpNow = (typeof HELP_NOW)[number];

export interface TodayPlan {
  dayPart: DayPart;
  mood: TodayMood;
  primary: TodayAction;
  /**
   * At most three, in order of use, or four when the fourth would only say that one more is waiting.
   * On a hard day at most the look-back.
   */
  more: TodayAction[];
  /** What they said they'd come back to and there was no room for: two or more, or none. */
  waiting: Promised[];
  helpNow: readonly HelpNow[];
}
