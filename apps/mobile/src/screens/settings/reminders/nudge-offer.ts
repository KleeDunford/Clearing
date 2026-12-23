import { addDays, EVERY_DAY, patchMain, settingsOf, whenItComesIn } from "@clearing/core";
import type { Change, Data, DateKey, DayPart, Ms } from "@clearing/core";

/** Early in each part of the day, so the nudge comes before the moment it is for. Guesses. */
const TIME: Record<DayPart, string> = {
  morning: "09:00",
  midday: "11:30",
  afternoon: "14:30",
  evening: "18:30",
  night: "21:30",
};
/** After a no, as long as core's needless/ waits. */
const AFTER_NO = 84;

export interface NudgeOffer {
  weekday: number | null;
  part: DayPart | null;
  time: string;
  weekdays: number[];
}

/** A daytime nudge from what their own notes show, or null: nothing stands out, or they said no. */
export function nudgeOffer(data: Data, today: DateKey): NudgeOffer | null {
  const { nudge, nudgeAskAgain = today } = settingsOf(data);
  if (nudge.on || nudgeAskAgain > today) return null;
  const { weekday, dayPart } = whenItComesIn(data, today);
  const day = weekday.ready ? weekday.top : null;
  const part = dayPart.ready ? dayPart.top : null;
  if (day === null && part === null) return null;
  return {
    weekday: day,
    part,
    time: part ? TIME[part] : nudge.time,
    weekdays: day === null ? [...EVERY_DAY] : [day],
  };
}

export const declineNudge = (data: Data, today: DateKey, now: Ms): Change[] => [
  patchMain(data, "settings", { nudgeAskAgain: addDays(today, AFTER_NO) }, now),
];
