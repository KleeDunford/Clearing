import { reflect } from "@clearing/content/reflect";
import {
  applyChanges,
  canReflectOn,
  differOn,
  draftReflection,
  isQuiet,
  joinDay,
  keepUnfinished,
  lineInTurn,
  lookBackFor,
  openLookBack,
  pastThought,
  reflectSteps,
  saveReflection,
  thoughtKey,
  startOver,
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
    (day.arrived ?? []).map(({ id }) => id),
  ]);

/**
 * Everything one evening's look-back remembers while it is being written. Every letter is kept as it
 * is typed, before anything else can happen: as an unfinished day (core's reflect/unfinished) until
 * the day is saved, and from then on in the day itself. So no way of leaving loses a word, and
 * nothing is asked on the way out. The same day can be open in another tab: what is written there is
 * joined to it, never replaced.
 */
export function useLookBack(date: DateKey) {
  const data = useData();
  /** Everything as it was when they opened the day, and the day itself. */
  const [start] = useState(() => {
    const all = store.getData();
    return { all, past: pastThought(all, date), ...openLookBack(all, date, now()) };
  });
  const [draft, setDraft] = useState(start.draft);
  /** The day as it is on record, or as the app filled it in: leaving loses nothing beyond this. */
  const base = useRef(start.base);
  const [stepped, setStep] = useState<ReflectStep | "done">(start.step);
  const [seen, setSeen] = useState(start.seen);
  /** Everything as it was before the first save, to tell what that save brought. */
  const [before, setBefore] = useState<Data | null>(null);
  const [quiet, setQuiet] = useState(false);
  /** Written another time, and here again: until they go to another page. */
  const [back, setBack] = useState(() =>
    differOn(reflectSteps(start.draft, lookBackFor(start.all)), start.base, start.draft),
  );

  const steps = reflectSteps(draft, { quiet, ...lookBackFor(data) });
  // A step can go away while they are on it: another tab says it was a hard day.
  const gone = stepped !== "done" && !steps.includes(stepped);
  const step = gone ? steps.at(-1)! : stepped;
  const at = step === "done" ? steps.length : steps.indexOf(step);
  const savedQuiet = quiet && isQuiet(draft);
  const saved = data.reflections[date];

  const goTo = (next: ReflectStep | "done") => {
    setBack(false);
    setStep(next);
    if (next !== "done" && !seen.includes(next)) setSeen([...seen, next]);
  };

  // Someone who began before the day closed at 4 am can still finish it, as of when it was open.
  const lastOpen = useRef(now());
  const openTime = () => {
    if (canReflectOn(date, now())) lastOpen.current = now();
    return lastOpen.current;
  };

  /** What this tab last put in the unfinished day, or found there. */
  const common = useRef<ReflectionDraft | null>(
    unfinishedDay(store.getData(), date)?.draft ?? null,
  );
  const save = () => {
    const from = store.getData();
    const time = openTime();
    if (!before) setBefore(from);
    const shown = seen.includes("thought") && start.past;
    const day = shown ? { ...draft, thoughtShown: thoughtKey(shown) } : draft;
    void commit([
      ...saveReflection(from, day, time, { base: base.current, seen }),
      ...keepUnfinished(from, date, null, time),
    ]);
    common.current = null;
    base.current = store.getData().reflections[date] ?? draft;
  };
  const keep = useEffectEvent(() => {
    const changed = wordsOf(draft) !== wordsOf(base.current);
    const from = store.getData();
    // Once the day is saved, whatever is added to it is part of it.
    if (from.reflections[date]) return void (changed && save());
    const there = unfinishedDay(from, date)?.draft;
    if (step === "done" || (!changed && !there)) return;
    // Another tab has written in it since.
    const theirs = there && (!common.current || wordsOf(there) !== wordsOf(common.current));
    const mine = theirs ? joinDay(common.current ?? base.current, draft, there) : draft;
    if (theirs) setDraft(mine);
    const half = { draft: mine, base: base.current, step, seen };
    const kept = keepUnfinished(from, date, half, openTime());
    // Back to how the day was: nothing is left half-way, and what they took off waits again.
    const none = wordsOf(mine) === wordsOf(base.current);
    if (none) kept.push(...keepUnfinished(applyChanges(from, kept), date, null, openTime()));
    void commit(kept);
    common.current = unfinishedDay(store.getData(), date)?.draft ?? null;
  });
  // Not a moment later: the next thing they press can be Back.
  useEffect(() => keep(), [draft, step]);

  // Saved somewhere else while it is open here: it goes on from there, with both.
  const joinSaved = useEffectEvent(() => {
    if (!saved || wordsOf(saved) === wordsOf(base.current)) return;
    const fresh = draftReflection(store.getData(), date, openTime());
    setDraft(joinDay(base.current, draft, fresh));
    base.current = fresh;
  });
  useEffect(() => joinSaved(), [saved]);

  // The day isn't closed under their hands. It is when they go, if its time has come by then.
  useEffect(() => {
    const letGo = holdOpen(date);
    return () => {
      letGo();
      closeDays();
    };
  }, [date]);

  /** The same question while they answer it, and later the one that the answer belongs to. */
  const question =
    step !== "thought"
      ? undefined
      : (draft.question ??
        (draft.reframe ? undefined : lineInTurn(data, draft, reflect.thought.questions)));

  return {
    draft,
    step,
    before,
    /** Everything as it was when they opened the day, and whether they have changed any of it. */
    opened: start.all,
    changed: wordsOf(draft) !== wordsOf(start.draft),
    /** The day is on record: nothing on the page has to be saved any more. */
    saved: !!saved,
    /** It was saved with one tap, and all that is left is extra. */
    quiet: savedQuiet,
    /** It is one page, and what is behind it is extra too. */
    onePage: steps[0] === "brief" || steps[0] === "family",
    progress: { at: Math.min(at + 1, steps.length), of: steps.length },
    last: at === steps.length - 1,
    question,
    /** One of their own thoughts from another day, to read again. */
    past: start.past,
    /** For <LeftHere>: what they wrote before they were called away. */
    left: {
      back,
      changed: differOn(steps, start.base, draft),
      drop: () => {
        const was = draft;
        setDraft(startOver(store.getData(), { base: start.base, draft }, openTime()));
        return () => setDraft(was);
      },
    },
    /** Saves the day as it is on the page, whether or not anything changed. */
    save,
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
      save();
      setQuiet(true);
      goTo("day");
    },
    /** A quiet day with more to it goes the long way after all. */
    writeMore: () => {
      setQuiet(false);
      goTo("felt");
    },
    finish: () => {
      save();
      goTo("done");
    },
  };
}
export type LookBack = ReturnType<typeof useLookBack>;
