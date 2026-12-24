import type { CollectionName } from "@clearing/core";
import { useEffect, useState } from "react";
import { store } from "@/data/store";

/**
 * Asks the browser not to clear what this site keeps when the device is short of room, or when
 * nobody has come by for a while. Most decide by themselves, and may say yes another time. Some ask
 * the person.
 */
export async function askToKeep(): Promise<void> {
  try {
    const { storage } = navigator;
    if (!(await storage.persisted())) await storage.persist();
  } catch {
    // An older browser, or a private window: there is still the copy in a file.
  }
}

/** What they'd have to write again. */
const WORDS: readonly CollectionName[] = [
  ...(["reflections", "ownWords", "memories", "rooms", "pauses", "sorts", "maybeBoxes"] as const),
];
/** Asks once, right after the first words they save here. Until then there is nothing to keep. */
export function askToKeepFirstWords() {
  const data = store.getData();
  if (WORDS.some((name) => Object.keys(data[name]).length)) return;
  const stop = store.onCommit((changes) => {
    if (!changes.some(({ collection, value }) => value && WORDS.includes(collection))) return;
    stop();
    void askToKeep();
  });
}

/** Whether the browser has agreed. False until it has answered, and where it can't say. */
export function useKept(): boolean {
  const [kept, setKept] = useState(false);
  useEffect(() => {
    let here = true;
    const ask = async () => {
      try {
        const answer = await navigator.storage.persisted();
        if (here) setKept(answer);
      } catch {
        // It can't say, and then nothing is promised.
      }
    };
    void ask();
    return () => {
      here = false;
    };
  }, []);
  return kept;
}
