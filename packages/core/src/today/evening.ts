/** Apart from the rest of Today, because a thing that waits for the evening needs it as well. */
import { settingsOf } from "../data";
import { DAY_CUTOFF_HOUR } from "../time";
import type { Data, Ms } from "../types";

const EVENING = "18:00";

/** Six, or their reminder if that is an earlier afternoon time. "HH:MM". */
export function eveningStarts(data: Data): string {
  const { reminder } = settingsOf(data);
  return reminder.on && reminder.time >= "12:00" && reminder.time < EVENING
    ? reminder.time
    : EVENING;
}

export function isEvening(data: Data, now: Ms): boolean {
  const d = new Date(now);
  const clock = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return clock >= eveningStarts(data) || d.getHours() < DAY_CUTOFF_HOUR;
}
