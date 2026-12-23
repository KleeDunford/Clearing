/**
 * The first run. It gives before it asks: the person says what they want, tries one small thing,
 * and sees their roadmap, and the reminder is offered last (P1). Every step but the first can be
 * skipped, and closing half-way keeps the draft.
 */
import { applyChanges, EVERY_DAY, makeId, patchMain, profileOf, put, safetyOf } from "../data";
import { rewardPractice } from "../glade";
import { journalDateFor } from "../time";
import type {
  Audience,
  Change,
  Data,
  HabitKey,
  Ms,
  Profile,
  Rating10,
  Room,
  Route,
  SafetyItem,
  SortSession,
} from "../types";
import { buildRoadmap } from "./habits";
import type { RoadmapAnswers } from "./habits";

export type OnrampStep =
  | "who"
  | "about"
  | "wishes"
  | "room"
  | "comesIn"
  | "sticking"
  | "safety"
  | "tryGuess"
  | "tryDecide"
  | "tryRate"
  | "tryResult"
  | "roadmap"
  | "reminder";

/** The short check in the first run. The full list is on the safety screen. */
export const FIRST_SAFETY_ITEMS = [
  "exits",
  "paths",
  "stove",
  "heaters",
  "alarms",
] as const satisfies readonly SafetyItem[];

/** "I don't have one" is an answer for these. Every home has doors and a way to them. */
export const MAY_BE_MISSING: readonly SafetyItem[] = ["stove", "heaters"];

/** "One small thing within reach": guess how it will feel, decide, then rate how it felt. */
export interface FirstTry {
  thing: string;
  predicted: Rating10 | null;
  decision: "keep" | "letGo" | "maybe" | null;
  end: Rating10 | null;
  startedAt: Ms;
  endedAt: Ms | null;
}

export interface OnrampDraft extends RoadmapAnswers {
  step: OnrampStep;
  audience: Audience | null;
  /** Picked sentences, as shown. What they wrote themselves goes in `why`. */
  values: string[];
  why: string;
  room: Pick<Room, "kind" | "name" | "purpose"> | null;
  acquires: Route[];
  /** Null until they start it, and again if they skip out of it. */
  firstTry: FirstTry | null;
  /** Their own order, if they changed the one we offered. */
  order: HabitKey[] | null;
  /** "HH:MM" for an evening reminder, or null for none. */
  reminder: string | null;
  /** False in a browser, which can't send one. The reminder is then never offered. */
  canRemind: boolean;
}

export function newOnramp(canRemind = true): OnrampDraft {
  return {
    canRemind,
    step: "who",
    audience: null,
    values: [],
    why: "",
    room: null,
    acquires: [],
    sticking: {},
    safety: {},
    firstTry: null,
    order: null,
    reminder: null,
  };
}

/** The screens this person will see. It grows as they answer, so ask again after each change. */
export function stepsFor(draft: OnrampDraft): OnrampStep[] {
  if (draft.audience === "supporter") return ["who", "about"];
  const around = draft.sticking.gettingAround;
  const safety: OnrampStep[] = around === "often" || around === "sometimes" ? ["safety"] : [];
  const { firstTry } = draft;
  const trying: OnrampStep[] =
    firstTry && firstTry.predicted !== null ? ["tryDecide", "tryRate"] : [];
  const result: OnrampStep[] = firstTry && firstTry.end !== null ? ["tryResult"] : [];
  return [
    "who",
    "about",
    "wishes",
    "room",
    "comesIn",
    "sticking",
    ...safety,
    "tryGuess",
    ...trying,
    ...result,
    "roadmap",
    ...(draft.canRemind ? (["reminder"] as const) : []),
  ];
}

/** The screens that belong to the one before them, as far as the person is concerned. */
const PART_OF: Partial<Record<OnrampStep, OnrampStep>> = {
  safety: "sticking",
  tryDecide: "tryGuess",
  tryRate: "tryGuess",
  tryResult: "tryGuess",
};

/** "Step 3 of 9". Screens that appear along the way don't count, so the total never grows. */
export function onrampProgress(draft: OnrampDraft): { step: number; total: number } {
  const steps = stepsFor(draft).filter((s) => !PART_OF[s]);
  return { step: steps.indexOf(PART_OF[draft.step] ?? draft.step) + 1, total: steps.length };
}

