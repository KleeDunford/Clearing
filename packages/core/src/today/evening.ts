/** Apart from the rest of Today, because the rules for what is due use it too (sort/leaving). */
import { settingsOf } from "../data";
import { DAY_CUTOFF_HOUR } from "../time";
import type { Data, Ms } from "../types";

const EVENING = "18:00";

/** Evening starts at six, or at their reminder if that is an earlier afternoon time. */
export function isEvening(data: Data, now: Ms): boolean {
  const { reminder } = settingsOf(data);
  const starts =
    reminder.on && reminder.time >= "12:00" && reminder.time < EVENING ? reminder.time : EVENING;
  const d = new Date(now);
  const clock = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return clock >= starts || d.getHours() < DAY_CUTOFF_HOUR;
}
