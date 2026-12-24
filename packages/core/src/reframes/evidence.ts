/**
 * The person's own history as evidence (F11). A fact about them is worth more than any card, so
 * these go first when there are any. Codes and numbers here; the sentences are in content.
 *
 * It never bends a number, and it stays quiet rather than quote a fact that would hurt.
 */
import { list } from "../data";
import { decidedOn } from "../pause/decided";
import { daysBetween, journalDateFor } from "../time";
import type { Belief, Data, DateKey, Id } from "../types";

export type Evidence =
  /** The last session they rated was easier than they guessed. */
  | { kind: "easierThanGuessed"; id: Id; area: string; predicted: number; peak: number }
  /** The last one they rated was as hard as they guessed or harder, and came down by the end. */
  | { kind: "cameDown"; id: Id; area: string; peak: number; end: number }
  /** Most of the recent sessions they rated were easier than they guessed. */
  | { kind: "usuallyEasier"; sessions: number; easier: number }
  /** A Maybe box they needed nothing from. */
  | { kind: "boxNotNeeded"; id: Id; label: string; days: number }
  /** The pull got smaller in a Pause. */
  | { kind: "pullShrank"; id: Id; from: number; to: number }
  /** Something they left a while ago. Content asks whether it has been on their mind. */
  | { kind: "leftBehind"; id: Id; item: string; days: number };

/** Guesses, not tested. */
const RECENT_SESSIONS = 10;
const ENOUGH_SESSIONS = 3;
const LONG_ENOUGH_TO_FORGET = 14;

/** Strongest first. `moment` puts what fits there first and leaves the rest out. */
export function ownEvidence(
  data: Data,
  today: DateKey,
  moment: "pause" | "sort" | "any" = "any",
): Evidence[] {
  const pause = moment === "sort" ? [] : [...pullShrank(data), ...leftBehind(data, today)];
  const sort = moment === "pause" ? [] : [...lastSession(data), ...usuallyEasier(data)];
  return [...sort, ...pause, ...boxNotNeeded(data)];
}

/**
 * The strongest fact that says something to the reason they gave. How hard their sorting was is for
 * a thing that is part of them, or while they can't say why: it is no answer to "it would be a
 * waste". A box they needed nothing from is one. In front of a thing in a store, all of them are.
 */
export function evidenceFor(
  data: Data,
  today: DateKey,
  moment: "pause" | "sort",
  beliefs: readonly Belief[],
): Evidence | undefined {
  const feels = !beliefs.length || beliefs.includes("emotional");
  const fits = ({ kind }: Evidence) =>
    moment === "pause" || feels || (kind === "boxNotNeeded" && beliefs.includes("responsibility"));
  return ownEvidence(data, today, moment).find(fits);
}

const ratedSessions = (data: Data) =>
  list(data, "sorts")
    .reverse()
    .flatMap((s) => (s.peak === null ? [] : [{ ...s, peak: s.peak }]));

function lastSession(data: Data): Evidence[] {
  const last = ratedSessions(data)[0];
  if (!last) return [];
  const { id, area, predicted, peak, end } = last;
  if (predicted !== null && peak < predicted)
    return [{ kind: "easierThanGuessed", id, area, predicted, peak }];
  if (end !== null && end < peak) return [{ kind: "cameDown", id, area, peak, end }];
  return [];
}

function usuallyEasier(data: Data): Evidence[] {
  const recent = ratedSessions(data)
    .flatMap((s) => (s.predicted === null ? [] : [{ peak: s.peak, guess: s.predicted }]))
    .slice(0, RECENT_SESSIONS);
  const easier = recent.filter((s) => s.peak < s.guess).length;
  if (recent.length < ENOUGH_SESSIONS || easier * 2 <= recent.length) return [];
  return [{ kind: "usuallyEasier", sessions: recent.length, easier }];
}

function boxNotNeeded(data: Data): Evidence[] {
  const box = list(data, "maybeBoxes")
    .filter((b) => b.neededAnything === false && b.revisitedAt !== null)
    .sort((a, b) => (b.revisitedAt ?? 0) - (a.revisitedAt ?? 0))[0];
  if (!box?.revisitedAt) return [];
  const days = daysBetween(box.journalDate, journalDateFor(box.revisitedAt));
  return days > 0 ? [{ kind: "boxNotNeeded", id: box.id, label: box.label, days }] : [];
}

function pullShrank(data: Data): Evidence[] {
  const last = list(data, "pauses")
    .reverse()
    .find((p) => p.urgeBefore !== null && p.urgeAfter !== null);
  if (!last || last.urgeBefore === null || last.urgeAfter === null) return [];
  if (last.urgeAfter >= last.urgeBefore) return [];
  return [{ kind: "pullShrank", id: last.id, from: last.urgeBefore, to: last.urgeAfter }];
}

function leftBehind(data: Data, today: DateKey): Evidence[] {
  const left = list(data, "pauses")
    .reverse()
    .flatMap((p) => {
      if (!p.item || (p.outcome !== "left" && p.waitResult !== "left")) return [];
      // A thing they waited on was left on the day they decided, not the day they saw it.
      return [{ id: p.id, item: p.item, days: daysBetween(decidedOn(p) ?? today, today) }];
    });
  const [latest] = left
    .filter((l) => l.days >= LONG_ENOUGH_TO_FORGET)
    .sort((a, b) => a.days - b.days);
  return latest ? [{ kind: "leftBehind", ...latest }] : [];
}
