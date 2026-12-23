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
} from "@clearing/core";
import type { Data, OnrampDraft } from "@clearing/core";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { tap } from "@/services/haptics";
import { useSteady } from "@/screens/today/use-steady";
import { openPart, partsIn } from "./parts";
import { stopWelcome } from "./stopped";

/** Long enough to see the answer land before the next question comes. */
const BEAT = 380;
/** Then a moment more, so a second tap from an unsteady hand can't answer the next question. */
const SETTLE = 280;

interface Place {
  draft: OnrampDraft;
  /** Which question, in the steps that ask several one at a time. */
  part: number;
}

function opening(data: Data): Place {
  const draft = openOnramp(data, Platform.OS !== "web");
  // Someone who came for another person and has switched in Settings has already said who it's for.
  if (!onrampStarted(data) && profileOf(data).onrampDoneAt !== null)
    return { draft: { ...draft, audience: "me", step: "about" }, part: 0 };
  return { draft, part: openPart(draft) };
}

/** The first run: where they are, what they've said, and every way to move. */
export function useOnramp() {
  const router = useRouter();
  const [place, setPlace] = useState(() => opening(store.getData()));
  const latest = useRef(place);
  const kept = useRef(place.draft);
  const over = useRef(false);
  const waiting = useRef<ReturnType<typeof setTimeout>[]>([]);
  // "Continue" is where the next question has "Skip this": one tap must not do both.
  const steady = useSteady();

  const keep = useCallback(() => {
    const { draft } = latest.current;
    if (over.current || draft === kept.current) return;
    kept.current = draft;
    void commit(keepOnramp(store.getData(), draft, now()));
  }, []);
  const settle = useCallback(() => {
    waiting.current.forEach(clearTimeout);
    waiting.current = [];
  }, []);

  // What they type is kept as they pause, and at once if the app is closed or put away.
  useEffect(() => {
    const timer = setTimeout(keep, 500);
    return () => clearTimeout(timer);
  }, [place, keep]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => state !== "active" && keep());
    return () => {
      sub.remove();
      settle();
      keep();
    };
  }, [keep, settle]);

  const show = (next: Place) => {
    latest.current = next;
    setPlace(next);
  };
  const change = (patch: Partial<OnrampDraft>) =>
    show({ ...latest.current, draft: { ...latest.current.draft, ...patch } });
  const move = (next: Place) => {
    settle();
    show(next);
    keep();
  };

  const finish = (draft: OnrampDraft) => {
    if (over.current) return;
    over.current = true;
    settle();
    tap("done");
    void commit(finishOnramp(store.getData(), draft, now()));
    const to = afterOnramp(draft.audience ?? "me");
    if (to === "/") router.dismissTo("/");
    else router.replace(to);
  };

  const next = (patch: Partial<OnrampDraft> = {}) =>
    steady(() => {
      const { part } = latest.current;
      const draft = { ...latest.current.draft, ...patch };
      if (part < partsIn(draft.step) - 1) move({ draft, part: part + 1 });
      else if (isLastOnrampStep(draft)) finish(draft);
      else move({ draft: onrampNext(draft), part: 0 });
    });

  return {
    draft: place.draft,
    part: place.part,
    change,
    next,
    /** For the quick questions: shows the answer for a moment, then goes on by itself. */
    answer(patch: Partial<OnrampDraft>) {
      if (waiting.current.length) return;
      change(patch);
      waiting.current = [
        setTimeout(() => {
          const { draft, part } = latest.current;
          const more = part < partsIn(draft.step) - 1;
          show(more ? { draft, part: part + 1 } : { draft: onrampNext(draft), part: 0 });
          keep();
        }, BEAT),
        setTimeout(settle, BEAT + SETTLE),
      ];
    },
    back() {
      const { draft, part } = latest.current;
      if (part > 0) return move({ draft, part: part - 1 });
      const before = onrampBack(draft);
      move({ draft: before, part: openPart(before) });
    },
    skip: () =>
      steady(() => {
        const { draft } = latest.current;
        if (isLastOnrampStep(draft)) return finish(onrampSkip(draft));
        move({ draft: onrampSkip(draft), part: 0 });
      }),
    stop() {
      keep();
      stopWelcome();
      router.dismissTo("/");
    },
  };
}
export type Onramp = ReturnType<typeof useOnramp>;
