/**
 * A look at a Maybe box that was begun and not finished: a phone call, a closed page. Opening the
 * same box again goes on where they were, with every word still there. One is kept for each box.
 */
import { draftOf, dropDraft, keepDraft } from "../data";
import { journalDateFor } from "../time";
import type { Change, Data, DateKey, Id, LeavingPlan, Ms } from "../types";
import { maybeDayFor } from "./days";
import type { MaybeAnswer } from ".";

export interface MaybeLook {
  step: "needed" | "next" | "rest" | "plan";
  needed: boolean | null;
  next: MaybeAnswer["next"] | null;
  /** After "keptSome": there is no rest, or it goes, or it waits. */
  rest?: MaybeAnswer["next"] | null;
  /** For what waits. */
  until: DateKey;
  note: string;
  /** For what goes. Null until they get there; `way` is null until they say. */
  plan?: Pick<LeavingPlan, "way" | "when" | "backBy"> | null;
}

const looks = (data: Data) => draftOf<Record<Id, MaybeLook>>(data, "maybe") ?? {};

export const maybeLookAt = (data: Data, boxId: Id): MaybeLook | null => looks(data)[boxId] ?? null;

/** Keeps what is there so far, or with `look` null lets it go. */
export function keepMaybeLook(data: Data, boxId: Id, look: MaybeLook | null, now: Ms): Change[] {
  const kept = Object.entries(looks(data)).filter(([id]) => id !== boxId && data.maybeBoxes[id]);
  if (look) kept.push([boxId, look]);
  return kept.length
    ? keepDraft(data, "maybe", Object.fromEntries(kept), now)
    : dropDraft(data, "maybe");
}

/**
 * "Did you need anything in it?", answered somewhere else than on the box's own page. What they had
 * already said there stays, and so does the step, unless this is another answer than the last time.
 */
export function sayNeeded(data: Data, boxId: Id, needed: boolean, now: Ms): Change[] {
  const box = data.maybeBoxes[boxId];
  if (!box) return [];
  const kept = maybeLookAt(data, boxId);
  if (kept?.needed === needed && kept.step !== "needed") return [];
  const fresh = { until: maybeDayFor(data, journalDateFor(now)), note: box.note, ...kept };
  return keepMaybeLook(
    data,
    boxId,
    { ...fresh, step: "next", needed, next: null, rest: null },
    now,
  );
}

/**
 * What a finished look says. With some of it taken out and kept, the answer is about the rest. Null
 * while something is still open.
 */
export function maybeAnswer({
  needed,
  next,
  rest,
  until,
  note,
  plan,
}: MaybeLook): MaybeAnswer | null {
  if (needed === null || !next || (next === "keptSome" && !rest)) return null;
  const { way, when, backBy } = plan ?? {};
  return {
    needed,
    next: next === "keptSome" ? rest! : next,
    tookOut: next === "keptSome",
    revisitOn: until,
    note,
    plan: way && when ? { way, when, ...(way === "return" && backBy ? { backBy } : null) } : null,
  };
}
