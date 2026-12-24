/**
 * When a helpline with hours opens. The ones in Help give theirs in Eastern time, so this works out
 * the clock there and gives back a moment, which the app can say in the reader's own time.
 *
 * The rule for summer time is written out, because not every phone knows the time in other places.
 */
import { DAY_CUTOFF_HOUR, DAY_MS, HOUR_MS } from "../time";
import type { Data, Ms } from "../types";

/** On the clock in New York: `from` 10 `to` 22 is 10 am to 10 pm. `days`: 0 is Sunday. */
export interface EasternHours {
  days: readonly number[];
  from: number;
  to: number;
}

/** The hours New York is behind UTC. Summer time runs from the second Sunday in March, 2 am, to
 *  the first Sunday in November, 2 am. */
function behind(now: Ms): number {
  const year = new Date(now).getUTCFullYear();
  const sunday = (month: number, nth: number) => {
    const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
    return 1 + ((7 - first) % 7) + 7 * (nth - 1);
  };
  const starts = Date.UTC(year, 2, sunday(2, 2), 2 + 5);
  const ends = Date.UTC(year, 10, sunday(10, 1), 2 + 4);
  return now >= starts && now < ends ? 4 : 5;
}

/** When it opens next, or null when somebody is there now. */
export function opensNext({ days, from, to }: EasternHours, now: Ms): Ms | null {
  // A date whose UTC fields read as the clock in New York.
  const there = new Date(now - behind(now) * HOUR_MS);
  const midnight = Date.UTC(there.getUTCFullYear(), there.getUTCMonth(), there.getUTCDate());
  for (let day = 0; day <= 7; day++) {
    const start = midnight + day * DAY_MS;
    if (!days.includes(new Date(start).getUTCDay())) continue;
    const at = (hour: number) => {
      const guess = start + (hour + 5) * HOUR_MS;
      return guess - (5 - behind(guess)) * HOUR_MS;
    };
    if (now < at(from)) return at(from);
    if (now < at(to)) return null;
  }
  return null;
}

/**
 * Whether it opens later today. After midnight, before they have slept, "today" is two days at once,
 * so then it is a weekday like any other.
 */
export const opensToday = (opens: Ms, now: Ms): boolean =>
  new Date(opens).toDateString() === new Date(now).toDateString() &&
  new Date(now).getHours() >= DAY_CUTOFF_HOUR;

/** Who came to mind in the lesson about support, in their words: somebody who could give a hand. */
export function someoneToHelp(data: Data): string {
  const who = data.course["me-9"]?.answers.who;
  return typeof who === "string" ? who.trim() : "";
}

/**
 * When to call somebody they know. Late at night that is tomorrow, also after midnight, before they
 * have slept.
 */
export function goodTimeToCall(now: Ms): "today" | "tonight" | "tomorrow" {
  const hour = new Date(now).getHours();
  if (hour >= 21 || hour < 4) return "tomorrow";
  return hour >= 17 ? "tonight" : "today";
}
