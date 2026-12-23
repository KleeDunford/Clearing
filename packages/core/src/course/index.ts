/**
 * Course progress: which lesson to suggest today, why that one, and saving what was answered in it.
 *
 * Any lesson can be read at any time. One a day is suggested, for the habit the person is on, and a
 * gap costs nothing: the next one waits where it was. Core never imports the course itself, so
 * callers pass the days in; `CourseDay` from the content package fits `Lesson` as it is.
 */
import {
  applyChanges,
  makeId,
  patchMain,
  profileOf,
  put,
  remove,
  safetyOf,
  settingsOf,
} from "../data";
import { roadmapOf } from "../roadmap/habits";
import type { RoadmapReason } from "../roadmap/habits";
import { activeRooms, addRoom, editRoom, ratingsOf, roomInFocus, ROOM_KINDS } from "../rooms";
import { answerSafety } from "../safety";
import { visitKey } from "../share/visit";
import { journalDateFor } from "../time";
import type {
  Audience,
  Belief,
  Change,
  CourseProgress,
  Data,
  DateKey,
  HabitKey,
  Id,
  Ms,
  OwnWords,
  Profile,
  Room,
  RoomKind,
  Route,
  SafetyAnswer,
  SafetyItem,
} from "../types";

/** The parts of a course card these rules read. */
export interface LessonBlock {
  type: string;
  id?: string;
  savesTo?: string;
  options?: readonly { value: string; label: string }[];
}
export interface Lesson {
  id: string;
  audience: Audience;
  number: number;
  habit: HabitKey | null;
  cards: readonly { id: string; blocks: readonly LessonBlock[] }[];
}
export type LessonAnswers = CourseProgress["answers"];

/**
 * Where a lesson stands. None of these closes it. `open` is the one suggested today, `tomorrow` the
 * next one when a lesson was finished today, and `later` any other that hasn't been read.
 */
export type LessonStatus = "done" | "inProgress" | "open" | "tomorrow" | "later";

/** Why a lesson is suggested. The words are in content/learn. */
export type LessonReason =
  /** Everyone starts with this one. */
  | { kind: "first" }
  /** They stopped partway. */
  | { kind: "started" }
  /** It teaches the habit they are on, or one they said something about. */
  | { kind: "habit"; habit: HabitKey; said: RoadmapReason }
  /** They said things come in free, or found. */
  | { kind: "comesIn" }
  | { kind: "next" };

/** What nobody has to pay for comes in without a decision, so that lesson can't wait (F4). */
const NO_PRICE: readonly Route[] = ["free", "found"];

const finished = (data: Data, day: Lesson) => Boolean(data.course[day.id]?.completedAt);
const comesInFree = (data: Data) => profileOf(data).acquires.some((r) => NO_PRICE.includes(r));

/** The first habit on the roadmap that hasn't settled. */
function habitInFocus(data: Data): HabitKey | undefined {
  const { roadmap, settled } = profileOf(data);
  return roadmap.find((habit) => !settled?.includes(habit));
}

/** The one they stopped in, as long as they haven't finished another since. */
function stoppedIn<D extends Lesson>(data: Data, mine: readonly D[]): D | undefined {
  const since = Math.max(0, ...mine.map((d) => data.course[d.id]?.completedAt ?? 0));
  const at = (d: D) => data.course[d.id]!.updatedAt;
  return mine
    .filter((d) => data.course[d.id] && !finished(data, d) && at(d) > since)
    .sort((a, b) => at(b) - at(a))[0];
}

/**
 * The lessons in the order they were finished, then the one they stopped in, then the order to
 * suggest the rest: the first lesson, the one for the habit they are on, the one about bringing
 * less in if things come in free, and then as numbered. So a roadmap that changes halfway moves
 * only what is still ahead.
 */
