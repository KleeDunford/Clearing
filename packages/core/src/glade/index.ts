/**
 * The glade: rewards. STUB signatures so other features can call them; the rules come next.
 * Every reward is content-blind: it depends on that something was done, never on what (I1, I4).
 */
import type { Change, Data, DateKey, Ms } from "../types";

/** Pays a journal date once, refills the spring, and draws the night's visitors. */
export function rewardReflection(_data: Data, _date: DateKey, _now: Ms): Change[] {
  return [];
}

/** Pays any practice milestone reached by the finished Pauses and Sort sessions in `data`. */
export function rewardPractice(_data: Data, _now: Ms): Change[] {
  return [];
}

/** Opens the next part of the clearing after a room is rated better than before (I6). */
export function rewardRoomBetter(_data: Data, _now: Ms): Change[] {
  return [];
}
