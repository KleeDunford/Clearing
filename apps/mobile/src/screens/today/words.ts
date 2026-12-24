/** What Today says and draws for each thing someone could do. */
import type { SpotName } from "@clearing/content";
import { COURSE_DAYS } from "@clearing/content/course";
import { patternWords } from "@clearing/content/patterns";
import { safetyWords } from "@clearing/content/safety";
import { today as words } from "@clearing/content/today";
import { safetyStepsLeft } from "@clearing/core";
import type { Data, SafetyItem, TodayAction } from "@clearing/core";
import type { IconName } from "@/components";

/** The step Today shows for something unsafe: the first of its fixes that they haven't done. */
export const stepFor = (data: Data, item: SafetyItem): string | null =>
  safetyStepsLeft(data, item, safetyWords.items[item].fixes)[0] ?? null;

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
    default:
      return words.action(action);
  }
}

export function drawingFor(action: TodayAction): SpotName {
  switch (action.kind) {
    case "welcome":
      return "path";
    case "safety":
      return action.item === "alarms" ? "alarm" : action.item === "stove" ? "kettle" : "hall";
    case "lesson":
      return COURSE_DAYS[action.dayId]?.cards.find((card) => card.spot)?.spot ?? "notebook";
    case "lookBack":
      return "lamp";
    case "yesterday":
      return "calendar";
    case "waiting":
      return "bag";
    case "maybe":
      return "box";
    case "letGo":
      return "door";
    case "place":
      return "drawer";
    case "endedUp":
    case "roomStep":
      return "shelf";
    case "questions":
      return "path";
    case "pattern":
      return "notebook";
    case "checkIn":
      return "calendar";
    case "rest":
      return "cup";
  }
}

export const ICONS: Record<TodayAction["kind"], IconName> = {
  welcome: "map",
  safety: "shield",
  lesson: "book-open",
  lookBack: "moon",
  yesterday: "edit-3",
  waiting: "clock",
  maybe: "package",
  letGo: "log-out",
  place: "archive",
  endedUp: "map-pin",
  roomStep: "home",
  questions: "list",
  pattern: "bar-chart-2",
  checkIn: "calendar",
  rest: "coffee",
};