export function courseOrder<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
): D[] {
  const mine = days.filter((d) => d.audience === audience).sort((a, b) => a.number - b.number);
  const doneAt = (d: D) => data.course[d.id]?.completedAt ?? 0;
  const done = mine
    .filter((d) => finished(data, d))
    .sort((a, b) => doneAt(a) - doneAt(b) || a.number - b.number);

  const stopped = stoppedIn(data, mine);
  const teaches = (habit?: HabitKey) => mine.find((d) => d.habit !== null && d.habit === habit);
  const focus = audience === "me" ? teaches(habitInFocus(data)) : undefined;
  const free = audience === "me" && comesInFree(data) ? teaches("pause") : undefined;
  const rank = (d: D) => {
    if (d === stopped) return 0;
    if (d.number === 1) return 1;
    return d === focus ? 2 : d === free ? 3 : 4;
  };
  const ahead = mine
    .filter((d) => !finished(data, d))
    .sort((a, b) => rank(a) - rank(b) || a.number - b.number);
  return [...done, ...ahead];
}

const finishedOn = (data: Data, days: readonly Lesson[], today: DateKey) =>
  days.some((d) => {
    const at = data.course[d.id]?.completedAt;
    return at ? journalDateFor(at) === today : false;
  });

export function dayStatus(
  data: Data,
  days: readonly Lesson[],
  audience: Audience,
  dayId: Id,
  today: DateKey,
): LessonStatus {
  const progress = data.course[dayId];
  if (progress) return progress.completedAt ? "done" : "inProgress";
  if (nextLesson(data, days, audience)?.day.id !== dayId) return "later";
  const mine = days.filter((d) => d.audience === audience);
  return finishedOn(data, mine, today) ? "tomorrow" : "open";
}

/** The next lesson to suggest and why, whichever day that is for. Null when all are read. */
export function nextLesson<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
): { day: D; reason: LessonReason } | null {
  const day = courseOrder(data, days, audience).find((d) => !finished(data, d));
  return day ? { day, reason: reasonFor(data, day) } : null;
}

function reasonFor(data: Data, day: Lesson): LessonReason {
  if (data.course[day.id]) return { kind: "started" };
  if (day.number === 1) return { kind: "first" };
  if (day.audience !== "me" || day.habit === null) return { kind: "next" };
  const said = roadmapOf(data).find((step) => step.habit === day.habit)?.reason ?? "next";
  if (said === "next" && day.habit === "pause" && comesInFree(data)) return { kind: "comesIn" };
  if (said !== "next" || day.habit === habitInFocus(data))
    return { kind: "habit", habit: day.habit, said };
  return { kind: "next" };
}

/** The lesson to suggest now, or null when one was finished today or all of them are read. */
export function currentLesson<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
  today: DateKey,
): { day: D; status: "open" | "inProgress"; reason: LessonReason } | null {
  const next = nextLesson(data, days, audience);
  if (!next) return null;
  const mine = days.filter((d) => d.audience === audience);
  // One a day is enough to suggest, unless they went on to another by themselves.
  if (finishedOn(data, mine, today) && stoppedIn(data, mine) !== next.day) return null;
  return { ...next, status: data.course[next.day.id] ? "inProgress" : "open" };
}

/* ------------------------------------------------------------------ saving */

/**
 * Saves answers. `cardIndex` is the card to come back to, so the main button passes the next one.
 * `answers` holds what they changed and nothing else: a box they left alone is left out, and an
 * empty one was emptied by them. Those marked `savesTo` are copied to where the rest of the app
 * reads them.
 */
export function saveCard(
  data: Data,
  day: Lesson,
  cardIndex: number,
  answers: LessonAnswers,
  now: Ms,
): Change[] {
  const old = data.course[day.id];
  const index = Math.max(0, Math.min(cardIndex, day.cards.length - 1));
  return [
    put("course", {
      id: day.id,
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
      cardIndex: index,
      furthest: Math.max(old?.furthest ?? 0, index),
      answers: { ...old?.answers, ...answers },
      completedAt: old?.completedAt ?? null,
    }),
    ...copyAnswers(data, day, answers, now),
  ];
}

