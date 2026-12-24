import { journalDateFor, keptThoughts, listMemories, notesSoFar, ownRules } from "@clearing/core";
import type { Data, KeptThought, Memory, OwnWords, ThankYou } from "@clearing/core";
import { isVisitor } from "@/screens/glade/art/characters";
import { now } from "@/services/clock";

/** The four parts of the notebook, in the order they come. The names are those in the words. */
export const PARTS = ["memories", "reframe", "rule", "thankYous"] as const;
export type Part = (typeof PARTS)[number];
/** The parts they write themselves. The notes come from the clearing. */
export type OwnPart = Exclude<Part, "thankYous">;

export const isPart = (value: unknown): value is Part => PARTS.includes(value as Part);

export interface Notebook {
  memories: Memory[];
  /** Written here, or kept from an evening. */
  reframe: KeptThought[];
  rule: OwnWords[];
  thankYous: ThankYou[];
}

/** Everything in it, newest first. */
export const notebookOf = (data: Data): Notebook => ({
  memories: listMemories(data),
  reframe: keptThoughts(data),
  rule: ownRules(data),
  // A note from a visitor this version of the app doesn't know has no name to put under it.
  thankYous: notesSoFar(data, journalDateFor(now())).filter((note) => isVisitor(note.visitorId)),
});

export const pageOf = (part: Part) => `/notebook/${part}` as const;
export const entryOf = (part: OwnPart, id: string) => `${pageOf(part)}?entry=${id}` as const;
