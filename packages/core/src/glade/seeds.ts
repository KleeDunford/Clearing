/**
 * Seeds. Every grant has an id made from what earned it ("jg:2027-01-05"), so an edit, a retry or
 * a second device can't pay twice, and deleting a record never takes anything back (I2).
 */
import { put } from "../data";
import { journalDateFor } from "../time";
import type { Change, Data, LedgerEntry, LedgerKind, Ms } from "../types";
import { MILESTONES, SEEDS, STAMP_EVERY, type MilestoneStep } from "./tables";

export type MilestoneKind = keyof typeof MILESTONES;
const MILESTONE = {
  journal: { prefix: "jm:", ledger: "journalMilestone" },
  practice: { prefix: "pm:", ledger: "practiceMilestone" },
} as const;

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

/** Finished practice: each saved Pause and each Sort session counts one, whatever the outcome. */
export function practiceCount(data: Data): number {
  return Object.keys(data.pauses).length + Object.keys(data.sorts).length;
}

export function stepAfter(kind: MilestoneKind, count: number): MilestoneStep {
  const { steps, every } = MILESTONES[kind];
  const next = steps.find((s) => s.at > count);
  if (next) return next;
  const last = steps[steps.length - 1]!;
  const rounds = Math.floor((count - last.at) / every) + 1;
  return { at: last.at + rounds * every, seeds: last.seeds };
}

export function entry(id: string, kind: LedgerKind, amount: number, now: Ms): Change {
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

/** Every milestone reached by `count` that has not been paid. */
export function unpaidSteps(data: Data, kind: MilestoneKind, count: number): MilestoneStep[] {
  const steps: MilestoneStep[] = [];
  for (let s = stepAfter(kind, 0); s.at <= count; s = stepAfter(kind, s.at))
    if (!data.ledger[MILESTONE[kind].prefix + s.at]) steps.push(s);
  return steps;
}

export function payStep(kind: MilestoneKind, step: MilestoneStep, now: Ms): Change {
  const { prefix, ledger } = MILESTONE[kind];
  return entry(prefix + step.at, ledger, step.seeds, now);
}

/** Which milestone a ledger entry paid, or null. */
export function milestoneOf(e: LedgerEntry): { kind: MilestoneKind; at: number } | null {
  for (const kind of ["journal", "practice"] as const)
    if (e.kind === MILESTONE[kind].ledger) return { kind, at: Number(e.id.slice(3)) };
  return null;
}

/** The seeds for one more journal day, before milestones. */
export function payJournalDay(data: Data, date: string, now: Ms): Change[] {
  const changes = [entry(`jg:${date}`, "journal", SEEDS.journalDay, now)];
  if (!data.ledger.welcome) changes.push(entry("welcome", "welcome", SEEDS.welcome, now));
  // Every one not paid yet, because two devices joining up can jump past a fifth day.
  const fives = Math.floor((journalDays(data) + 1) / STAMP_EVERY);
  for (let n = 1; n <= fives; n++)
    if (!data.ledger[`js:${n}`]) changes.push(entry(`js:${n}`, "stamp", SEEDS.stamp, now));
  return changes;
}

/**
 * Takes seeds for something, or null when there are not enough. Numbered, so the same purchase made
 * on two devices before a sync is charged once.
 */
export function spend(data: Data, what: string, price: number, now: Ms): Change | null {
  if (seedBalance(data) < price) return null;
  const n = Object.values(data.ledger).filter((e) => e.kind === "spend").length + 1;
  return entry(`sp:${n}:${what}`, "spend", -price, now);
}
