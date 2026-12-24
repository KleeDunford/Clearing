/**
 * The first run: what Clearing is, what they would like to be able to do at home, one small thing
 * to try, a room, and the way out. All of it can be skipped (P1). It asks about them before it asks
 * for a thing. Everything else waits for the days after: see later.ts. Stopping half-way keeps every
 * answer, and the app opens on Today from then on.
 *
 * Whoever says that they have a letter is asked who it is from and for its day, and then only about
 * the way out (E17). Whoever comes for somebody else is asked whether they live together (E19).
 */
import { applyChanges, makeId, patchMain, profileOf, put, safetyOf } from "../data";
import { rewardPractice } from "../glade";
import { answerSafety, saveLetter } from "../safety";
import { sayLiveTogether } from "../share/parts";
import { journalDateFor } from "../time";
import type {
  Audience,
  Change,
  Data,
  DateKey,
  LetterFrom,
  Ms,
  Profile,
  Rating10,
  Room,
  SafetyAnswer,
  SafetyItem,
  SortSession,
} from "../types";
import { HABITS, openSafetyProblems } from "./habits";
import { safeFirst } from "./later";

export type OnrampStep =
  | "who"
  /** For whoever comes for somebody else. */
  | "together"
  | "about"
  | "hope"
  /** Who their letter is from, and its day. */
  | "letter"
  /** One small thing within reach: pick it and guess, decide and say how it feels, and see. */
  | "tryThing"
  | "tryDecide"
  | "tryResult"
  | "room"
  | "safety";

/** The one question about safety on the first evening: the way from the bed to a door, and out. */
export const FIRST_SAFETY_ITEM = "paths" satisfies SafetyItem;

/** "One small thing within reach": guess how it will feel, decide, then rate how it felt. */
export interface FirstTry {
  /** What the record goes by. Nobody is asked to name it. */
  thing: string;
  predicted: Rating10 | null;
  decision: "keep" | "letGo" | "maybe" | null;
  end: Rating10 | null;
  startedAt: Ms;
  endedAt: Ms | null;
}

/** What they say about their letter. `has`: whether there is a day in it. */
export interface LetterSaid {
  from: LetterFrom | null;
  has: "yes" | "no" | null;
  day: DateKey | null;
}

export interface OnrampDraft {
  step: OnrampStep;
  audience: Audience | null;
  /** Whether they live with the person they care about. */
  together?: "yes" | "no" | null;
  /** They came because of a letter, or an inspection. It stands in place of a hope. */
  hasLetter?: boolean;
  /** What they said about it. It stays when they try another answer first. */
  letter?: LetterSaid;
  /** Picked sentences, as shown. What they wrote themselves goes in `why`. */
  values: string[];
  why: string;
  /** What they wrote before they picked one of ours instead, to pick again. */
  own?: string;
  room: Pick<Room, "kind" | "name" | "purpose"> | null;
  /** Can they walk from their bed to a door and out? */
  safety: SafetyAnswer | null;
  /** Null until they guess. */
  firstTry: FirstTry | null;
  /**
   * The steps they skipped, with "tryThing" for the whole of the small try. What was said there is
   * still on the page when they go back, and it doesn't count unless they go on with it.
   */
  skipped?: readonly OnrampStep[];
}

export const newOnramp = (): OnrampDraft => ({
  step: "who",
  audience: null,
  values: [],
  why: "",
  room: null,
  safety: null,
  firstTry: null,
});

/** Every screen there can be, on each of the three ways through. */
const ALL: readonly OnrampStep[] = [
  "who",
  "about",
  "hope",
  "tryThing",
  "tryDecide",
  "tryResult",
  "room",
  "safety",
];
/** No glass and no room for somebody with a letter: they came for one thing. */
const WITH_LETTER: readonly OnrampStep[] = ["who", "about", "hope", "letter", "safety"];
const FOR_SUPPORTER: readonly OnrampStep[] = ["who", "together", "about"];

const isSkipped = ({ skipped = [] }: OnrampDraft, step: OnrampStep) => skipped.includes(step);
const cameWithLetter = (draft: OnrampDraft) => !!draft.hasLetter && !isSkipped(draft, "hope");
const wayThrough = (draft: OnrampDraft) =>
  draft.audience === "supporter" ? FOR_SUPPORTER : cameWithLetter(draft) ? WITH_LETTER : ALL;

