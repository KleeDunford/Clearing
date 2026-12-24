/**
 * "I'm stuck on one thing", and then what happens to it. It is kept the way a sort of one thing is,
 * so that what leaves is asked about on its day and is on that day's page. Keeping it, letting it go
 * and a Maybe box are written by the same code and earn the same (I1).
 */
import { applyChanges, put } from "../data";
import { rewardPractice } from "../glade";
import { journalDateFor } from "../time";
import type { Belief, Change, Data, Id, LeavingPlan, Ms, SortPile, SortSession } from "../types";

export interface OneThing {
  /** From `makeId`. Saving the same one again corrects it. */
  id: Id;
  /** What it is, in their words. */
  what: string;
  /** Keeping it, letting it go and a Maybe box are the same kind of answer. "Not now" saves nothing. */
  goes: SortPile;
  /** For one that leaves: the day, and how. */
  plan?: Pick<LeavingPlan, "way" | "when"> | null;
  /** What made it hard, if they said. */
  belief: Belief | null;
  /** The thought that helped. */
  helped?: Id | null;
}

export function saveOneThing(data: Data, thing: OneThing, now: Ms): Change[] {
  const { id, goes, belief, helped = null } = thing;
  const before = data.sorts[id];
  const plan = goes === "letGo" ? thing.plan : null;
  const what = thing.what.trim();
  const session: SortSession = {
    id,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
    journalDate: before?.journalDate ?? journalDateFor(now),
    area: what,
    roomId: null,
    category: "mixed",
    plannedMinutes: 0,
    actualSeconds: 0,
    predicted: null,
    peak: null,
    end: null,
    counts: null,
    beliefs: belief ? [belief] : [],
    hardest: "",
    easier: "",
    reframeHelped: helped,
    letGoPlan: plan?.way ? { way: plan.way, when: plan.when, done: false } : null,
    ...(goes === "letGo" && what ? { letGoWhat: what } : null),
    piles: [goes],
    maybeBoxId: null,
    stoppedEarly: false,
    firstTry: true,
  };
  const saved = [put("sorts", session)];
  return [...saved, ...rewardPractice(applyChanges(data, saved), now)];
}
