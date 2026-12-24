/**
 * "I'm stuck on one thing", and then what happens to it. It is kept the way a sort of one thing is,
 * so that what leaves is asked about on its day and is on that day's page. Keeping it, letting it go
 * and a Maybe box are written by the same code and earn the same (I1).
 */
import { applyChanges, put } from "../data";
import { rewardPractice } from "../glade";
import { createMaybeBox, deleteMaybeBox } from "../maybe";
import { planToSave } from "../sort/leaving";
import { journalDateFor } from "../time";
import type {
  Belief,
  Change,
  Data,
  Id,
  LeavingPlan,
  MaybeBox,
  Ms,
  SortPile,
  SortSession,
} from "../types";

export interface OneThing {
  /** From `makeId`. Saving the same one again corrects it. */
  id: Id;
  /** What it is, in their words. */
  what: string;
  /** Keeping it, letting it go and a Maybe box are the same kind of answer. "Not now" saves nothing. */
  goes: SortPile;
  /** For one that leaves: the day, how, and the last day it can go back if they know it. */
  plan?: Pick<LeavingPlan, "way" | "when" | "backBy"> | null;
  /** For a Maybe box: its label, where it is, and the day it comes up. */
  box?: Pick<MaybeBox, "label" | "where" | "revisitOn"> | null;
  /** What made it hard, if they said. */
  belief: Belief | null;
  /** The thought that helped. */
  helped?: Id | null;
}

/** The box that this thing went into. There is one, however often they go back. */
export const boxOfThing = (id: Id): Id => `${id}-maybe`;

/**
 * Another answer takes the place of the one before, with everything that came of it: a plan to leave,
 * or a Maybe box.
 */
export function saveOneThing(data: Data, thing: OneThing, now: Ms): Change[] {
  const { id, goes, belief, helped = null } = thing;
  const before = data.sorts[id];
  const plan = goes === "letGo" ? thing.plan : null;
  const box = goes === "maybe" ? thing.box : null;
  const boxId = boxOfThing(id);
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
    letGoPlan: plan?.way ? planToSave(plan) : null,
    ...(goes === "letGo" && what ? { letGoWhat: what } : null),
    piles: [goes],
    maybeBoxId: box ? boxId : null,
    stoppedEarly: false,
    firstTry: true,
  };
  const saved = [
    put("sorts", session),
    ...(box
      ? createMaybeBox(data, { ...box, id: boxId, sortId: id }, now)
      : deleteMaybeBox(data, boxId)),
  ];
  return [...saved, ...rewardPractice(applyChanges(data, saved), now)];
}