/** Whether the main button has something to go on. Where it doesn't, there is Skip. */
export function canContinue(draft: OnrampDraft): boolean {
  switch (draft.step) {
    case "who":
      return draft.audience !== null;
    case "wishes":
      return draft.values.length > 0 || draft.why.trim() !== "";
    case "room":
      return draft.room !== null;
    case "comesIn":
      return draft.acquires.length > 0;
    case "sticking":
      return Object.keys(draft.sticking).length > 0;
    case "safety":
      return Object.keys(draft.safety).length > 0;
    case "tryGuess":
      return draft.firstTry !== null && draft.firstTry.predicted !== null;
    case "tryDecide":
      return draft.firstTry !== null && draft.firstTry.decision !== null;
    case "tryRate":
      return draft.firstTry !== null && draft.firstTry.end !== null;
    case "reminder":
      return draft.reminder !== null;
    default:
      return true;
  }
}

/** Every question can be skipped but the first. The other steps ask nothing: Continue is enough. */
const NO_SKIP: readonly OnrampStep[] = ["who", "about", "tryResult", "roadmap"];
export const canSkip = (step: OnrampStep) => !NO_SKIP.includes(step);

export function isLastOnrampStep(draft: OnrampDraft): boolean {
  const steps = stepsFor(draft);
  return steps[steps.length - 1] === draft.step;
}

function move(draft: OnrampDraft, by: -1 | 1): OnrampDraft {
  const steps = stepsFor(draft);
  return { ...draft, step: steps[steps.indexOf(draft.step) + by] ?? draft.step };
}
export const onrampNext = (draft: OnrampDraft) => move(draft, 1);
export const onrampBack = (draft: OnrampDraft) => move(draft, -1);

const BLANK: Partial<Record<OnrampStep, Partial<OnrampDraft>>> = {
  wishes: { values: [], why: "" },
  room: { room: null },
  comesIn: { acquires: [] },
  tryGuess: { firstTry: null },
  tryDecide: { firstTry: null },
  reminder: { reminder: null },
};

/**
 * Goes on without this step's answer. In the two lists of questions, what they have answered so far
 * still counts. Leaving the small try before deciding drops it whole.
 */
export function onrampSkip(draft: OnrampDraft): OnrampDraft {
  if (!canSkip(draft.step)) return draft;
  const { step } = draft;
  const next = { ...draft, ...BLANK[step] };
  if (step === "tryDecide") return { ...next, step: "roadmap" };
  if (step === "tryRate" && next.firstTry) next.firstTry = { ...next.firstTry, end: null };
  return onrampNext(next);
}

/** How the small try went against the guess: the person's first piece of their own evidence. */
export function firstTryResult(draft: OnrampDraft): "easier" | "same" | "harder" | null {
  const t = draft.firstTry;
  if (!t || t.predicted === null || t.end === null) return null;
  return t.end < t.predicted ? "easier" : t.end > t.predicted ? "harder" : "same";
}

/* ------------------------------------------------------------------ saving */

const DRAFT_KEY = "onrampDraft";

/** Keeps the draft with the profile, so closing the app half-way loses nothing. */
export function keepOnramp(data: Data, draft: OnrampDraft, now: Ms): Change[] {
  const { answers } = profileOf(data);
  return [
    patchMain(
      data,
      "profile",
      { answers: { ...answers, [DRAFT_KEY]: JSON.stringify(draft) } },
      now,
    ),
  ];
}

/** The answers of a welcome that is over: without the draft of one. */
export const withoutOnramp = ({ [DRAFT_KEY]: _draft, ...answers }: Profile["answers"]) => answers;

export const onrampStarted = (data: Data) => DRAFT_KEY in profileOf(data).answers;

/** The kept draft, or a new one. */
export function openOnramp(data: Data, canRemind = true): OnrampDraft {
  const fresh = newOnramp(canRemind);
  const kept = profileOf(data).answers[DRAFT_KEY];
  if (typeof kept !== "string") return fresh;
  try {
    const draft: OnrampDraft = { ...fresh, ...JSON.parse(kept), canRemind };
    return stepsFor(draft).includes(draft.step) ? draft : { ...draft, step: "who" };
  } catch {
    return fresh;
  }
}