/** The screens this person will see. It grows as they answer, so ask again after each change. */
export function stepsFor(draft: OnrampDraft): readonly OnrampStep[] {
  if (draft.audience === "supporter") return FOR_SUPPORTER;
  if (cameWithLetter(draft)) return WITH_LETTER;
  const trying = draft.firstTry !== null && !isSkipped(draft, "tryThing");
  return ALL.filter((step) => {
    if (step === "tryDecide") return trying;
    if (step === "tryResult") return trying && firstTryResult(draft) !== null;
    return true;
  });
}

/**
 * "Step 3 of 7". The very first screen isn't counted, and the total is the longest way through, so
 * it never grows. With a letter it is shorter.
 */
export function onrampProgress(draft: OnrampDraft): { at: number; of: number } {
  const steps = wayThrough(draft);
  return { at: Math.max(1, steps.indexOf(draft.step)), of: steps.length - 1 };
}

/** Whether there is an answer to go on with. Where there isn't, there is Skip. */
export function canContinue(draft: OnrampDraft): boolean {
  switch (draft.step) {
    case "who":
      return draft.audience !== null;
    case "tryThing":
      return draft.firstTry?.predicted != null;
    case "tryDecide":
      return draft.firstTry?.decision != null;
    case "together":
      return draft.together != null;
    case "hope":
      return !!draft.hasLetter || draft.values.length > 0 || draft.why.trim() !== "";
    case "letter":
      return !!draft.letter?.from && (draft.letter.has !== "yes" || draft.letter.day !== null);
    case "room":
      return draft.room !== null;
    case "safety":
      return draft.safety !== null;
    default:
      return true;
  }
}

/** Every question can be skipped but the first. The other steps ask nothing: Continue is enough. */
const NO_SKIP: readonly OnrampStep[] = ["who", "about", "tryResult"];
export const canSkip = (step: OnrampStep) => !NO_SKIP.includes(step);

export function isLastOnrampStep(draft: OnrampDraft): boolean {
  return stepsFor(draft).at(-1) === draft.step;
}

function move(draft: OnrampDraft, by: -1 | 1): OnrampDraft {
  const steps = stepsFor(draft);
  return { ...draft, step: steps[steps.indexOf(draft.step) + by] ?? draft.step };
}
/** Leaving the small try at any point leaves all of it. */
const skipName = (step: OnrampStep) => (step === "tryDecide" ? "tryThing" : step);
const withoutSkip = (draft: OnrampDraft) =>
  (draft.skipped ?? []).filter((step) => step !== skipName(draft.step));

export const onrampNext = (draft: OnrampDraft) =>
  move({ ...draft, skipped: withoutSkip(draft) }, 1);
export const onrampBack = (draft: OnrampDraft) => move(draft, -1);

/** Goes on without this step's answer. It is still there if they come back to it. */
export function onrampSkip(draft: OnrampDraft): OnrampDraft {
  if (!canSkip(draft.step)) return draft;
  const step = skipName(draft.step);
  return move({ ...draft, step, skipped: [...withoutSkip(draft), step] }, 1);
}

/** What counts: what they said, without the steps they skipped after all. */
function whatCounts(draft: OnrampDraft): OnrampDraft {
  return {
    ...draft,
    ...(isSkipped(draft, "hope") || draft.hasLetter ? { values: [], why: "" } : null),
    ...(cameWithLetter(draft) ? { firstTry: null, room: null } : { hasLetter: false }),
    ...(isSkipped(draft, "tryThing") ? { firstTry: null } : null),
    ...(isSkipped(draft, "room") ? { room: null } : null),
    ...(isSkipped(draft, "safety") ? { safety: null } : null),
  };
}

/** How the small try went against the guess: the person's first piece of their own evidence. */
export function firstTryResult(draft: OnrampDraft): "easier" | "same" | "harder" | null {
  const t = draft.firstTry;
  if (!t || t.decision === null || t.predicted === null || t.end === null) return null;
  return t.end < t.predicted ? "easier" : t.end > t.predicted ? "harder" : "same";
}

/* ------------------------------------------------------------------ saving */

const DRAFT_KEY = "onrampDraft";

/** Keeps the draft with the profile, so closing the app half-way loses nothing. */
export function keepOnramp(data: Data, draft: OnrampDraft, now: Ms): Change[] {
  const answers = { ...profileOf(data).answers, [DRAFT_KEY]: JSON.stringify(draft) };
  return [patchMain(data, "profile", { answers }, now)];
}

/** The answers of a welcome that is over: without the draft of one. */
export const withoutOnramp = ({ [DRAFT_KEY]: _draft, ...answers }: Profile["answers"]) => answers;

