/** What Today says and draws for each thing someone could do. */
import type { SpotName } from "@clearing/content";
import { COURSE_DAYS } from "@clearing/content/course";
import { onramp } from "@clearing/content/onramp";
import { lessWords, patternWords } from "@clearing/content/patterns";
import { roomWords } from "@clearing/content/rooms";
import { safetyWords } from "@clearing/content/safety";
import { inShort, today as words } from "@clearing/content/today";
import { safetyStepNow, safetyStepsLeft } from "@clearing/core";
import type { Data, HelpNow, Offer, SafetyItem, TodayAction } from "@clearing/core";

/** The step Today shows for something unsafe, and the one after it. Null once they are all done. */
export function stepFor(data: Data, item: SafetyItem) {
  const { fixes } = safetyWords.items[item];
  const step = safetyStepNow(data, item, fixes);
  return step && { ...step, next: safetyStepsLeft(data, item, fixes)[1] ?? null };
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
      return words.action(action, { step: stepFor(data, action.item) });
    case "pattern": {
      const { show } = action;
      const room = show.code === "roomBetter" ? data.rooms[show.roomId]?.name : undefined;
      return words.action(action, { shows: patternWords.headline(show, room) });
    }
    case "offer":
      return { ...offerWords(action.offer), button: "" };
    default:
      return words.action(action);
  }
}

export interface RowWords {
  title: string;
  detail?: string;
  /** Where the detail says how a step begins: once the row is open, its number and all of it. */
  whole?: { detail: string; text: string };
}
/** The same on a row, which has no label over it. */
export function rowWordsFor(action: TodayAction, data: Data): RowWords {
  const { label, title, detail } = wordsFor(action, data);
  switch (action.kind) {
    // How long it takes is enough here. Why this one is on the card.
    case "lesson":
      return { title, detail: label };
    // Which box first, and then the question about it.
    case "maybe":
      return label ? { title: label, detail: title } : { title, detail };
    case "lookBack":
      return { title, detail: action.started ? detail : undefined };
    case "safety": {
      const step = stepFor(data, action.item);
      if (!step) return { title, detail };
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
    case "room":
      return {
        title: roomWords.rate.ask(offer.name),
        detail: words.room.body,
        yes: roomWords.room.rate,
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
      return COURSE_DAYS[action.dayId]?.cards.find((card) => card.spot)?.spot ?? "notebook";
    case "offer":
      return OFFERS[action.offer.kind];
    default:
      return SPOTS[action.kind];
  }
}
const SPOTS: Record<Exclude<TodayAction["kind"], "safety" | "lesson" | "offer">, SpotName> = {
  welcome: "path",
  lookBack: "lamp",
  yesterday: "calendar",
  waiting: "priceTag",
  maybe: "box",
  letGo: "bundle",
  place: "drawer",
  endedUp: "shelf",
  roomStep: "shelf",
  questions: "path",
  pattern: "closedNotebook",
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
  talk: "chairs",
  tempted: "bag",
  sort: "drawer",
  stuck: "hands",
};
