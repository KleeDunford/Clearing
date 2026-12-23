import {
  canReflectOn,
  isQuiet,
  reflectSteps,
  saveReflection,
  settingsOf,
} from "@clearing/core";
import type { Data, DateKey, ReflectionDraft, ReflectStep } from "@clearing/core";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { keepHalf, openLookBack } from "./half-written";

/** The words of a look-back, without the times it was made and saved. */
const wordsOf = (draft: ReflectionDraft) =>
  JSON.stringify({ ...draft, createdAt: undefined, updatedAt: undefined });

/** Everything one evening's look-back remembers while it is being written. */
export function useLookBack(date: DateKey) {
  const short = settingsOf(useData()).shortLookBack;
  const [opened] = useState(() => openLookBack(store.getData(), date, now()));
  const [draft, setDraft] = useState(opened.draft);
  const [step, setStep] = useState<ReflectStep | "done">(opened.step);
  /** What is on record, or what the app filled in by itself: leaving loses nothing beyond this. */
  const [settled, setSettled] = useState(wordsOf(opened.fresh));
  /** Everything as it was before the first save, to tell what that save brought. */
  const [before, setBefore] = useState<Data | null>(null);
  const [quiet, setQuiet] = useState(false);

  const steps = reflectSteps(draft, { quiet, short });
  const at = step === "done" ? steps.length : Math.max(0, steps.indexOf(step));
  const changed = wordsOf(draft) !== settled;

  // Someone who began before the day closed at 4 am can still finish it, as of when it was open.
  const lastOpen = useRef(now());
  const openTime = () => {
    if (canReflectOn(date, now())) lastOpen.current = now();
    return lastOpen.current;
  };

  const save = (next: ReflectionDraft, stoppedAt?: ReflectStep) => {
    const data = store.getData();
    const time = openTime();
    if (!before) setBefore(data);
    void commit([
      ...saveReflection(data, next, time, stoppedAt),
      ...keepHalf(data, date, null, time),
    ]);
    const record = store.getData().reflections[date] ?? next;
    setDraft(record);
    setSettled(wordsOf(record));
  };

  /* Half-written words are kept a moment after each change, and at once when the screen goes. */
  const thrownAway = useRef(false);
  const keep = useEffectEvent(() => {
    if (thrownAway.current || step === "done") return;
    if (!changed && !store.getData().drafts.lookBack) return;
    void commit(keepHalf(store.getData(), date, changed ? { draft, step } : null, openTime()));
  });
  useEffect(() => {
    const timer = setTimeout(keep, 400);
    return () => clearTimeout(timer);
  }, [draft, step]);
  useEffect(() => () => keep(), []);

  return {
    draft,
    step,
    changed,
    before,
    /** The day was saved with one tap, and the question left is how it was. */
    quiet: quiet && isQuiet(draft),
    short,
    progress: (at + 1) / (steps.length + 1),
    edit: (patch: Partial<ReflectionDraft>) => setDraft({ ...draft, ...patch }),
    next: () => setStep(steps[at + 1] ?? "done"),
    back:
      at > 0
        ? () => {
            setQuiet(false);
            setStep(steps[at - 1]!);
          }
        : undefined,
    /** Nothing came in, nothing went out: saved with this one tap. */
    saveQuiet: () => {
      save(draft);
      setQuiet(true);
      setStep("day");
    },
    /** A quiet day with more to it goes the long way after all. */
    writeMore: () => {
      setQuiet(false);
      setStep("felt");
    },
    /** Answers the question after a quiet day: that day is on record, so the answer goes there too. */
    rate: (dayRating: ReflectionDraft["dayRating"]) => {
      const next = { ...draft, dayRating };
      if (quiet) save(next);
      else setDraft(next);
    },
    finish: () => {
      save(draft, step === "done" ? undefined : step);
      setStep("done");
    },
    /** Leaves without saving, and forgets what was half-written. */
    discard: () => {
      thrownAway.current = true;
      void commit(keepHalf(store.getData(), date, null, openTime()));
    },
  };
}
export type LookBack = ReturnType<typeof useLookBack>;
