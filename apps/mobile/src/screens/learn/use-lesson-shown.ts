import { noteLessonShown } from "@clearing/core";
import { useIsFocused } from "expo-router";
import { useEffect } from "react";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";

/**
 * Notes that a page has put this lesson forward today, once the page is in front of them. After
 * three days without being opened, the lesson makes way for another. Null when there is none.
 */
export function useLessonShown(id: string | null | undefined) {
  const here = useIsFocused();
  const today = useToday();
  useEffect(() => {
    if (!here || !id) return;
    const changes = noteLessonShown(store.getData(), id, now());
    if (changes.length) void commit(changes);
  }, [here, id, today]);
}
