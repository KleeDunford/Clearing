/**
 * Course progress: which lesson comes next, and saving what was answered in it.
 *
 * One lesson opens each morning. A finished lesson stays open for good, and a gap costs nothing:
 * the next lesson waits where it was. Core never imports the course itself, so callers pass the
 * days in; `CourseDay` from the content package fits `Lesson` as it is.
 */
import { applyChanges, patchMain, profileOf, put, remove, settingsOf } from "../data";
import { activeRooms, roomInFocus } from "../rooms";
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
  Route,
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
 * `tomorrow` is the next lesson when one was finished today. `later` is everything after the next
 * one.
 */
export type LessonStatus = "done" | "inProgress" | "open" | "tomorrow" | "later";

/** The first two days are the same for everyone (B11). */
const SHARED_DAYS = 2;

const finished = (data: Data, day: Lesson) => Boolean(data.course[day.id]?.completedAt);

/**
 * Days already started, in the order they were started. Then Days 1 and 2, the day for the biggest
 * sticking point, and the rest. So a roadmap that changes half-way moves only what is still ahead.
 */
export function courseOrder<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
): D[] {
  const mine = days.filter((d) => d.audience === audience).sort((a, b) => a.number - b.number);
  const startedAt = (d: D) => data.course[d.id]?.createdAt ?? Infinity;
  const started = mine
    .filter((d) => data.course[d.id])
    .sort((a, b) => startedAt(a) - startedAt(b) || a.number - b.number);

  const sticking = audience === "me" ? profileOf(data).roadmap[0] : undefined;
  const lead = mine.find((d) => d.number > SHARED_DAYS && d.habit !== null && d.habit === sticking);
  const rank = (d: D) => (d.number <= SHARED_DAYS ? 0 : d === lead ? 1 : 2);
  const ahead = mine
    .filter((d) => !data.course[d.id])
    .sort((a, b) => rank(a) - rank(b) || a.number - b.number);
  return [...started, ...ahead];
}

export function dayStatus(
  data: Data,
  days: readonly Lesson[],
  audience: Audience,
  dayId: Id,
  today: DateKey,
): LessonStatus {
  const progress = data.course[dayId];
  if (progress) return progress.completedAt ? "done" : "inProgress";
  const order = courseOrder(data, days, audience);
  if (order.find((d) => !finished(data, d))?.id !== dayId) return "later";
  const oneToday = order.some((d) => {
    const at = data.course[d.id]?.completedAt;
    return at ? journalDateFor(at) === today : false;
  });
  return oneToday ? "tomorrow" : "open";
}

/** The lesson to offer now, or null when today's is done or the course is finished. */
export function currentLesson<D extends Lesson>(
  data: Data,
  days: readonly D[],
  audience: Audience,
  today: DateKey,
): { day: D; status: "open" | "inProgress" } | null {
  const day = courseOrder(data, days, audience).find((d) => !finished(data, d));
  if (!day) return null;
  const status = dayStatus(data, days, audience, day.id, today);
  return status === "open" || status === "inProgress" ? { day, status } : null;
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

/** Copies the answers in this save. Going through an old day again changes nothing by itself. */
function copyAnswers(data: Data, day: Lesson, answers: LessonAnswers, now: Ms): Change[] {
  const profile = profileOf(data);
  const patch: Partial<Profile> = {};
  const others: Change[] = [];
  for (const block of day.cards.flatMap((c) => c.blocks)) {
    const answer = block.id === undefined ? undefined : answers[block.id];
    if (block.id === undefined || answer === undefined) continue;
    const picked = Array.isArray(answer) ? answer : [String(answer)].filter(Boolean);
    const text = String(answer).trim();
    switch (block.savesTo) {
      case "profile.values": {
        // Values are kept as the words the person saw. What they wrote or picked elsewhere stays.
        const offered = block.options ?? [];
        const own = (patch.values ?? profile.values).filter(
          (v) => !offered.some((o) => o.label === v),
        );
        const chosen = offered.filter((o) => picked.includes(o.value)).map((o) => o.label);
        patch.values = [...own, ...chosen];
        break;
      }
      case "profile.acquires":
        patch.acquires = picked.filter((v) => ROUTES.includes(v)) as Route[];
        break;
      case "beliefs":
        patch.answers = {
          ...(patch.answers ?? profile.answers),
          beliefs: picked.filter((v) => BELIEFS.includes(v)),
        };
        break;
      case "profile.why":
        patch.why = text;
        break;
      case "visit":
        // The page for the next visit has the same questions, by the same ids.
        patch.answers = { ...(patch.answers ?? profile.answers), [visitKey(block.id)]: answer };
        break;
      case "profile.firstRoom": {
        // A kind of room. With none like it on their list, the one they started with stays.
        const room = activeRooms(data).find((r) => r.kind === text);
        if (room && roomInFocus(data)?.kind !== text) patch.firstRoomId = room.id;
        break;
      }
      case "reminder.time": {
        // The time the reminder is offered at. One that is on already keeps the time they gave it.
        const { reminder } = settingsOf(data);
        const time = LOOK_BACK_AT[text];
        if (time && !reminder.on)
          others.push(patchMain(data, "settings", { reminder: { ...reminder, time } }, now));
        break;
      }
      case "ownWords.rule":
      case "ownWords.reframe":
        others.push(...ownWords(data, block.id, block.savesTo, text, now));
        break;
    }
  }
  return Object.keys(patch).length ? [patchMain(data, "profile", patch, now), ...others] : others;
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
