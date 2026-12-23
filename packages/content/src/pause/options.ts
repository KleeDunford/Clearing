/** The words for each value of a choice, so a new value can't be added without its words. */
export type Labels<V extends string> = Record<V, { label: string; detail?: string }>;

/** The same words as a list, in order, ready for `ChoiceList` and `Chips`. */
export function toOptions<V extends string>(labels: Labels<V>) {
  return (Object.keys(labels) as V[]).map((value) => ({ value, ...labels[value] }));
}
