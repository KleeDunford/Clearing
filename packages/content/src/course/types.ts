/**
 * The course's card model. A day is a short deck; every card shows its blocks top to bottom and
 * one button. Answers are saved under the block's `id` in CourseProgress.answers.
 */
import type { Audience, CardNeeds, HabitKey, LessonFact, LessonMoment } from "@clearing/core";

/**
 * Drawings in apps/mobile/src/components/art, and what each one means. One drawing, one meaning,
 * and one thing has the same drawing everywhere: pick by what it stands for, not by what happens
 * to be named in the words next to it.
 */
export type SpotName =
  /* Rooms */
  /** The kitchen. */
  | "kettle"
  /** The bedroom, and sleep. */
  | "bed"
  /** The bathroom. */
  | "bath"
  /** The living room. */
  | "armchair"
  /** The hall or entry. */
  | "coat"
  /** The dining room. */
  | "plate"
  /** The office or desk. */
  | "desk"
  /** The garage or storage. Tools and hardware. */
  | "toolbox"
  /** The porch or yard. */
  | "wateringCan"
  /** Another room: a spare room, a closet. */
  | "cupboard"

  /* The home */
  /** The front door: what comes in, and how things leave. Your rules, wherever they are named. */
  | "door"
  /** A clear way through the home. */
  | "hall"
  /** Your safety list, wherever it is named, and what has to work: the smoke alarm, the stove. */
  | "alarm"
  /** A home for what stays. */
  | "shelf"
  /** One small area to sort. */
  | "drawer"
  /** Furniture. */
  | "table"
  /** The home at night: a small light down by the floor. Never the safety list. */
  | "nightLight"

  /* The three piles: always the three together */
  | "keep"
  | "letGo"
  | "maybe"

  /* Deciding */
  /** Something new: what tempts you, and a Pause. */
  | "bag"
  /** The Maybe box, and nothing else that is in a box. */
  | "box"
  /** One thing in your hands: "I'm stuck on one thing", and nothing else. */
  | "hands"
  /** Whose decision it is: yours at home, or theirs in theirs. */
  | "key"
  /** Two sides, weighed. */
  | "scales"
  /** A feeling that rises and eases. */
  | "wave"
  /** It comforts me, or feels like part of me. */
  | "quilt"
  /** It holds a memory. */
  | "photo"
  /** It still has some use in it. */
  | "thread"
  /** Something they are waiting on before they decide. */
  | "priceTag"
  /** What was let go, tied up and waiting by the door to leave. */
  | "bundle"

  /* Time */
  /** This evening. */
  | "lamp"
  /** Another day: a date to wait for, tomorrow. Your monthly check, wherever it is named. */
  | "calendar"
  /** Several days next to each other: Patterns, and nothing else. */
  | "glasses"

  /* Writing */
  /** Writing it down: the look-back. */
  | "notebook"
  /** Their notebook: everything they have written, kept in one place. */
  | "closedNotebook"
  /** Their own words: a thought that helped, something to say. Not a rule: that is the door. */
  | "page"

  /* Other people */
  /** Talking with someone, and asking for help. */
  | "chairs"
  /** A phone call. */
  | "call"
  /** A message to somebody. */
  | "letter"
  /** Low, or worn out, and not alone with it. */
  | "shoulder"
  /** Hard work that nobody else sees: they are trying, and so are you. */
  | "boots"
  /** Helping without taking over: the stick holds, and the plant does the climbing. */
  | "vine"
  /** How a visit went, afterwards. */
  | "twoCups"
  /** Somebody else cleared their home. */
  | "chairByWindow"
  /** This phone, and the reminders on it. */
  | "phone"

  /* The way it goes */
  /** What the room is for: the life they want at home. */
  | "window"
  /** The way ahead, slowly. */
  | "path"
  /** A small start, or starting again. */
  | "seedling"
  /** Keeping it going: what the small start becomes. */
  | "tree"
  /** The practice trip: going somewhere, and coming home with an empty bag. */
  | "emptyBag"
  /** A rest. Being good to yourself. */
  | "cup"
  /** The spring in the woods, which fills when they look back. */
  | "spring"
  /** Something to plant in the woods. */
  | "seeds"
  /** Seeds scattered for the small birds. */
  | "birds"
  /** A meal set out for a visitor. */
  | "meal"
  /** A path opened to another part of the woods. */
  | "gate";

/** The tools a card can open. */
export type ToolRoute =
  | "/pause"
  | "/sort"
  | "/maybe"
  | "/reframes"
  | "/reflect/today"
  | "/rooms"
  /** The page of the room they are starting with. Only `when: "room"`. */
  | "/room/mine"
  | "/room/new"
  | "/roadmap"
  | "/safety"
  | "/patterns"
  | "/check-in"
  | "/help"
  /** Help's page for someone whose home was cleared without them. */
  | "/help?need=cleared"
  | "/share"
  /** For someone who needs room themselves, or time away. */
  | "/share/room"
  /** One new memory, on the page where it is written. */
  | "/notebook/memories?entry=new"
  | "/settings/reminders";