/** Saves the last card and marks the day done. Opening it again starts from the first card. */
export function finishDay(data: Data, day: Lesson, answers: LessonAnswers, now: Ms): Change[] {
  const changes = saveCard(data, day, day.cards.length - 1, answers, now);
  const saved = applyChanges(data, changes).course[day.id]!;
  return [
    ...changes,
    put("course", { ...saved, cardIndex: 0, completedAt: saved.completedAt ?? now }),
  ];
}

const ROUTES: readonly string[] = ["bought", "free", "gift", "found"] satisfies Route[];
const BELIEFS: readonly string[] = [
  "emotional",
  "memory",
  "control",
  "responsibility",
] satisfies Belief[];

/** The beliefs they said sound like them on the course. Kept with the profile's answers. */
export function chosenBeliefs(data: Data): Belief[] {
  const saved = profileOf(data).answers.beliefs;
  return Array.isArray(saved) ? (saved.filter((b) => BELIEFS.includes(b)) as Belief[]) : [];
}

/** "When could you look back?" as a time on the clock. Guesses: they can change it in Reminders. */
const LOOK_BACK_AT: Readonly<Record<string, string>> = {
  dinner: "19:00",
  tv: "21:00",
  bed: "22:00",
};

/** What an answer in a lesson says about something on the safety list. The others say nothing. */
const ON_THE_LIST: Record<string, { item: SafetyItem; says: Record<string, SafetyAnswer> }> = {
  "safety.paths": { item: "paths", says: { clear: "ok", tight: "unsure", blocked: "problem" } },
  "safety.alarms": { item: "alarms", says: { work: "ok", reach: "unsure", silent: "problem" } },
};

/** The answer that says what the safety list says now, or null when it says nothing certain. */
export function answerFromSafety(data: Data, savesTo: string): string | null {
  const found = ON_THE_LIST[savesTo];
  const now = found && safetyOf(data).answers[found.item];
  if (!found || (now !== "ok" && now !== "problem")) return null;
  return Object.keys(found.says).find((value) => found.says[value] === now) ?? null;
}

/**
 * The thing on the safety list that is still down as a problem, when the answer they gave says it
 * is fine. A lesson then offers to mark it as fixed: that is theirs to say.
 */
export function maybeFixed(data: Data, savesTo: string, answer: string): SafetyItem | null {
  const found = ON_THE_LIST[savesTo];
  if (!found || found.says[answer] !== "ok") return null;
  return safetyOf(data).answers[found.item] === "problem" ? found.item : null;
}

/** Copies the answers in this save. Going through an old day again changes nothing by itself. */
function copyAnswers(data: Data, day: Lesson, answers: LessonAnswers, now: Ms): Change[] {
  const all: Change[] = [];
  let after = data;
  const save = (changes: Change[]) => {
    all.push(...changes);
    after = applyChanges(after, changes);
  };
  const profile = (patch: Partial<Profile>) => save([patchMain(after, "profile", patch, now)]);
  for (const block of day.cards.flatMap((c) => c.blocks)) {
    const answer = block.id === undefined ? undefined : answers[block.id];
    if (block.id === undefined || answer === undefined) continue;
    const picked = Array.isArray(answer) ? answer : [String(answer)].filter(Boolean);
    const text = String(answer).trim();
    switch (block.savesTo) {
      case "profile.values": {
        // Values are kept as the words the person saw. What they wrote or picked elsewhere stays.
        const offered = block.options ?? [];
        const own = profileOf(after).values.filter((v) => !offered.some((o) => o.label === v));
        const chosen = offered.filter((o) => picked.includes(o.value)).map((o) => o.label);
        profile({ values: [...own, ...chosen] });
        break;
      }
      case "profile.acquires":
        profile({ acquires: picked.filter((v) => ROUTES.includes(v)) as Route[] });
        break;
      case "beliefs": {
        const beliefs = picked.filter((v) => BELIEFS.includes(v));
        profile({ answers: { ...profileOf(after).answers, beliefs } });
        break;
      }
      case "profile.why":
        profile({ why: text });
        break;
      case "visit":
        // The page for the next visit has the same questions, by the same ids.
        profile({ answers: { ...profileOf(after).answers, [visitKey(block.id)]: answer } });
        break;
      case "profile.firstRoom":
        save(startWith(after, text, block.options ?? [], now));
        break;
      case "room.purpose": {
        const room = roomInFocus(after);
        if (room) save(editRoom(after, room.id, { purpose: text }, now));
        break;
      }
      case "safety.paths":
      case "safety.alarms": {
        const { item, says } = ON_THE_LIST[block.savesTo]!;
        const before = safetyOf(after).answers[item];
        const said = says[text];
        // A problem stays on the list until they say it is fixed: see `maybeFixed`.
        if (said && said !== before && before !== "problem")
          save(answerSafety(after, item, said, now));
        break;
      }
      case "reminder.time": {
        // The time the reminder is offered at. One that is on already keeps the time they gave it.
        const { reminder } = settingsOf(after);
        const time = LOOK_BACK_AT[text];
        if (time && !reminder.on)
          save([patchMain(after, "settings", { reminder: { ...reminder, time } }, now)]);
        break;
      }
      case "ownWords.rule":
      case "ownWords.reframe":
        save(ownWords(after, block.id, block.savesTo, text, now));
        break;
    }
  }
  return all;
}

