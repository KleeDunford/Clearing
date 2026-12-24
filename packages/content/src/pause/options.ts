/** The words for each value of a choice, so a new value can't be added without its words. */
export type Labels<V extends string> = Record<V, { label: string; detail?: string }>;

/** The same words as a list, in order, ready for `ChoiceList` and `Chips`. */
export function toOptions<V extends string>(labels: Labels<V>) {
  return (Object.keys(labels) as V[]).map((value) => ({ value, ...labels[value] }));
}

/** What the Pause and the Sort session both say about moving, stopping and coming back. */
export const flowWords = {
  next: "Continue",
  skip: "Skip",
  /** Asked when an unfinished one was kept. Each flow has its own title for it. */
  resume: {
    body: "You stopped part of the way through.",
    carryOn: "Continue",
    startOver: "Start over",
  },
  /** Asked when they close one before the end. */
  close: {
    title: "Stop here?",
    body: "If you save it for later, it opens at the same place.",
    keep: "Save it for later",
    leave: "Leave without saving",
    stay: "Continue",
  },
};
