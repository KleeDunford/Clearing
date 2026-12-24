import {
  canReflectOn,
  draftReflection,
  isQuiet,
  joinDay,
  keepUnfinished,
  openLookBack,
  reflectSteps,
  saveReflection,
  settingsOf,
  unfinishedDay,
} from "@clearing/core";
import type { Data, DateKey, ReflectionDraft, ReflectStep } from "@clearing/core";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { closeDays, holdOpen } from "./close-days";

/** What a look-back says, to compare two: without the times it was made and saved. */
const wordsOf = (day: ReflectionDraft) =>
  JSON.stringify([
    [day.cameIn, day.wentOut].map((things) =>
      things.map(({ id, what, ...way }) => [id, what, Object.values(way)]),
    ),
    [day.pauseIds, day.sortIds, day.boxIds ?? [], day.feelings, day.beliefs],
    [day.urgesRidden, day.dayRating, day.learned, day.reframe, !!day.keepThought],
  ]);

/**
 * Everything one evening's look-back remembers while it is being written. It is kept a moment after
 * each change, as an unfinished day (core's reflect/unfinished), so no way of leaving loses a word.
 * The same day can be open in another tab: what is written there is joined to it, never replaced.
 */
export function useLookBack(date: DateKey) {
  const data = useData();
  const short = settingsOf(data).shortLookBack;
  const [opened] = useState(() => openLookBack(store.getData(), date, now()));
  const [draft, setDraft] = useState(opened.draft);
  /** The day as it is on record, or as the app filled it in: leaving loses nothing beyond this. */
  const [base, setBase] = useState(opened.base);
  const [stepped, setStep] = useState<ReflectStep | "done">(opened.step);
  const [seen, setSeen] = useState(opened.seen);
  /** Everything as it was before the first save, to tell what that save brought. */
  const [before, setBefore] = useState<Data | null>(null);
  const [quiet, setQuiet] = useState(false);

  const steps = reflectSteps(draft, { quiet, short });
  // A step can go away while they are on it: another tab says it was a hard day.
  const gone = stepped !== "done" && !steps.includes(stepped);
  const step = gone ? steps.at(-1)! : stepped;
  const at = step === "done" ? steps.length : steps.indexOf(step);
  const changed = wordsOf(draft) !== wordsOf(base);
  const savedQuiet = quiet && isQuiet(draft);

  const goTo = (next: ReflectStep | "done") => {
    setStep(next);
    if (next !== "done" && !seen.includes(next)) setSeen([...seen, next]);
  };

  // Someone who began before the day closed at 4 am can still finish it, as of when it was open.
  const lastOpen = useRef(now());
  const openTime = () => {
    if (canReflectOn(date, now())) lastOpen.current = now();
    return lastOpen.current;
  };

  const save = (next: ReflectionDraft) => {
    const from = store.getData();
    const time = openTime();
    if (!before) setBefore(from);
    void commit([
      ...saveReflection(from, next, time, { base, seen }),
      ...keepUnfinished(from, date, null, time),
    ]);
    const record = store.getData().reflections[date] ?? next;
    common.current = null;
    setBase(record);
    return record;
  };

  /** What this tab last put in the unfinished day, or found there. */
  const common = useRef<ReflectionDraft | null>(
    unfinishedDay(store.getData(), date)?.draft ?? null,
  );
  const discarded = useRef(false);
  const keep = useEffectEvent(() => {
    if (discarded.current || step === "done") return;
    // The one tap has saved this day, so what is added to it goes there too.
    if (savedQuiet) return void (changed && save(draft));
    const from = store.getData();
    const there = unfinishedDay(from, date)?.draft;
    if (!changed && !there) return;
    // Another tab has written in it since.
    const theirs = there && (!common.current || wordsOf(there) !== wordsOf(common.current));
    const mine = theirs ? joinDay(common.current ?? base, draft, there) : draft;
    if (theirs) setDraft(mine);
    const half = wordsOf(mine) !== wordsOf(base) ? { draft: mine, base, step, seen } : null;
    common.current = half && mine;
    void commit(keepUnfinished(from, date, half, openTime()));
  });
  useEffect(() => {
    const timer = setTimeout(keep, 400);
    return () => clearTimeout(timer);
  }, [draft, step]);

  // Saved somewhere else while it is open here: it goes on from there, with both.
  const saved = data.reflections[date];
  const joinSaved = useEffectEvent(() => {
    if (!saved || wordsOf(saved) === wordsOf(base)) return;
    const fresh = draftReflection(store.getData(), date, openTime());
    setDraft(joinDay(base, draft, fresh));
    setBase(fresh);
  });
  useEffect(() => joinSaved(), [saved]);

  // The day isn't closed under their hands. It is when they go, if its time has come by then.
  useEffect(() => {
    const letGo = holdOpen(date);
    return () => {
      keep();
      letGo();
      closeDays();
    };
  }, [date]);

  return {
    draft,
    step,
    seen,
    changed,
    before,
    /** The day was saved with one tap, and all that is left is extra. */
    quiet: savedQuiet,
    progress: { at: Math.min(at + 1, steps.length), of: steps.length },
    last: at === steps.length - 1,
    edit: (patch: Partial<ReflectionDraft>) => setDraft({ ...draft, ...patch }),
    next: () => goTo(steps[at + 1] ?? "done"),
    back:
      at > 0
        ? () => {
            setQuiet(false);
            goTo(steps[at - 1]!);
          }
        : undefined,
    /** Nothing came in, nothing went out: saved with this one tap. */
    saveQuiet: () => {
      setDraft(save(draft));
      setQuiet(true);
      goTo("day");
    },
    /** A quiet day with more to it goes the long way after all. */
    writeMore: () => {
      setQuiet(false);
      goTo("felt");
    },
    finish: () => {
      if (changed || !before) setDraft(save(draft));
      goTo("done");
    },
    /** Leaves without saving, and forgets what was unfinished. */
    discard: () => {
      discarded.current = true;
      void commit(keepUnfinished(store.getData(), date, null, openTime()));
    },
  };
}
export type LookBack = ReturnType<typeof useLookBack>;
