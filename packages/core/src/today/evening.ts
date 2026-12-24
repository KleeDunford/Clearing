/** Apart from the rest of Today, because the rules for what is due use it too. */
import { settingsOf } from "../data";
import { DAY_CUTOFF_HOUR } from "../time";
import type { Data, Ms } from "../types";

const EVENING = "18:00";
/** From here the look-back is what Today is about. An hour early, for whoever eats early. A guess (P11). */
const LATE_AFTERNOON = "17:00";

/** `time`, or their reminder if that is an earlier afternoon time. "HH:MM". */
function orTheirs(data: Data, time: string): string {
  const { reminder } = settingsOf(data);
  return reminder.on && reminder.time >= "12:00" && reminder.time < time ? reminder.time : time;
}
function hasCome(time: string, now: Ms): boolean {
  const d = new Date(now);
  const clock = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return clock >= time || d.getHours() < DAY_CUTOFF_HOUR;
}

/** Six, or their reminder if that is an earlier afternoon time. "HH:MM". */
export const eveningStarts = (data: Data): string => orTheirs(data, EVENING);
export const isEvening = (data: Data, now: Ms): boolean => hasCome(eveningStarts(data), now);
export const isLateAfternoon = (data: Data, now: Ms): boolean =>
  hasCome(orTheirs(data, LATE_AFTERNOON), now);

/**
 * Past twelve, and still the day before: it ends at 4 am, when most people have slept. By the clock
 * on their wall, so that it also holds in the two nights a year when that clock changes.
 */
export const isPastMidnight = (now: Ms): boolean => new Date(now).getHours() < DAY_CUTOFF_HOUR;
