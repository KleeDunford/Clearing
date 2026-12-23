import {
  afterOnramp,
  finishOnramp,
  isLastOnrampStep,
  keepOnramp,
  onrampBack,
  onrampNext,
  onrampSkip,
  onrampStarted,
  openOnramp,
  profileOf,
  stopOnramp,
} from "@clearing/core";
import type { Data, OnrampDraft } from "@clearing/core";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { useBeat } from "./use-beat";

/** Today opens without the rest of it: they stopped before, or came for someone else first. */
const isOpen = (data: Data) => profileOf(data).onrampDoneAt !== null;

function opening(data: Data): OnrampDraft {
  const draft = openOnramp(data);
  // Someone who came for another person and has switched in Settings has already said who it's for.
  if (!onrampStarted(data) && isOpen(data)) return { ...draft, audience: "me", step: "about" };
  return draft;
}

/** The first run: where they are, what they've said, and every way to move. */
export function useOnramp() {
  const router = useRouter();
  const [draft, setDraft] = useState(() => opening(store.getData()));
  const [canLeave] = useState(() => isOpen(store.getData()));
  const latest = useRef(draft);
  const kept = useRef(draft);
  const over = useRef(false);
  const beat = useBeat();

  const keep = useCallback(() => {
    if (over.current || latest.current === kept.current) return;
    kept.current = latest.current;
    void commit(keepOnramp(store.getData(), latest.current, now()));
  }, []);

  // What they type is kept as they pause, and at once if the app is closed or put away.
  useEffect(() => {
    const timer = setTimeout(keep, 500);
    return () => clearTimeout(timer);
  }, [draft, keep]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => state !== "active" && keep());
    return () => {
      sub.remove();
      keep();
    };
  }, [keep]);

  const show = (next: OnrampDraft) => {
    latest.current = next;
    setDraft(next);
  };
  const change = (patch: Partial<OnrampDraft>) => {
    // Something else was picked on the way out: this step is still theirs.
    beat.stop();
    show({ ...latest.current, ...patch });
  };
  const move = (next: OnrampDraft) => {
    beat.stop();
    show(next);
    keep();
  };

  /** Once, whatever is tapped after it. */
  const leave = (save: () => void) => {
    if (over.current) return;
    beat.stop();
    save();
    over.current = true;
  };
  const finish = (last: OnrampDraft) =>
    leave(() => {
      tap("done");
      void commit(finishOnramp(store.getData(), last, now()));
      const to = afterOnramp(last.audience ?? "me");
      if (to === "/") router.dismissTo("/");
      else router.replace(to);
    });
  const next = (patch: Partial<OnrampDraft> = {}) => {
    const said = { ...latest.current, ...patch };
    if (isLastOnrampStep(said)) finish(said);
    else move(onrampNext(said));
  };
  /** Keeps what they've said, and Clearing opens on Today from then on. */
  const stopFor = (go: () => void) =>
    leave(() => {
      void commit(stopOnramp(store.getData(), latest.current, now()));
      go();
    });

  return {
    draft,
    canLeave,
    change,
    next,
    /** For the quick questions: shows the answer for a moment, then goes on by itself. */
    answer(patch: Partial<OnrampDraft>) {
      change(patch);
      beat.after(() => next());
    },
    back: () => move(onrampBack(latest.current)),
    skip() {
      if (isLastOnrampStep(latest.current)) finish(onrampSkip(latest.current));
      else move(onrampSkip(latest.current));
    },
    stop: () => stopFor(() => router.dismissTo("/")),
    /** Something can't wait. The rest of this can. */
    tempted: () => stopFor(() => router.replace("/pause")),
  };
}
export type Onramp = ReturnType<typeof useOnramp>;
