import { addOwnWords, makeId, ownReframes } from "@clearing/core";
import type { Belief } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

export const keptAlready = (text: string) =>
  ownReframes(store.getData()).some((w) => w.text === text.trim());

/** Saves a thought to the notebook, once: the same words twice would be read twice. */
export function keepWords(text: string, belief: Belief | null) {
  if (keptAlready(text)) return;
  const at = now();
  const id = makeId(at, randomUUID());
  void commit(addOwnWords(store.getData(), { id, kind: "reframe", text, belief }, at));
}
