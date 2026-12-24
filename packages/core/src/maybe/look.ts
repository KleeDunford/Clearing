/**
 * A look at a Maybe box that was begun and not finished: a phone call, a closed page. Opening the
 * same box again goes on where they were, with every word still there. One is kept for each box.
 */
import { draftOf, dropDraft, keepDraft } from "../data";
import type { Change, Data, DateKey, Id, Ms } from "../types";
import type { WayOut } from "../types";
import type { MaybeAnswer } from ".";

export interface MaybeLook {
  step: "needed" | "next" | "plan";
  needed: boolean | null;
  next: MaybeAnswer["next"] | null;
  /** For "waitMore". */
  until: DateKey;
  note: string;
  /** For "letGo". Null until they get there; `way` is null until they say. */
  plan?: { way: WayOut | null; when: DateKey } | null;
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
