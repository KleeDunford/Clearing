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
    talk: "Day or night, and a message to send",
    cleared: "Who to talk to, words to send, and legal help",
    home: "Fire, falls, smoke alarms and poison",
    housing: "Eviction or rent",
    person: "To carry, drive or fix, or to talk to",
    therapist: "Trained to help with letting go",
    money: "A credit counselor to go through it with you",
    shopping: "Groups, and who to ask",
    family: "What helps, and help for you",
    animals: "More than you can look after",
  },
  /** The same, for someone who is here for another person. */
  supporterRows: {
    cantWait: "Who to call, and what happens then",
    far: "The number to have before you need it",
    talk: "A helpline for families, and 988",
    person: "Services near them",
    animals: "More than they can look after",
  },
  /** On the card about danger, for someone who may not be in the same town. */
  notThere: {
    text: "Not there with them? 911 rings where you are. Call the police in their town.",
    save: "Save their number now",
    call: (number: string) => `Call ${number}`,
  },
  /** The numbers they keep for it. Nothing is looked up for them. */
  town: {
    title: "Numbers for their town",
    police: "Police where they live",
    fire: "Fire department where they live",
    fireNote: "The everyday number, for advice.",
    placeholder: "518-555-0100",
    short: "That looks short. Use the full number, with its area code. 911 won’t reach their town.",
    save: "Save the numbers",
    saved: "Saved. The police number is on the first page of Help too.",
    change: "Change the numbers",
  },
  /** Beside a line that has hours. */
  closed: (when: string) => `Closed now. Opens ${when}.`,
  /** "today at 10 am", and "Monday at 10 am" for any other day. */
  opens: (day: string | null, hour: string, local: boolean) =>
    `${day ?? "today"} at ${hour}${local ? ", your time" : ""}`,
  /** Somebody whose name they wrote down in a lesson, first under "Someone you know". */
  someone: {
    title: "Someone you know",
    /** The one they can talk to, from the last lesson for somebody who helps. In both parts. */
    call: {
      today: "Today could be a good day to call.",
      tonight: "Tonight could be a good night to call.",
      tomorrow: "Tomorrow could be a good day to call.",
    },
    /** The one who could help, from the lesson about support. */
    wrote: "You wrote this down in a lesson.",
    message: {
      title: "“Rough night. Could you call me tomorrow?”",
      detail: "Ready to send",
      route: "/share?say=badNight",
    },
  },
  copy: "Copy",
  copyThis: (what: string) => `Copy ${what}`,
  copied: "Copied",
  copyFailed: "That didn’t copy. Press and hold it to select it.",
  opensOutside: "Opens in your browser",
};