/**
 * Turns the draft into the profile, the first room, any safety answers, the small try as a real
 * practice session, and the reminder. Safe to run twice: it edits what it made the first time.
 */
export function finishOnramp(data: Data, draft: OnrampDraft, now: Ms): Change[] {
  const profile = profileOf(data);
  const { [DRAFT_KEY]: _draft, ...answers } = profile.answers;
  const acknowledgedAt = profile.acknowledgedAt ?? now;
  if (draft.audience === "supporter") {
    const onrampDoneAt = profile.onrampDoneAt ?? now;
    const patch = { audience: "supporter", answers, acknowledgedAt, onrampDoneAt } as const;
    return [patchMain(data, "profile", patch, now)];
  }

  // Someone may go through this again later. What they skip then keeps its earlier answer, and the
  // roadmap is the one they were shown at the end.
  const values = draft.values.length ? draft.values : profile.values;
  const why = draft.why.trim() || profile.why || (values[0] ?? "");
  const room = firstRoom(data, draft, now);
  const changes: Change[] = [
    patchMain(
      data,
      "profile",
      {
        audience: "me",
        acknowledgedAt,
        // Without a roadmap they haven't been here before, so this is their first day.
        onrampDoneAt: profile.roadmap.length ? (profile.onrampDoneAt ?? now) : now,
        values,
        why,
        acquires: draft.acquires.length ? draft.acquires : profile.acquires,
        answers: { ...answers, ...draft.sticking },
        roadmap: draft.order ?? buildRoadmap(draft).map((s) => s.habit),
        firstRoomId: room?.id ?? profile.firstRoomId,
      },
      now,
    ),
  ];
  if (room) changes.push(put("rooms", room));
  if (Object.keys(draft.safety).length)
    changes.push(
      patchMain(data, "safety", { answers: { ...safetyOf(data).answers, ...draft.safety } }, now),
    );
  if (draft.reminder)
    changes.push(
      patchMain(
        data,
        "settings",
        { reminder: { on: true, time: draft.reminder, weekdays: [...EVERY_DAY] } },
        now,
      ),
    );
  const session = firstTrySession(draft, now);
  if (!session || data.sorts[session.id]) return changes;
  changes.push(put("sorts", session));
  return [...changes, ...rewardPractice(applyChanges(data, changes), now)];
}

function firstRoom(data: Data, draft: OnrampDraft, now: Ms): Room | null {
  if (!draft.room) return null;
  const old = data.rooms[profileOf(data).firstRoomId ?? ""];
  return {
    steps: [],
    order: 0,
    id: makeId(now, "first-room"),
    createdAt: now,
    // Another kind of room is another room: the first one keeps its own steps.
    ...(old?.kind === draft.room.kind ? old : null),
    ...draft.room,
    name: draft.room.name.trim(),
    purpose: draft.room.purpose.trim(),
    archived: false,
    updatedAt: now,
  };
}

function firstTrySession(draft: OnrampDraft, now: Ms): SortSession | null {
  const t = draft.firstTry;
  if (!t || t.predicted === null || t.decision === null) return null;
  const at = t.endedAt ?? t.startedAt;
  const one = (d: FirstTry["decision"]) => (t.decision === d ? 1 : 0);
  return {
    id: "first-try",
    createdAt: at,
    updatedAt: now,
    journalDate: journalDateFor(at),
    area: t.thing.trim(),
    roomId: null,
    category: "mixed",
    plannedMinutes: 2,
    actualSeconds: Math.max(0, Math.round((at - t.startedAt) / 1000)),
    predicted: t.predicted,
    peak: null,
    end: t.end,
    counts: { keep: one("keep"), letGo: one("letGo"), maybe: one("maybe") },
    beliefs: [],
    hardest: "",
    easier: "",
    reframeHelped: null,
    letGoPlan: null,
    maybeBoxId: null,
    stoppedEarly: false,
    firstTry: true,
  };
}

/** Where the first run leads: the supporter's course, or Today. */
export const afterOnramp = (audience: Audience) =>
  audience === "supporter" ? "/course/supporter-1" : "/";
