/** The evening after it went wrong (B21). For them first, then for the other person. */

export const fightWords = {
  title: "If it turned into a fight",
  /** For the person reading. One an evening, so they don't wear thin. */
  forYou: [
    "Fear can come out as anger. You can be frightened for them and still be sorry for how it went.",
    "One bad evening isn’t the two of you.",
    "You can be right about the house and still wish you’d said it another way.",
    "They may be going over it too. Nothing has to be settled tonight.",
    "This is hard because you love them. You’re allowed to be tired of it.",
  ] as [string, ...string[]],

  send: {
    title: "A few words to send",
    note: "Tonight or tomorrow. You can be sorry for how it went and still be worried.",
  },

  nextTime: {
    title: "What to try next time",
    items: [
      "Start with something that isn’t the house.",
      "Talk about one thing that’s dangerous, or about none.",
      "When voices go up, stop there: “Let’s leave it for today.” Then go for a walk, or go home.",
    ],
  },

  /** Folded: the steps from the lesson, for the night they are needed. */
  mend: {
    title: "If you moved or threw out something of theirs",
    steps: [
      "Say what you did. “I threw out your magazines while you were away.”",
      "Say sorry, and leave out the reasons.",
      "If you still have any of it, offer it back.",
      "Say what happens now. “I won’t move or throw out anything unless you ask me to.”",
      "Then keep to it.",
    ],
  },

  you: {
    title: "Someone for you",
    /** The name they gave in the last lesson. */
    person: (name: string) => `You wrote down “${name}”. Tonight could be a good night to call.`,
    hurt: { title: "If someone was hurt or frightened", detail: "Help, day or night" },
  },
};
