/**
 * What they'd like to be able to do at home: one sentence, asked on the first evening and shown
 * again where it helps them decide. It is theirs to change or take away at any time.
 */
import { applyChanges, patchMain, profileOf } from "../data";
import type { Change, Data, Ms } from "../types";
import { keepOnramp, onrampStarted, openOnramp } from "./onramp";

/** "" while there is none. */
export const hopeOf = (data: Data): string => profileOf(data).why.trim();

/** Other words for it, or none at all. The old ones are gone everywhere, and nothing brings them back. */
export function changeHope(data: Data, text: string, now: Ms): Change[] {
  const old = hopeOf(data);
  const why = text.trim();
  if (why === old) return [];
  // The ready-made ones are kept as picked, too.
  const values = profileOf(data).values.filter((value) => value !== old);
  const changes = [patchMain(data, "profile", { why, values }, now)];
  if (!onrampStarted(data)) return changes;
  // A welcome they stopped partway still has the old words in it.
  const draft = { ...openOnramp(data), values: [], why };
  return keepOnramp(applyChanges(data, changes), draft, now);
}
