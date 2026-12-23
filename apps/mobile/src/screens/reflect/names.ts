import { reflect } from "@clearing/content/reflect";
import { pileOf } from "@clearing/core";
import type { Data, WentOut } from "@clearing/core";

/** What a thing on the "went out" list is called. Blank when they chose not to name it. */
export function wentOutName(data: Data, thing: WentOut): string {
  const pile = pileOf(data, thing);
  return pile ? reflect.wentOut.piles[pile](thing.what) : thing.what.trim();
}
