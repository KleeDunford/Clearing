import { draftOf, dropDraft, keepDraft, pauseStep } from "@clearing/core";
import type { Change, PauseDraft } from "@clearing/core";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

/** Nothing to keep yet: still on the first step, with nothing filled in. */
export const isBlank = (d: PauseDraft): boolean =>
  d.trail.length === 1 && !d.item.trim() && !d.place && !d.photoId && d.price === null;

const TYPING_MS = 700;

/**
 * Keeps a half-finished Pause on this device: at every step, soon after an answer changes, and
 * when the app or the screen closes. The function it returns ends that, and gives back the change
 * that takes the draft out, to save together with the finished record.
 */
export function useKeptDraft(draft: PauseDraft): () => Change[] {
  const latest = useRef(draft);
  const ended = useRef(false);
  const step = pauseStep(draft);

  const keep = useCallback(() => {
    if (ended.current || isBlank(latest.current)) return;
    if (draftOf(store.getData(), "pause") === latest.current) return;
    void commit(keepDraft(store.getData(), "pause", latest.current, now()));
  }, []);

  useEffect(() => {
    latest.current = draft;
    const timer = setTimeout(keep, TYPING_MS);
    return () => clearTimeout(timer);
  }, [draft, keep]);
  useEffect(keep, [step, keep]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => state !== "active" && keep());
    return () => {
      sub.remove();
      keep();
    };
  }, [keep]);

  return useCallback(() => {
    ended.current = true;
    return dropDraft(store.getData(), "pause");
  }, []);
}
