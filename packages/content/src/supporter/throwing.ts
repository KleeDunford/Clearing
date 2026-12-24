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
  reply?: string;
}

const answers: (Answer | ReturnType<typeof either<undefined, Answer>>)[] = [
  { value: "mine", label: "Mine", reply: "Then it’s yours to decide about. Go ahead." },
  either(undefined, {
    value: "ours" as const,
    label: "It belongs to both of us",
    reply: "Then it takes both of you. Leave it where they’ll see it, and ask when they’re back.",
  }),
  { value: "theirs", label: "Theirs" },
  { value: "unsure", label: "I’m not sure" },
];

export const throwingWords = {
  title: "I’m about to throw something out",
  whose: { question: "Whose is it?", answers },
  /** When it is theirs, or may be. */
  look: {
    title: "Would they look for it?",
    body: "If they might, put it back where it was. If they find it gone, you’ll be talking about trust, and no longer about the thing.",
    over: "You could ask",
    ask: "Is it OK if I take this one out, or would you like it to stay?",
    /** What can't wait for an answer. */
    spoiled:
      "Food that has gone bad, or something that’s leaking, can go. Tell them what it was, today.",
  },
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
