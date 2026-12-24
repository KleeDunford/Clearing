/**
 * The lines of an evening that change from one look-back to the next. Core's `lineInTurn` picks the
 * one they have gone longest without.
 *
 * All of them are true of today and of yesterday, morning or night. None says of a day, or of the
 * person, what they haven't said themselves: a feeling is named only when they picked it, and a day
 * is called hard only when they called it that (E15). A test makes up 200 days and checks.
 */
import type { Feeling, ReflectionDraft } from "@clearing/core";
import { closingFor } from "@clearing/core";

type Day = Pick<ReflectionDraft, "dayRating" | "feelings">;

/* ------------------------------------------------- at the end of a hard day */

/** For a day they called hard. */
const hard = [
  "It was hard. You don’t have to make it mean anything.",
  "The day was hard, and you can put it down here.",
  "You had a hard day. You can go easy on yourself now.",
];
/** For one they called a bit hard as well. */
const aBitHard = [
  "If the day was hard, it was hard. You don’t have to find the good in it.",
  "Hard days belong in here too.",
  "A hard day can be a hard day. It doesn’t need a lesson.",
];
/** For any of them, also when they said it with what they felt and not about the day. */
const heavy = [
  "This is one day. It doesn’t decide the next one.",
  "It’s on the page now, so you don’t have to carry it.",
  "Rest is not something you have to earn.",
  "Nothing more has to be decided right now.",
  "You don’t have to explain this day to anybody.",
  "You can close the book on this day.",
  "Whatever is left can wait.",
];
/** Only for whoever picked that word. */
const felt: Partial<Record<Feeling, string>> = {
  sad: "Being sad takes the time it takes.",
  angry: "You’re allowed to be angry.",
  ashamed: "Being ashamed is tiring. You can set it down for a while.",
  lonely: "Being lonely is hard. It says nothing bad about you.",
  anxious: "Being anxious wears you out. Nothing more has to be settled right now.",
  overwhelmed: "When it’s all too much, one small thing is enough. None is fine too.",
  tired: "You’re tired. That’s reason enough to stop here.",
};

/** One of these stands under a hard day. Any other day is there to read, and nothing is added. */
export function closingLines(day: ReflectionDraft): string[] {
  if (closingFor(day) !== "hard") return [];
  return [
    ...(day.dayRating === 1 ? hard : []),
    ...(day.dayRating !== null ? aBitHard : []),
    ...heavy,
    ...named(day),
  ];
}
const named = ({ feelings }: Day) => feelings.flatMap((feeling) => felt[feeling] ?? []);

/* ------------------------------------------------- the question for a kinder thought */

/** Each is the title of a page, so it is short. All of them can be answered in a few words. */
const anyQuestion = [
  "What would you say to a friend who had this day?",
  "What is one thing you handled, even a small one?",
  "What did your home let you do, however small?",
  "What is one thing that can wait?",
  "Who or what made the day a little easier?",
  "What did you do that nobody saw?",
  "What would someone who loves you say about this day?",
  "What did you look after?",
  "What was good enough the way it was?",
  "What was kind on this day, however small?",
  "If this day had a title, what would it be?",
  "What did you do for somebody, or for yourself?",
  "What would you like less of?",
  "What would make the next day a little easier?",
  "What did your hands do all day?",
  "What would you tell a younger you about this day?",
  "What helped, even a little?",
  "What is true about you on any day?",
  "Which moment of the day would you keep?",
  "What did you say yes or no to that was right for you?",
  "What did you have time for?",
  "When was it quiet?",
  "Who crossed your mind?",
  "What did you notice outside?",
  "What would you do the same way again?",
  "What is one thing at home you like to look at?",
  "What went better than you thought it would?",
  "What made you smile, even for a second?",
  "What was the best thing you ate or drank?",
  "What did you see or hear that you liked?",
  "What are you looking forward to?",
  "What did you enjoy that cost nothing?",
];

/** After a hard day nothing is asked: no question is kind enough to be one more thing to do. */
export function thoughtQuestions(day: ReflectionDraft): string[] {
  const kind = closingFor(day);
  if (kind === "hard") return [];
  return [
    ...(day.feelings.length ? ["What was behind the way you felt?"] : []),
    ...(kind === "cameIn" || kind === "practice"
      ? ["What would you like to remember next time something tempts you?"]
      : []),
    ...anyQuestion,
  ];
}

/* ------------------------------------------------- one to read instead */

/**
 * The library's cards are for a thing in the hand ("even if you put this back"), and in the evening
 * that would be a telling-off. These are true of any day, a good one too: nobody sees them after a
 * hard one.
 */
export const thoughtsToRead = [
  "Rest is not something you have to earn.",
  "You’d be gentle with a friend who told you about this day. You can have some of that too.",
  "Holding on often starts as caring: about people, about memories, about waste. The caring can stay, whatever happens to the things.",
  "You can want something and leave it. You can let something go and miss it. Both can be true at once.",
  "Making room takes time. You can take yours.",
  "What you kept, you kept for a reason. You’re allowed to have reasons.",
  "Deciding takes effort, even about small things. If you’re tired, that makes sense.",
  "You don’t have to explain this day to anybody.",
  "A full shelf says nothing about what kind of person you are.",
  "Some days are for practice, and some are for getting through. Both count.",
  "Your home doesn’t have to look like anyone else’s. It has to work for you.",
  "Nothing more has to be decided right now. The rest will keep.",
  "You can miss something and still have made the right choice.",
  "A thing can be lovely and still not be for you.",
  "Keeping what you love is part of this too.",
  "There’s no schedule for this, so you can’t be behind.",
  "It’s fine to change your mind, about a thing or about a day.",
  "Somebody who gives you something gives you more than the thing.",
  "Some things are hard because they matter to you. That’s not a weakness.",
  "You can take your time with a hard decision.",
  "A small thing done slowly is still done.",
  "You can be proud of a day that nobody else would notice.",
  "You can like your things and want more room. Plenty of people do both.",
  "It’s harder to decide when you’re hungry, hurried or worn out. It can wait until you’re not.",
  "Asking for help is a way of looking after yourself.",
  "You don’t have to feel ready to begin, and you don’t have to begin today.",
  "Worrying about waste means you care. You can care about yourself as well.",
  "Nothing you’ve done comes undone when you stop for a while.",
  "You’re allowed to take up room in your own home.",
  "A thing can have been right for you once, and be done now.",
  "You can say no to something free.",
  "A photo can hold a memory, and so can a sentence.",
  "You can keep something and still be making room.",
];
