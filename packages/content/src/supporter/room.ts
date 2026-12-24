/**
 * Needing room, or time away. It says what someone may do and who to talk it over with, and pushes
 * neither way: whether they stay is theirs to decide.
 *
 * Under it stand two numbers from ../help. The National Domestic Violence Hotline's was read again
 * on thehotline.org on 2026-12-24: 1-800-799-7233, or START to 88788, day and night.
 */
import { either } from "./either";

export const roomWords = {
  title: either("If you need time away", "If you need room, or time away"),
  /** Under the title, wherever a row leads here. */
  row: either("Fewer visits, or none for a while", "A bed, a room, or a few nights elsewhere"),
  body: either(
    [
      "You can visit less for a while, or meet somewhere that isn’t the house.",
      "That isn’t a threat. Say when they’ll hear from you, and keep to it.",
      "How much you do, and for how long, is yours to decide.",
    ],
    [
      "You can ask for a bed to sleep in, for a room of your own, or for time away.",
      "Sleeping somewhere else for a while isn’t a threat. Say where you’ll be, and when you’ll call.",
      "Whether you stay is yours to decide. Nobody else can do it for you, and it doesn’t have to be today.",
    ],
  ),
  say: {
    title: "What you could say",
    lines: either(
      [
        {
          over: "To come less often",
          say: "I need a few quiet weekends. I’ll call you on Sundays, and I’ll come by next month.",
        },
        {
          over: "To meet somewhere else",
          say: "Could we have lunch at the diner for a while, and not at the house?",
        },
      ],
      [
        {
          over: "To ask for a bed",
          say: "I need a bed I can sleep in. Can we clear my half together?",
        },
        {
          over: "To sleep somewhere else",
          say: "I’m going to stay at my sister’s for a few nights. I need the rest. I’ll call you tomorrow.",
        },
      ],
    ),
  },
  talk: {
    title: "Who to talk it over with",
    /** The name they gave in the last lesson. */
    person: (name: string) => `You wrote down “${name}”.`,
    body: "A friend, your own doctor, or a counselor of your own. This talk can be about you.",
  },
  hurt: {
    title: "If someone is hurting you",
    body: "If you’re being hit, threatened or frightened at home, it isn’t about the house. You can call and ask, also when you aren’t sure.",
  },
};