/**
 * `when` keeps a block back until the app knows something, and `unless` leaves it out once it does:
 * a lesson never asks for what it has been told, or teaches past it.
 */
export type CardBlock = {
  when?: LessonFact;
  unless?: LessonFact | LessonFact[];
  /** Only once this was picked on the same card: the line to write on for "Something else". */
  ifPicked?: { id: string; value: string };
} & (
  | { type: "text"; text: string }
  /** A short list. `numbered` for steps that go in order. */
  | { type: "items"; items: string[]; numbered?: boolean }
  /** One sentence worth remembering, set apart. */
  | { type: "key"; text: string }
  /**
   * A small story about an invented person. Always "someone", never a testimonial. A story with
   * something sad in it has no name on it: it could be the reader's.
   */
  | { type: "example"; title: string; text: string }
  /** What they wrote or picked earlier in the same lesson, given back. Nothing when they didn't. */
  | { type: "wrote"; answer: string; before: string; after?: string }
  /**
   * What there is to say to the second of two sides: to the first two lines they tapped there, or
   * else to what they wrote themselves.
   */
  | { type: "replies"; answer: string; to: { line: string; reply: string }[]; own: string }
  /** A sentence from what they've written down in the app. The words are in learn/. */
  | { type: "told"; what: "guess" | "patterns" | "safety" }
  /**
   * Pick one or several. No answer is wrong unless `reply` says why another fits better, and
   * then it explains rather than marks. `savesTo` copies the answer where the app uses it.
   */
  | {
      type: "pick";
      id: string;
      question: string;
      /** The question when the app knows the answer already, which is then filled in. */
      again?: string;
      /**
       * The same for what can change from day to day, by what they said last time. It is asked anew,
       * so nothing is filled in. "" is for "I'm not sure" on the safety list.
       */
      last?: Record<string, string>;
      /**
       * `detail` is a second line under the label, for one of several. `alone`: picking it clears
       * the others, such as "Nothing".
       */
      options: { value: string; label: string; detail?: string; reply?: string; alone?: boolean }[];
      many?: boolean;
      reply?: string;
      /** The reply comes from Patterns: where things do tempt them. Only `when: "places"`. */
      tells?: "places";
      savesTo?:
        | "profile.values"
        | "profile.acquires"
        | "beliefs"
        /**
         * The room to start with: one of theirs, which are offered by name, or one of the kinds of
         * room in `options`, which is then added to Rooms.
         */
        | "profile.firstRoom"
        /** A part of the evening: Reminders then starts from a time that fits it. */
        | "reminder.time"
        /** The safety list. The values are the ones in core/course. */
        | "safety.paths"
        | "safety.alarms"
        /** The page someone opens before a visit (core/share). */
        | "visit";
    }
  /** A few words of their own. Always optional. */
  | {
      type: "write";
      id: string;
      label: string;
      /** In place of the label, over what they wrote before. */
      again?: string;
      help?: string;
      /** It stands after "Such as", so it starts without a capital. */
      placeholder?: string;
      /** Ready ones to tap, over the line to write on. For a room its own purposes are the ready ones. */
      ideas?: string[];
      savesTo?:
        | "profile.why"
        /** What the room they are starting with is for. Only `when: "room"`. */
        | "room.purpose"
        | "ownWords.rule"
        | "ownWords.reframe"
        | "visit";
    }
  /** 0 to 10. */
  | { type: "rate"; id: string; question: string; low: string; high: string }
  /** Two short lists side by side: reasons for each side of a choice, to tap or to write. */
  | {
      type: "twoSides";
      id: string;
      left: string;
      right: string;
      help?: string;
      /** The ready lines of each side. */
      ideas: { left: string[]; right: string[] };
      savesTo?: "visit";
    }
  /** Sorting practice with named things, not real ones (F14). Any pile is accepted. */
  | {
      type: "sortGame";
      id: string;
      prompt: string;
      piles: string[];
      things: { name: string; note: string }[];
      done: string;
    }
  /** Opens the tool this card is about: a row on the card, or the last button of a lesson. */
  | { type: "tool"; route: ToolRoute; label: string }
);

export type CardKind = "insight" | "howTo" | "practice";

export interface CourseCard {
  /** "me-4-c3". Stable: progress and answers use it. */
  id: string;
  kind: CardKind;
  title: string;
  /** The first card's drawing is the lesson's own: Today, Learn and the end of the lesson show it. */
  spot?: SpotName;
  /** It speaks to an answer on an earlier card, and isn't there for anybody else: see `cardsFor`. */
  needs?: CardNeeds;
  /**
   * Once all lessons are read, Learn may show this card again in a week it goes with. Only for a
   * card that says something by itself and asks nothing. See `pageAgain`.
   */
  goesWith?: LessonMoment;
  blocks: CardBlock[];
  /** The main button. "Continue", and "Done" on the last card. */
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
  /** For somebody who answers what is asked. The lesson says how many are left on every card. */
  minutes: number;
  required: boolean;
  /** One line at the end: what this lesson was. True even if every question was skipped. */
  closing: string;
  /** Which of the five habits this day teaches, if one. For the habit they put first it comes first. */
  habit: HabitKey | null;
  cards: CourseCard[];
}
