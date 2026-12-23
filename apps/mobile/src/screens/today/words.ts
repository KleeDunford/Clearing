/** What Today says and draws for each thing someone could do. */
import type { SpotName } from "@clearing/content";
import { COURSE_DAYS } from "@clearing/content/course";
import { today as words } from "@clearing/content/today";
import type { TodayAction } from "@clearing/core";

export function wordsFor(action: TodayAction) {
  const day = action.kind === "lesson" ? COURSE_DAYS[action.dayId] : undefined;
  return words.action(action, day?.title, day?.minutes);
}

export function drawingFor(action: TodayAction): SpotName {
  switch (action.kind) {
    case "welcome":
      return "path";
    case "lesson":
      return COURSE_DAYS[action.dayId]?.cards.find((card) => card.spot)?.spot ?? "notebook";
    case "lookBack":
      return "lamp";
    case "yesterday":
      return "window";
    case "waiting":
      return "bag";
    case "maybe":
      return "box";
    case "letGo":
      return "door";
    case "step":
      return ({ pause: "scales", sort: "shelf", place: "kettle", safe: "path" } as const)[
        action.habit
      ];
    case "checkIn":
      return "calendar";
    case "rest":
      return "cup";
  }
}
