/** After it went wrong (B21). For them first, then for the other person. */
import { either } from "./either";

export const fightWords = {
  title: "If it turned into a fight",
  /** For the person reading. One an evening, so they don't wear thin. */
  forYou: [
    "Fear can come out as anger. You can be frightened for them and still be sorry for how it went.",
    "One bad day isn’t the two of you.",
    "You can be right about the house and still wish you’d said it another way.",
    "They may be going over it too. Nothing has to be settled tonight.",
    "This is hard because you love them. You’re allowed to be tired of it.",
  ] as [string, ...string[]],

  send: {
    title: either("A few words to send", "A few words to say or send"),
    note: "Tonight or tomorrow.",
  },

  nextTime: {
    title: "What to try next time",
    items: [
      "Start with something that isn’t the house.",
      "Talk about one thing that’s dangerous, or about none.",
      either(
        "Stop when voices go up. Go for a walk, or go home.",
        "Stop when voices go up. Go for a walk, or sit somewhere else for a while.",
      ),
    ],
  },

  /** Folded: the steps from the lesson, for the night they are needed. */
  mend: {
    title: "If you moved or threw out something of theirs",
    steps: [
      "Say what you did. “I threw out your magazines while you were away.”",
      "Say sorry, and leave out the reasons.",
      "If you still have any of it, offer it back.",
      either(
        "Say what happens now. “I won’t move or throw out anything unless you ask me to.”",
        // Nobody can share a kitchen and never move anything. This one can be kept.
        "Say what happens now. “I won’t throw out anything of yours. If I have to move something, I’ll tell you where it is.”",
      ),
      "Then keep to it.",
    ],
  },

  you: {
    title: "Someone for you",
    /** The name they gave in the last lesson. */
    person: (name: string) => `You wrote down “${name}”. Tonight could be a good night to call.`,
    /** Too late in the evening to call anybody. */
    personLate: (name: string) => `You wrote down “${name}”. Tomorrow could be a good day to call.`,
    hurt: { title: "If someone was hurt or frightened", detail: "Who to call, day or night" },
  },
};
