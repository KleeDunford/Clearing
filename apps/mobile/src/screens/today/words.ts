/** What Today says and draws for each thing someone could do. */
import type { SpotName } from "@clearing/content";
import { COURSE_DAYS } from "@clearing/content/course";
import { onramp } from "@clearing/content/onramp";
import { lessWords, patternWords } from "@clearing/content/patterns";
import { waitingWords } from "@clearing/content/pause";
import { roomWords } from "@clearing/content/rooms";
import { inShort, today as words } from "@clearing/content/today";
import { journalDateFor } from "@clearing/core";
import type { Data, HelpNow, Offer, TodayAction } from "@clearing/core";
import { now } from "@/services/clock";
import { stepNow } from "../safety/step-now";

/**
 * The step Today shows for something on the safety list, and what comes after it. Null once they are
 * all done, and for something they weren't sure of: that has its question.
 */
export function stepFor(data: Data, { item, state }: Extract<TodayAction, { kind: "safety" }>) {
  const step = state === "problem" ? stepNow(data, item) : null;
  return step && { ...step, text: [step.what, step.how].filter(Boolean).join(" ") };
}

export function wordsFor(action: TodayAction, data: Data) {
  switch (action.kind) {
    case "lesson": {
      const day = COURSE_DAYS[action.dayId];
      return words.action(action, {
        lesson: day?.title,
        minutes: day?.minutes,
        about: day?.summary,
      });
    }
    case "safety":
      return words.action(action, { step: stepFor(data, action) });
    case "visit":
    case "goingOut":
    case "letGo":
      return words.action(action, { on: journalDateFor(now()) });
    case "offer":
      return { ...offerWords(action.offer), button: "" };
    default:
      return words.action(action);
  }
}

export interface RowWords {
  title: string;
  detail?: string;
  /** Once the row is open: what stands under its title then, and all there is to read. */
  whole?: { detail?: string; text: string };
}
/** The same on a row, which has no label over it. */
export function rowWordsFor(action: TodayAction, data: Data): RowWords {
  const { label, title, detail } = wordsFor(action, data);
  switch (action.kind) {
    // How long it takes is enough here. Why this one is on the card.
    case "lesson":
      return { title, detail: label };
    // What it is first, and then the question about it. What they said comes with the answers.
    case "waiting": {
      const whole = detail ? { text: detail } : undefined;
      return action.item
        ? { title: `“${action.item}”`, detail: waitingWords.ask, whole }
        : { title, detail };
    }
    case "maybe":
      return label ? { title: label, detail: title } : { title, detail };
    case "lookBack":
      return { title, detail: action.started ? detail : undefined };
    case "pattern": {
      const rule = patternWords.worth.rule(action.show);
      // Where it is from, and then what they show: a whole sentence is too long for a name.
      return {
        title: detail,
        detail: title,
        whole: rule ? { text: words.pattern.fits(rule) } : undefined,
      };
    }
    case "safety": {
      const step = stepFor(data, action);
      // They weren't sure of it: its page asks.
      if (!step) return { title, detail: action.state === "unsure" ? undefined : detail };
      const at = words.safety.at(step.at, step.of);
      const whole = { detail: at, text: step.text };
      return { title, detail: `${at}. ${inShort(step.text)}`, whole };
    }
    default:
      return { title, detail };
  }
}

interface OfferWords {
  label?: string;
  title: string;
  detail: string;
  yes: string;
  no: string;
  /** Said after a yes. One that opens a page has nothing to say here. */
  done?: string;
}

/** The one gentle question now and then: what it asks, and its two answers. */
export function offerWords(offer: Offer): OfferWords {
  const habit = (key: keyof typeof onramp.roadmap.habits) => onramp.roadmap.habits[key].title;
  switch (offer.kind) {
    case "reminder": {
      const { body, ...rest } = words.reminder;
      return { ...rest, detail: body };
    }
    case "suggestion":
      return words.suggestion(offer.change.reason, habit(offer.change.habit));
    case "again":
      return words.suggestion("again", habit(offer.habit));
    case "less": {
      const { body, ...rest } = lessWords.offer(offer.less);
      return { ...rest, label: lessWords.label, detail: body };
    }
    // One tap on how it is working is the answer: see <Levels>.
    case "room":
      return {
        title: roomWords.rate.ask(offer.name),
        detail: words.room.body,
        yes: "",
        no: words.room.no,
      };
  }
}

/** Null for something unsafe: each of those has a drawing of its own, in the safety screens. */
export function drawingFor(action: TodayAction): SpotName | null {
  switch (action.kind) {
    case "safety":
      return null;
    case "lesson":
      return COURSE_DAYS[action.dayId]?.cards.find((card) => card.spot)?.spot ?? "seedling";
    case "offer":
      return OFFERS[action.offer.kind];
    default:
      return SPOTS[action.kind];
  }
}
const SPOTS: Record<Exclude<TodayAction["kind"], "safety" | "lesson" | "offer">, SpotName> = {
  welcome: "path",
  lookBack: "notebook",
  yesterday: "calendar",
  waiting: "priceTag",
  maybe: "box",
  goingOut: "bundle",
  letGo: "bundle",
  visit: "letter",
  letterBack: "letter",
  letterWent: "letter",
  // A drawing says no more than the words do.
  quietLetter: "calendar",
  place: "drawer",
  endedUp: "shelf",
  roomStep: "shelf",
  questions: "path",
  pattern: "glasses",
  backup: "closedNotebook",
  checkIn: "calendar",
  rest: "cup",
};
const OFFERS: Record<Offer["kind"], SpotName> = {
  reminder: "phone",
  suggestion: "path",
  again: "path",
  less: "tree",
  room: "window",
};

export const HELP_SPOTS: Record<HelpNow["kind"], SpotName> = {
  talk: "call",
  tempted: "bag",
  sort: "drawer",
  stuck: "hands",
};
