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
}

export function newOnramp(): OnrampDraft {
  return {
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
    "reminder",
  ];
}

/** Whether the main button has something to go on. "Skip" is there on every step but the first. */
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

export const canSkip = (step: OnrampStep) => step !== "who";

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
  sticking: { sticking: {} },
  safety: { safety: {} },
  tryGuess: { firstTry: null },
  tryDecide: { firstTry: null },
  reminder: { reminder: null },
};

/** Goes on without this step's answer. Leaving the small try before deciding drops it whole. */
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

/** The kept draft, or a new one. */
export function openOnramp(data: Data): OnrampDraft {
  const kept = profileOf(data).answers[DRAFT_KEY];
  if (typeof kept !== "string") return newOnramp();
  try {
    const draft: OnrampDraft = { ...newOnramp(), ...JSON.parse(kept) };
    return stepsFor(draft).includes(draft.step) ? draft : { ...draft, step: "who" };
  } catch {
    return newOnramp();
  }
}

/**
 * Turns the draft into the profile, the first room, any safety answers, the small try as a real
 * practice session, and the reminder. Safe to run twice: it edits what it made the first time.
 */
export function finishOnramp(data: Data, draft: OnrampDraft, now: Ms): Change[] {
  const profile = profileOf(data);
  const { [DRAFT_KEY]: _draft, ...answers } = profile.answers;
  const done = {
    acknowledgedAt: profile.acknowledgedAt ?? now,
    onrampDoneAt: profile.onrampDoneAt ?? now,
  };
  if (draft.audience === "supporter")
    return [patchMain(data, "profile", { ...done, answers, audience: "supporter" }, now)];

  // Someone may go through this again later. What they skip then keeps its earlier answer.
  const values = draft.values.length ? draft.values : profile.values;
  const why = draft.why.trim() || profile.why || (values[0] ?? "");
  const room = firstRoom(data, draft, now);
  const changes: Change[] = [
    patchMain(
      data,
      "profile",
      {
        ...done,
        audience: "me",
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
    archived: false,
    id: makeId(now, "first-room"),
    createdAt: now,
    ...old,
    ...draft.room,
    purpose: draft.room.purpose.trim(),
    updatedAt: now,
  };
}

function firstTrySession(draft: OnrampDraft, now: Ms): SortSession | null {
  const t = draft.firstTry;
  if (!t || t.predicted === null || t.decision === null) return null;
  const at = t.endedAt ?? now;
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
