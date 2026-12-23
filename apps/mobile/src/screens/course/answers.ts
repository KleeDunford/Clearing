import type { CardBlock, CourseDay } from "@clearing/content/course";
import { chosenBeliefs, profileOf, roomInFocus } from "@clearing/core";
import type { Data, LessonAnswers } from "@clearing/core";
import { visitKey } from "@clearing/core/share";

export type Answer = LessonAnswers[string];
export type Block<K extends CardBlock["type"]> = Extract<CardBlock, { type: K }>;

/** The kind of the room they are starting with, if this question has it as an answer. */
function firstRoom(data: Data, block: Block<"pick">): Answer | undefined {
  const kind = roomInFocus(data)?.kind;
  return block.options.find((o) => o.value === kind)?.value;
}

/** What the rest of the app already knows, for a question that is copied there. */
function known(data: Data, block: Block<"pick" | "write" | "twoSides">): Answer | null {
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
    case "ownWords.rule":
    case "ownWords.reframe":
      return data.ownWords[`course:${block.id}`]?.text ?? "";
    case "visit":
      return profile.answers[visitKey(block.id)] ?? null;
    // What they said here stays what they said: the app may not have a room or a time like it.
    case "profile.firstRoom":
    case "reminder.time":
    case undefined:
      return null;
  }
}

/**
 * The boxes as they are when a lesson opens: what was answered here before, except that an answer
 * the rest of the app uses is shown as it is now, wherever it was last changed.
 */
export function openingAnswers(data: Data, day: CourseDay): LessonAnswers {
  const answers: LessonAnswers = { ...data.course[day.id]?.answers };
  for (const block of day.cards.flatMap((card) => card.blocks)) {
    if (block.type !== "pick" && block.type !== "write" && block.type !== "twoSides") continue;
    const now = known(data, block);
    if (now !== null) answers[block.id] = now;
    if (block.type === "pick" && block.startsWith === "firstRoom")
      answers[block.id] ??= firstRoom(data, block) ?? "";
  }
  return answers;
}

export const asText = (answer: Answer | undefined) => (typeof answer === "string" ? answer : "");
export const asList = (answer: Answer | undefined) => (Array.isArray(answer) ? answer : []);
