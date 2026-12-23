/**
 * Seeds. Every grant has an id made from what earned it ("jg:2027-01-05"), so an edit, a retry or
 * a second device can't pay twice, and deleting a record never takes anything back (I2).
 */
import { list, put } from "../data";
import { addDays, journalDateFor } from "../time";
import type { Change, Data, DateKey, LedgerEntry, LedgerKind, Ms } from "../types";
import { GIFTS, SEEDS, TIN } from "./tables";

/** Seeds to spend. Never below zero, even if two devices spent the same seeds before a sync. */
export function seedBalance(data: Data): number {
  return Math.max(
    0,
    Object.values(data.ledger).reduce((sum, e) => sum + e.amount, 0),
  );
}

/** Journal dates looked back on. Counted from the ledger, so it never goes down. */
export function journalDays(data: Data): number {
  return Object.values(data.ledger).filter((e) => e.kind === "journal").length;
}

function entry(id: string, kind: LedgerKind, amount: number, now: Ms): Change {
  const value: LedgerEntry = {
    id,
    kind,
    amount,
    journalDate: journalDateFor(now),
    createdAt: now,
    updatedAt: now,
  };
  return put("ledger", value);
}

/** What was earned, and whether some of it had no room in the tin. */
export interface Earned {
  changes: Change[];
  over: boolean;
}
type Grant = [id: string, kind: LedgerKind, seeds: number];

/** Puts seeds in the tin, as many as fit. The rest are left for the ground (see `sow`). */
function earn(data: Data, grants: Grant[], now: Ms): Earned {
  let room = Math.max(0, TIN - seedBalance(data));
  let over = false;
  const changes = grants.map(([id, kind, seeds]) => {
    const amount = Math.min(seeds, room);
    room -= amount;
    over ||= amount < seeds;
    return entry(id, kind, amount, now);
  });
  return { changes, over };
}

/** For one more journal day. The very first brings two extra: enough to do something with. */
export function earnJournalDay(data: Data, date: DateKey, now: Ms): Earned {
  const grants: Grant[] = [[`jg:${date}`, "journal", SEEDS.journalDay]];
  if (!data.ledger.welcome) grants.push(["welcome", "welcome", SEEDS.welcome]);
  return earn(data, grants, now);
}

/** For today's and yesterday's practice. The first Pause or Sort of a day brings that day's seed. */
export function earnPracticeDays(data: Data, now: Ms): Earned {
  const today = journalDateFor(now);
  const practiced = new Set(
    [...list(data, "pauses"), ...list(data, "sorts")].map((p) => p.journalDate),
  );
  const grants = [addDays(today, -1), today]
    .filter((date) => practiced.has(date) && !data.ledger[`pd:${date}`])
    .map((date): Grant => [`pd:${date}`, "practice", SEEDS.practiceDay]);
  return earn(data, grants, now);
}

const isGiftDay = (n: number) => {
  const last = GIFTS.at[GIFTS.at.length - 1]!;
  return n > last ? (n - last) % GIFTS.every === 0 : (GIFTS.at as readonly number[]).includes(n);
};
/** The evenings, counted in all, that bring a gift, up to `count` and not given yet. */
export function giftsDue(data: Data, count: number): number[] {
  return Array.from({ length: count }, (_, i) => i + 1).filter(
    (n) => isGiftDay(n) && !data.ledger[`jm:${n}`],
  );
}
/** Remembers that it was given. The gift itself is in the glade. */
export const giftGiven = (at: number, now: Ms) => entry(`jm:${at}`, "journalMilestone", 0, now);
/** Which evening's gift a ledger entry is, or null. */
export const giftOf = (e: LedgerEntry) =>
  e.kind === "journalMilestone" ? Number(e.id.slice(3)) : null;

/**
 * Takes seeds for something, or null when there are not enough. Numbered, so the same purchase made
 * on two devices before a sync is charged once.
 */
export function spend(data: Data, what: string, price: number, now: Ms): Change | null {
  if (seedBalance(data) < price) return null;
  const n = Object.values(data.ledger).filter((e) => e.kind === "spend").length + 1;
  return entry(`sp:${n}:${what}`, "spend", -price, now);
}
