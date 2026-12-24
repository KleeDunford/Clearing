import type { CardBlock, CourseDay } from "@clearing/content/course";
import { chosenBeliefs, profileOf, roomInFocus, saidInLesson } from "@clearing/core";
import type { Data, LessonAnswers } from "@clearing/core";
import { visitKey } from "@clearing/core/share";

export type Answer = LessonAnswers[string];
export type Block<K extends CardBlock["type"]> = Extract<CardBlock, { type: K }>;

/** What the rest of the app already knows, for a question that is copied there. */
function known(
  data: Data,
  block: Block<"pick" | "write" | "twoSides">,
  said: Answer | undefined,
): Answer | null {
  const profile = profileOf(data);
  switch (block.savesTo) {
    case "profile.why":
      return profile.why;
    case "profile.acquires":
      return profile.acquires;
    case "beliefs":
      return chosenBeliefs(data);
    case "profile.values": {
      const offered = "options" in block ? block.options : [];
      return offered.filter((o) => profile.values.includes(o.label)).map((o) => o.value);
    }
    case "profile.firstRoom":
      return roomInFocus(data)?.id ?? null;
    case "room.purpose":
      return roomInFocus(data)?.purpose ?? "";
    case "safety.paths":
    case "safety.alarms":
      return saidInLesson(data, block.savesTo, asText(said));
    case "ownWords.rule":
    case "ownWords.reframe":
      return data.ownWords[`course:${block.id}`]?.text ?? "";
    case "visit":
      return profile.answers[visitKey(block.id)] ?? null;
    // What they said here stays what they said: the app may not have a time like it.
    case "reminder.time":
    case undefined:
      return null;
  }
}

/** Questions the app could answer itself, each with what it would say. */
export type Told = ReadonlyMap<string, Answer>;

/**
 * A lesson as it opens: what was answered here before, except that an answer the rest of the app
 * uses is shown as it is now, wherever it was last changed. `told` has the questions the app could
 * answer itself, so that a lesson asks "Still this one?" and doesn't start from nothing.
 */
export function opening(data: Data, day: CourseDay): { answers: LessonAnswers; told: Told } {
  const answers: LessonAnswers = { ...data.course[day.id]?.answers };
  const told = new Map<string, Answer>();
  for (const block of day.cards.flatMap((card) => card.blocks)) {
    if (block.type !== "pick" && block.type !== "write" && block.type !== "twoSides") continue;
    const now = known(data, block, answers[block.id]);
    // How something is at home today is asked anew: the last answer is said, and not filled in.
    if (block.type === "pick" && block.last) {
      delete answers[block.id];
      if (now !== null) told.set(block.id, now);
      continue;
    }
    if (now === null) continue;
    answers[block.id] = now;
    if (Array.isArray(now) ? now.length : now) told.set(block.id, now);
  }
  return { answers, told };
}

export const asText = (answer: Answer | undefined) => (typeof answer === "string" ? answer : "");
export const asList = (answer: Answer | undefined) => (Array.isArray(answer) ? answer : []);
