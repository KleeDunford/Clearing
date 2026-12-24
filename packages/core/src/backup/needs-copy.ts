/**
 * When Today says that their words are in one place, and offers a copy. Guesses, all of them (P11).
 * How often it comes up is up to today/offered.
 */
import { list, profileOf, settingsOf } from "../data";
import { daysBetween, journalDateFor } from "../time";
import type { Data, DateKey, Ms } from "../types";

/** Nobody wants to think about files in the first two weeks, and there is little to lose. */
const NOT_BEFORE_DAYS = 14;
/** A copy this old is missing two months of words. */
const OLD_DAYS = 60;
/** Safari clears a site that hasn't been opened for a week. Whoever comes back is close to that. */
const GAP_DAYS = 5;

/** What they can't write again: their days, their own words and their memories. */
const lastWritten = (data: Data): Ms =>
  Math.max(
    0,
    ...(["reflections", "ownWords", "memories"] as const).flatMap((c) =>
      list(data, c).map((record) => record.updatedAt),
    ),
  );

/**
 * Null when there is nothing to lose, or a copy that is new enough. "afterGap": they have been away
 * for some days, in a browser, and still have everything. `lastHere` is the last day before today
 * that they were here.
 */
export function needsCopy(
  data: Data,
  now: Ms,
  { browser = false, lastHere = null }: { browser?: boolean; lastHere?: DateKey | null } = {},
): "monthly" | "afterGap" | null {
  const today = journalDateFor(now);
  const written = lastWritten(data);
  const { backedUpAt } = settingsOf(data);
  const old =
    backedUpAt === undefined ||
    (written > backedUpAt && daysBetween(journalDateFor(backedUpAt), today) >= OLD_DAYS);
  if (!written || !old) return null;
  if (browser && lastHere && daysBetween(lastHere, today) >= GAP_DAYS) return "afterGap";
  const { onrampDoneAt } = profileOf(data);
  return onrampDoneAt && daysBetween(journalDateFor(onrampDoneAt), today) >= NOT_BEFORE_DAYS
    ? "monthly"
    : null;
}
