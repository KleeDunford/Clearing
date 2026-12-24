import { addOwnWords, makeId, ownReframes, showAgain } from "@clearing/core";
import type { Belief, Change } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { store } from "@/data";
import { now } from "@/services/clock";

/** The same words in the notebook, and not put aside: they come up already. */
export const keptAlready = (text: string) =>
  ownReframes(store.getData()).some((w) => w.text === text.trim() && !w.notAgain);

/** Puts a thought in the notebook, once: the same words twice would be read twice. */
export function wordsToKeep(text: string, belief: Belief | null): Change[] {
  const [data, at] = [store.getData(), now()];
  const same = ownReframes(data).find((w) => w.text === text.trim());
  // One they had asked not to see again, and now it helps: it comes up again.
  if (same) return showAgain(data, { from: { collection: "ownWords", id: same.id } }, at);
  return addOwnWords(data, { id: makeId(at, randomUUID()), kind: "reframe", text, belief }, at);
}