/** Whether it was begun and never finished. */
export const onrampStarted = (data: Data) => DRAFT_KEY in profileOf(data).answers;

/** The kept draft, or a new one. */
export function openOnramp(data: Data): OnrampDraft {
  const fresh = newOnramp();
  const kept = profileOf(data).answers[DRAFT_KEY];
  if (typeof kept !== "string") return fresh;
  try {
    const draft: OnrampDraft = { ...fresh, ...JSON.parse(kept) };
    return stepsFor(draft).includes(draft.step) ? draft : { ...draft, step: "who" };
  } catch {
    return fresh;
  }
}

/** They don't want to finish it. What they have said so far is saved already. */
export function dropOnramp(data: Data, now: Ms): Change[] {
  if (!onrampStarted(data)) return [];
  const { [DRAFT_KEY]: _draft, ...answers } = profileOf(data).answers;
  return [patchMain(data, "profile", { answers }, now)];
}

/**
 * "Stop for now", or straight to something they need this minute. What they have said counts, the
 * app opens on Today from then on, and the draft stays so that they can finish it another time.
 */
export function stopOnramp(data: Data, draft: OnrampDraft, now: Ms): Change[] {
  const saved = finishOnramp(data, draft, now);
  if (draft.audience === "supporter") return saved;
  return [...saved, ...keepOnramp(applyChanges(data, saved), draft, now)];
}

/**
 * Turns the draft into the profile, the first room, the safety answer and the small try as a real
 * practice session. Safe to run twice: it edits what it made the first time.
 */
export function finishOnramp(data: Data, said: OnrampDraft, now: Ms): Change[] {
  const draft = whatCounts(said);
  const profile = profileOf(data);
  const { [DRAFT_KEY]: _draft, ...answers } = profile.answers;
  // The first screen says nothing about what Clearing is, so leaving from there doesn't count.
  const acknowledgedAt = profile.acknowledgedAt ?? (draft.audience ? now : null);
  if (draft.audience === "supporter") {
    const onrampDoneAt = profile.onrampDoneAt ?? now;
    const patch = { audience: "supporter", answers, acknowledgedAt, onrampDoneAt } as const;
    const changes = [patchMain(data, "profile", patch, now)];
    // Today asks for whoever left before it.
    if (!draft.together && !isSkipped(draft, "together")) return changes;
    const together = isSkipped(draft, "together") ? "skipped" : draft.together;
    const saved = applyChanges(data, changes);
    return [...changes, ...sayLiveTogether(saved, together ?? "skipped", now)];
  }

  // Someone may go through this again later. What they skip then keeps its earlier answer.
  const values = draft.values.length ? draft.values : profile.values;
  // One they have taken away stays away: `profile.values` can still hold others from a lesson.
  const why = draft.why.trim() || profile.why || (draft.values[0] ?? "");
  const room = firstRoom(data, draft, now);
  const safety: Change[] = withLetter(data, draft, now);
  if (draft.safety && draft.safety !== safetyOf(data).answers[FIRST_SAFETY_ITEM])
    safety.push(...answerSafety(applyChanges(data, safety), FIRST_SAFETY_ITEM, draft.safety, now));
  const problem = openSafetyProblems(applyChanges(data, safety)).length > 0;
  const order = profile.roadmap.length ? profile.roadmap : HABITS;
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
        answers,
        roadmap: problem ? safeFirst(order) : [...order],
        firstRoomId: room?.id ?? profile.firstRoomId,
      },
      now,
    ),
    ...safety,
  ];
  if (room) changes.push(put("rooms", room));
  const session = firstTrySession(draft, now);
  if (!session || data.sorts[session.id]) return changes;
  changes.push(put("sorts", session));
  return [...changes, ...rewardPractice(applyChanges(data, changes), now)];
}

/** Their letter, or that there is one, for whoever said no more about it. */
function withLetter(data: Data, draft: OnrampDraft, now: Ms): Change[] {
  if (!draft.hasLetter) return [];
  const { from = null, has, day } = draft.letter ?? {};
  if (from && !isSkipped(draft, "letter") && canContinue({ ...draft, step: "letter" }))
    return saveLetter(data, { from, day: has === "yes" ? (day ?? null) : null }, now);
  return safetyOf(data).answers.housing === "problem"
    ? []
    : answerSafety(data, "housing", "problem", now);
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
  if (!t || t.decision === null) return null;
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
