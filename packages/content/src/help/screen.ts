/**
 * The words around the people and numbers in index.ts: buttons, the list of pages, and what to say
 * when a device can't call. Kept apart so index.ts stays a plain list to check before a release.
 */
export const helpScreen = {
  /** Beside the title: jumps down to the list, for someone who isn't in an emergency. */
  jump: "Other kinds of help",
  /** Under the title on a computer or tablet, where a Call button would do nothing. */
  noPhone: "Call these from any phone.",
  /** In front of a number that takes both. */
  callOrText: "Call or text",
  /** Opens the rest of the card about danger. */
  sayWhat: "When to call, and what to say",
  /** The other two that never close: someone frightening at home, and typing instead of talking. */
  alsoThere: "Also there, day and night",
  /** Opens the page for people outside the US. */
  usOnly: "US numbers. Not in the US?",
  /** What is behind each row, so the right one is quick to spot. */
  rows: {
    talk: "Day or night, and words to send to family",
    home: "Fire, falls, smoke alarms and poison",
    housing: "Eviction, rent, or a letter from the city",
    person: "Therapists, support groups and more",
    family: "What helps, and help for you",
    animals: "More than you can look after",
  },
  /** The same, for someone who is here for another person. */
  supporterRows: {
    cantWait: "Fire, a blocked door, and who to call for advice",
    talk: "A helpline for families, and 988",
    animals: "More than they can look after",
  },
  copy: "Copy",
  copyThis: (what: string) => `Copy ${what}`,
  copied: "Copied",
  copyFailed: "That didn’t copy. Press and hold it to select it.",
  opensOutside: "Opens in your browser",
};
