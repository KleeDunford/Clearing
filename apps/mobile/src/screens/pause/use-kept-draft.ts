import { draftOf, dropDraft, keepDraft, newPauseDraft, pauseStep } from "@clearing/core";
import type { Change, PauseDraft } from "@clearing/core";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";

const answers = ({ id: _, startedAt: _at, length: _length, trail: _trail, ...rest }: PauseDraft) =>
  JSON.stringify(rest);

/** Nothing to keep: every answer is as it was at the start. On a trip, setting off is something. */
export const isBlank = (d: PauseDraft): boolean =>
  !(d.length === "trip" && d.trail.length > 1) && answers(d) === answers(newPauseDraft(0, ""));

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
