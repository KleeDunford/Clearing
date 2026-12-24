import { draftOf, dropDraft, keepDraft, newPauseDraft, pauseStep } from "@clearing/core";
import type { Change, PauseDraft } from "@clearing/core";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { deletePhoto } from "@/services/photos";

const answers = ({
  id: _,
  startedAt: _at,
  length: _length,
  trail: _trail,
  asks: _asks,
  roomId: _room,
  ...rest
}: PauseDraft) => JSON.stringify(rest);

/**
 * Nothing to keep: every answer is as it was at the start. On a trip, setting off is something. A
 * quick one is over in two taps, so it isn't kept either, and never asks before it closes.
 */
export const isBlank = (d: PauseDraft): boolean =>
  d.length === "quick" ||
  (!(d.length === "trip" && d.trail.length > 1) && answers(d) === answers(newPauseDraft(0, "")));

const TYPING_MS = 700;
const keptNow = () => draftOf<PauseDraft>(store.getData(), "pause");

/**
 * Keeps a half-finished Pause on this device: at every step, soon after an answer changes, and
 * when the app or the screen closes. The function it returns ends that, and gives back the change
 * that takes the draft out, to save together with the finished record. `over` for one that is
 * saved already.
 */
export function useKeptDraft(draft: PauseDraft, over: boolean): () => Change[] {
  const latest = useRef(draft);
  const ended = useRef(over);
  const step = pauseStep(draft);

  const keep = useCallback(() => {
    if (ended.current || isBlank(latest.current)) return;
    const before = keptNow();
    if (before === latest.current) return;
    void commit(keepDraft(store.getData(), "pause", latest.current, now()));
    // There is room for one. This one takes the place of an older one, and its photo goes too.
    if (before?.photoId && before.id !== latest.current.id) deletePhoto(before.photoId);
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
    // A quick one can end while a longer one is still half-way. That one stays.
    return keptNow()?.id === latest.current.id ? dropDraft(store.getData(), "pause") : [];
  }, []);
}
