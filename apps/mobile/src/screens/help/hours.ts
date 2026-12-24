import { helpScreen } from "@clearing/content/help";
import type { HelpResource } from "@clearing/content/help";
import { isPastMidnight } from "@clearing/core";
import type { Ms } from "@clearing/core";

const weekday = (at: Date) => at.toLocaleDateString("en-US", { weekday: "long" });
const dayOf = (at: Date) => new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();

/**
 * "Monday at 10 am, your time". By the clock of whoever reads it. After midnight the app still says
 * the evening before, so then the day has its name: "today" could be either.
 */
export function whenItOpens(opens: Ms, now: Ms, hours: HelpResource["hours"]): string {
  const at = new Date(opens);
  // Rounded, so that a day of 23 hours is still one.
  const days = Math.round((dayOf(at) - dayOf(new Date(now))) / 86_400_000);
  const day = isPastMidnight(now)
    ? weekday(at)
    : days === 0
      ? helpScreen.today
      : days === 1
        ? helpScreen.tomorrow
        : weekday(at);
  const minutes = at.getMinutes() ? `:${String(at.getMinutes()).padStart(2, "0")}` : "";
  const hour = `${at.getHours() % 12 || 12}${minutes} ${at.getHours() < 12 ? "am" : "pm"}`;
  return helpScreen.opens(day, hour, at.getHours() !== hours?.from);
}
