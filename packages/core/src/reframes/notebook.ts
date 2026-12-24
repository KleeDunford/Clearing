/**
 * What the person writes to keep: reframes and rules in their own words, and memories ("take a
 * photo and write one sentence"). Saving with an id that exists edits it and keeps its date.
 */
import { list, put, remove } from "../data";
import { journalDateFor } from "../time";
import type { Belief, Change, Data, Id, Memory, Ms, OwnWords } from "../types";

export interface OwnWordsInput {
  /** From `makeId` for a new one. */
  id: Id;
  kind: OwnWords["kind"];
  text: string;
  belief?: Belief | null;
  /** For a new rule: what it is about, from `ruleAbout`. */
  about?: string;
}

/** Adds, or edits when the id is there already. Blank text changes nothing: taking one out is `deleteOwnWords`. */
export function addOwnWords(data: Data, input: OwnWordsInput, now: Ms): Change[] {
  const text = input.text.trim();
  if (!text) return [];
  const before = data.ownWords[input.id];
  return [
    put("ownWords", {
      ...before,
      id: input.id,
      createdAt: before?.createdAt ?? now,
      updatedAt: now,
      kind: input.kind,
      text,
      belief: input.belief === undefined ? (before?.belief ?? null) : input.belief,
      ...(input.about && { about: input.about }),
    }),
  ];
}
export const deleteOwnWords = (data: Data, id: Id): Change[] =>
  data.ownWords[id] ? [remove("ownWords", id)] : [];

/** Newest first. */
export const ownRules = (data: Data): OwnWords[] =>
  list(data, "ownWords")
    .reverse()
    .filter((w) => w.kind === "rule");

/** Their own reframes. The ones for these beliefs come first, then newest first. */
export function ownReframes(data: Data, beliefs: readonly Belief[] = []): OwnWords[] {
  const misses = (w: OwnWords) => (w.belief && beliefs.includes(w.belief) ? 0 : 1);
  return list(data, "ownWords")
    .reverse()
    .filter((w) => w.kind === "reframe")
    .sort((a, b) => misses(a) - misses(b));
}

/**
 * The ones to offer to somebody who is stuck: about what they named, then those they tied to no
 * reason. None they asked not to see again, and not the ones about something else. That holds while
 * they can't say what makes it hard, too: it may be a memory, and "someone could use it" is no help.
 */
export const ownWordsFor = (data: Data, beliefs: readonly Belief[] = []): OwnWords[] =>
  ownReframes(data, beliefs).filter(
    (w) => !w.notAgain && (!w.belief || beliefs.includes(w.belief)),
  );

export interface MemoryInput {
  id: Id;
  item: string;
  sentence: string;
  photoId?: Id | null;
}

/** Adds, or edits when the id is there already. A photo with no words yet is still a memory; nothing at all is not. */
export function addMemory(data: Data, input: MemoryInput, now: Ms): Change[] {
  const before = data.memories[input.id];
  const item = input.item.trim();
  const sentence = input.sentence.trim();
  const photoId = input.photoId === undefined ? (before?.photoId ?? null) : input.photoId;
  if (!item && !sentence && !photoId) return [];
  const memory: Memory = {
    id: input.id,
    createdAt: before?.createdAt ?? now,
    updatedAt: now,
    journalDate: before?.journalDate ?? journalDateFor(now),
    item,
    sentence,
    photoId,
  };
  return [put("memories", memory)];
}
/** The app also removes the photo file: core does not know about files. */
export const deleteMemory = (data: Data, id: Id): Change[] =>
  data.memories[id] ? [remove("memories", id)] : [];

/** Newest first. */
export const listMemories = (data: Data): Memory[] => list(data, "memories").reverse();