/** The room a lesson added. */
const NEW_ROOM = "course:room";

/** True while nothing has been done in it: another answer then changes it, or takes it away. */
function stillBlank(data: Data, room: Room): boolean {
  if (room.id !== NEW_ROOM) return false;
  return !room.purpose && !room.steps.length && !ratingsOf(data, room.id).length;
}

/** Their own rooms, to offer by name when a lesson asks which one. */
export const roomsToOffer = (data: Data): Room[] =>
  activeRooms(data).filter((room) => !stillBlank(data, room));

/**
 * The room to start with: one of theirs, or a kind of room, which is added if there is none like
 * it. Picking again changes the room that was added, so a slip of the finger leaves nothing behind.
 */
function startWith(
  data: Data,
  picked: string,
  options: readonly { value: string; label: string }[],
  now: Ms,
): Change[] {
  const rooms = activeRooms(data);
  const added = rooms.find((r) => r.id === NEW_ROOM);
  const blank = added && stillBlank(data, added);
  const mine =
    rooms.find((r) => r.id === picked) ??
    rooms.find((r) => r.kind === picked && !(blank && r === added));
  const focus = (id: Id | null) => patchMain(data, "profile", { firstRoomId: id }, now);
  if (mine) {
    if (roomInFocus(data)?.id === mine.id) return [];
    return blank && mine !== added ? [remove("rooms", NEW_ROOM), focus(mine.id)] : [focus(mine.id)];
  }
  const kind = ROOM_KINDS.find((k): k is RoomKind => k === picked);
  if (!kind) return blank ? [remove("rooms", NEW_ROOM), focus(null)] : [];
  const name = options.find((o) => o.value === kind)?.label ?? kind;
  if (blank) return added.kind === kind ? [] : editRoom(data, NEW_ROOM, { kind, name }, now);
  const id = data.rooms[NEW_ROOM] ? makeId(now, `lesson:${kind}`) : NEW_ROOM;
  return [...addRoom(data, { id, kind, name, purpose: "" }, now), focus(id)];
}

/** One record per question, so writing again edits it and clearing the box takes it away. */
function ownWords(
  data: Data,
  blockId: Id,
  savesTo: "ownWords.rule" | "ownWords.reframe",
  text: string,
  now: Ms,
): Change[] {
  const id = `course:${blockId}`;
  const old: OwnWords | undefined = data.ownWords[id];
  if (!text) return old ? [remove("ownWords", id)] : [];
  const kind = savesTo === "ownWords.rule" ? "rule" : "reframe";
  return [
    put("ownWords", {
      id,
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
      kind,
      text,
      belief: old?.belief ?? null,
    }),
  ];
}
