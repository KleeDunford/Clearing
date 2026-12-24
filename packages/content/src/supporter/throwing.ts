/**
 * For the hour alone with itching hands: whose is it, and what else the hour could be. Read
 * standing up, with a bag in one hand, so it is short. It never scolds, and nothing is kept.
 */
import { either } from "./either";
import { fightWords } from "./fight";

export type Whose = "mine" | "ours" | "theirs" | "unsure";
interface Answer {
  value: Whose;
  label: string;
  reply: string;
  /** Under it, when it isn't theirs alone to decide about: what they could ask. */
  ask?: string;
}

const answers: (Answer | ReturnType<typeof either<undefined, Answer>>)[] = [
  { value: "mine", label: "Mine", reply: "Then it’s yours to decide about. Go ahead." },
  either(undefined, {
    value: "ours" as const,
    label: "Ours",
    reply: "Then it takes both of you. Leave it where they’ll see it, and ask when they’re back.",
  }),
  {
    value: "theirs",
    label: "Theirs",
    reply:
      "Then it’s theirs to decide about. Put it back where it was, and ask. If they find it gone, you’ll be talking about trust, and no longer about the thing.",
    ask: "Is it OK if I take this one out, or would you like it to stay?",
  },
  {
    value: "unsure",
    label: "I’m not sure",
    reply: "Then put it back where it was, and ask whose it is.",
    ask: "Whose is this? I’d like to take it out, if that’s OK.",
  },
];

export const throwingWords = {
  /**
   * Under one roof the other person may read Today over their shoulder. These words say nothing to
   * somebody passing by, and enough to whoever has the bag in one hand (G9).
   */
  title: either("I’m about to throw something out", "Before a bag goes out"),
  row: either("Whose is it, and what else this hour could be", "One question first"),
  whose: { question: "Whose is it?", answers },
  over: "You could ask",
  /** What can't wait for an answer. */
  spoiled:
    "Food that has gone bad, or something that’s leaking, can go. Tell them what it was, today.",
  /** Not once it is their own: then they can go ahead. */
  hour: {
    title: "What this hour could be instead",
    own: "Something that is yours: one drawer, one shelf, one bag.",
    call: "Someone to call.",
    /** The name they gave in the last lesson. */
    person: (name: string) => `Someone to call. You wrote down “${name}”.`,
    out: "An hour out of the house: a walk, a coffee, a friend’s kitchen.",
  },
  /** Folded. The steps are the ones for after a fight. */
  mend: { title: "If you already did", steps: fightWords.mend.steps },
};
