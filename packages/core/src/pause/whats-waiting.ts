/**
 * "What's waiting": everything that has a day of its own and no answer yet. Things to decide later,
 * what is to leave the house, and the Maybe boxes. It is one page, and a count for a row that opens it.
 */
import { comesUpOn, openMaybeBoxes } from "../maybe";
import { stillLeaving } from "../sort/leaving";
import type { Leaving } from "../sort/leaving";
import { daysBetween } from "../time";
import type { Data, MaybeBox, Ms } from "../types";
import { waitingList } from "./waiting";
import type { WaitingThing } from "./waiting";

export interface WhatsWaiting {
  /** Due ones first, then by day. */
  toDecide: WaitingThing[];
  /** The first to go first. */
  leaving: Leaving[];
  /** The first to come up first. */
  boxes: MaybeBox[];
}

export function whatsWaiting(data: Data, now: Ms): WhatsWaiting {
  return {
    toDecide: waitingList(data, now),
    leaving: stillLeaving(data),
    boxes: openMaybeBoxes(data).sort((a, b) => daysBetween(comesUpOn(b), comesUpOn(a))),
  };
}

export const howMuchWaits = (data: Data, now: Ms): number =>
  Object.values(whatsWaiting(data, now)).reduce((sum, things: unknown[]) => sum + things.length, 0);
