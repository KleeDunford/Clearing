/**
 * Saving a lesson, and copying what was answered in it to where the rest of the app reads it. Which
 * lesson comes next, and why, is in ./next.
 *
 * Core never imports the course itself, so callers pass the days in; `CourseDay` from the content
 * package fits `Lesson` as it is.
 */
import { applyChanges, makeId, patchMain, profileOf, put, remove, settingsOf } from "../data";
import { activeRooms, addRoom, editRoom, ratingsOf, roomInFocus, ROOM_KINDS } from "../rooms";
import { sayInLesson } from "../safety";
import { saveVisitAnswer } from "../share/visit";
import type {
  Audience,
  Belief,
  Change,
  CourseProgress,
  Data,
  HabitKey,
  Id,
  Ms,
  OwnWords,
  Profile,
  Room,
  RoomKind,
  Route,
} from "../types";
import type { LessonMoment } from "./again";
import type { CardNeeds } from "./cards";

export * from "./again";
export * from "./cards";
export * from "./next";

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
  cards: readonly LessonCard[];
}
export interface LessonCard {
  id: string;
  blocks: readonly LessonBlock[];
  /** An answer it speaks to. Without that, it isn't there: see `cardsFor`. */
  needs?: CardNeeds;
  /** What it goes with, once the lessons are read: see `pageAgain`. */
  goesWith?: LessonMoment;
}
export type LessonAnswers = CourseProgress["answers"];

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
  "deal",
  "repair",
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
        save(saveVisitAnswer(after, block.id, answer, now));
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
      case "safety.alarms":
        save(sayInLesson(after, block.savesTo, text, now));
        break;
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
