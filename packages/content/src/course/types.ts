/**
 * The course's card model. A day is a short deck; every card shows its blocks top to bottom and
 * one button. Answers are saved under the block's `id` in CourseProgress.answers.
 */
import type { Audience, HabitKey } from "@clearing/core";

/** Line drawings in apps/mobile/src/components/art. */
export type SpotName =
  | "notebook"
  | "door"
  | "path"
  | "shelf"
  | "kettle"
  | "bed"
  | "bag"
  | "box"
  | "cup"
  | "window"
  | "lamp"
  | "hands"
  | "wave"
  | "spring"
  | "scales"
  | "calendar"
  | "phone"
  | "seedling";

/** The tools a card can open. */
export type ToolRoute =
  | "/pause"
  | "/sort"
  | "/maybe"
  | "/reframes"
  | "/reflect/today"
  | "/rooms"
  | "/room/new"
  | "/safety"
  | "/patterns"
  | "/check-in"
  | "/help"
  | "/share"
  | "/notebook"
  | "/settings/reminders";

export type CardBlock =
  | { type: "text"; text: string }
  /** A short list. `numbered` for steps that go in order. */
  | { type: "items"; items: string[]; numbered?: boolean }
  /** One sentence worth remembering, set apart. */
  | { type: "key"; text: string }
  /** A small story about an invented person. Always "someone like", never a testimonial. */
  | { type: "example"; title: string; text: string }
  /**
   * Pick one or several. No answer is wrong unless `reply` says why another fits better, and
   * then it explains rather than marks. `savesTo` copies the answer where the app uses it.
   */
  | {
      type: "pick";
      id: string;
      question: string;
      /** `alone`: picking it clears the others, such as "Nothing". */
      options: { value: string; label: string; reply?: string; alone?: boolean }[];
      many?: boolean;
      reply?: string;
      savesTo?:
        | "profile.values"
        | "profile.acquires"
        | "beliefs"
        /** A kind of room: theirs of that kind becomes the one they start with. */
        | "profile.firstRoom"
        /** A part of the evening: Reminders then starts from a time that fits it. */
        | "reminder.time";
      /** Comes filled in with the room they chose in the welcome. The values are kinds of room. */
      startsWith?: "firstRoom";
    }
  /** A few words of their own. Always optional. */
  | {
      type: "write";
      id: string;
      label: string;
      help?: string;
      placeholder?: string;
      savesTo?: "profile.why" | "ownWords.rule" | "ownWords.reframe";
    }
  /** 0 to 10. */
  | { type: "rate"; id: string; question: string; low: string; high: string }
  /** Two short lists side by side: reasons for each side of a choice. */
  | { type: "twoSides"; id: string; left: string; right: string; help?: string }
  /** Sorting practice with named things, not real ones (F14). Any pile is accepted. */
  | {
      type: "sortGame";
      id: string;
      prompt: string;
      piles: string[];
      things: { name: string; note: string }[];
      done: string;
    }
  /** A second button that opens the tool this card is about. */
  | { type: "tool"; route: ToolRoute; label: string };

export type CardKind = "insight" | "howTo" | "practice";

export interface CourseCard {
  /** "me-4-c3". Stable: progress and answers use it. */
  id: string;
  kind: CardKind;
  title: string;
  spot?: SpotName;
  blocks: CardBlock[];
  /** The main button. "Continue" unless the card asks for something. */
  button: string;
  /** Evidence codes this card rests on, for review. Never shown. */
  evidence?: string[];
}

export interface CourseDay {
  /** "me-1", "supporter-1". */
  id: string;
  audience: Audience;
  /** Position in the standard order. */
  number: number;
  title: string;
  /** One line on the Learn tab: what they will be able to do. */
  summary: string;
  minutes: number;
  required: boolean;
  /** One line at the end: what this lesson was. True even if every question was skipped. */
  closing: string;
  /** The roadmap habit this day teaches, if one. Brings the day forward for people who need it most. */
  habit: HabitKey | null;
  cards: CourseCard[];
}
