/**
 * The lines of an evening that change from one look-back to the next. Core's `lineInTurn` picks the
 * one they have gone longest without, so there are more than thirty for every kind of day: a month of
 * evenings before any comes back. A new line goes in the narrowest list it is true of.
 *
 * All of them are true of today and of yesterday, morning or night, and none says that one kind of
 * day is better than another.
 */
import type { ReflectClosing } from "@clearing/core";

/* ------------------------------------------------- at the end of a look-back */

const anyEnd = [
  "You looked at your day, and that’s enough.",
  "It’s on the page now, so you don’t have to carry it.",
  "You took a moment for yourself.",
  "The day is written down. It can rest there.",
  "However it went, you looked.",
  "That was the whole job, and you did it.",
  "Nothing more is needed for this day.",
  "You gave the day a place to be.",
  "This day is looked after now.",
  "You stopped for a minute and looked. That’s how a habit grows.",
  "This page will be here if you ever want it.",
  "You were fair to the day. Be fair to yourself too.",
  "The day has been told. It needs nothing else from you.",
  "Looking is the part that counts, and you looked.",
  "You can leave the day here.",
  "That’s the day written down.",
  "A minute of looking is a kindness to yourself.",
  "It’s written. You can let your shoulders down.",
  "No day has to be a good one to belong here.",
  "You noticed your own day.",
  "That’s it. Nothing to add, and nothing to fix.",
  "You told it the way it was.",
  "You can close the book on this day.",
  "Thank you for looking back.",
];

const ends: Record<ReflectClosing, string[]> = {
  hard: [
    "That was a hard day. You looked at it anyway, and that counts.",
    "Hard days belong here too. Thank you for writing it down.",
    "Some days are heavy. This one is on the page now, so you can put it down.",
    "You were honest about a hard day. Be easy on yourself now.",
    "It was hard. You don’t have to make it mean anything.",
    "You got through it, and you wrote it down.",
    "That’s a lot for one day. You can put it down here.",
    "Something warm to drink, maybe, and nothing else to decide.",
  ],
  cameIn: [
    "Something came in. You wrote it down. That’s the habit.",
    "You noticed what came in, and you were honest about it.",
    "It’s on the page now, and nothing is lost.",
    "Writing it down is the part that counts, and you did it.",
    "Something came in, and you looked straight at it.",
    "What came in is written down. The rest can wait.",
    "Things come in. You noticed, and nobody is keeping score.",
    "You saw what came in. That’s how you get to know what pulls at you.",
  ],
  practice: [
    "You made some choices, and you wrote them down. That’s the habit.",
    "You decided some things. Now the day can rest.",
    "The choices were yours, and so are these notes.",
    "Whatever you chose, it was your choice.",
    "You practiced, and you looked back. That’s plenty.",
    "Deciding takes effort. You did some, and now you can stop.",
    "You gave your things some thought. That’s the practice.",
    "However it came out, you did the deciding.",
  ],
  quiet: [
    "A quiet day, written down. That’s the habit.",
    "Nothing in, nothing out, and you still looked.",
    "Quiet days count as much as busy ones.",
    "All quiet. Thank you for looking back.",
    "A day with nothing to write down is still a day.",
    "A day with nothing on it still gets its page.",
    "Quiet is allowed.",
    "One of the plain days. It has its place too.",
  ],
  usual: [
    "Your day is written down. That’s the habit.",
    "Nothing came in or went out, and there was still a day to write about.",
    "How it felt is part of the day too. Now it’s on the page.",
    "You put some of the day into words.",
    "A few true words are plenty.",
    "You listened to yourself for a minute.",
    "You wrote about your day, and that’s worth a minute.",
    "Your own words are the best record there is.",
  ],
};

export const closingLines = (kind: ReflectClosing): string[] => [...anyEnd, ...ends[kind]];

/* ------------------------------------------------- the question for a kinder thought */

/** Each is the title of a page, so it is short. All of them can be answered in a few words. */
const anyQuestion = [
  "What would you say to a friend who had this day?",
  "What is one thing you handled, even a small one?",
  "Is there a gentler way to say what you’ve been telling yourself?",
  "What did your home let you do, however small?",
  "What is one thing that can wait?",
  "Who or what made the day a little easier?",
  "What did you do that nobody saw?",
  "What would someone who loves you say about this day?",
  "What did you look after?",
  "What did you need to hear on this day?",
  "What was good enough the way it was?",
  "What was nobody’s fault?",
  "What did you need more of: rest, help or company?",
  "What was kind on this day, however small?",
  "If this day had a title, what would it be?",
  "What did you do for somebody, or for yourself?",
  "What would you like less of?",
  "What would make the next day a little easier?",
  "What did your hands do all day?",
  "What are you carrying that isn’t yours to carry?",
  "What would you tell a younger you about this day?",
  "What helped, even a little?",
  "What is true about you on any day?",
  "Which moment of the day would you keep?",
  "What did you say yes or no to that was right for you?",
];

/** For any day but a hard one, where they would be a telling-off. */
const lighter = [
  "What went better than you thought it would?",
  "What made you smile, even for a second?",
  "What was the best thing you ate or drank?",
  "What did you see or hear that you liked?",
  "What are you looking forward to?",
  "What did you enjoy that cost nothing?",
];

const questions: Record<ReflectClosing, string[]> = {
  hard: [
    "What made this day heavy?",
    "What would help you most right now?",
    "What did you manage, hard as it was?",
    "Who could you tell about this day?",
    "What are you tired of carrying?",
    "What doesn’t have to be solved yet?",
    "What would you want for someone who felt this way?",
    "Where did you find a little rest, if you did?",
  ],
  cameIn: [
    ...lighter,
    "What would you like to remember next time something tempts you?",
    "What were you hoping for when something came in?",
  ],
  practice: [
    ...lighter,
    "What did you decide that was yours to decide?",
    "If something was hard to let go, what made it matter to you?",
    "What would you like to remember next time something tempts you?",
  ],
  quiet: [...lighter, "What was restful?", "What kept you company?"],
  usual: [
    ...lighter,
    "What was behind the way you felt?",
    "What do you want to remember about how it felt?",
  ],
};

export const thoughtQuestions = (kind: ReflectClosing): string[] => [
  ...questions[kind],
  ...anyQuestion,
];

/* ------------------------------------------------- one to read instead */

/**
 * The library's cards are for a thing in the hand ("even if you put this back"), and in the evening
 * that would be a telling-off. These are true of any day.
 */
export const thoughtsToRead = [
  "You’d be gentle with a friend who told you about this day. You can have some of that too.",
  "Holding on often starts as caring: about people, about memories, about waste. The caring can stay, whatever happens to the things.",
  "You can want something and leave it. You can let something go and miss it. Both can be true at once.",
  "This is one day. It doesn’t decide the next one.",
  "Making room takes time. You can take yours.",
  "What you kept, you kept for a reason. You’re allowed to have reasons.",
  "Deciding takes effort, even about small things. If you’re tired, that makes sense.",
  "You don’t have to explain this day to anybody. You looked at it, and that’s enough.",
  "A full shelf says nothing about what kind of person you are.",
  "Some days are for practice, and some are for getting through. Both count.",
  "If the day was hard, it was hard. You don’t have to find the good in it.",
  "Your home doesn’t have to look like anyone else’s. It has to work for you.",
  "Nothing more has to be decided right now. The rest will keep.",
  "You can miss something and still have made the right choice.",
  "A thing can be lovely and still not be for you.",
  "Keeping what you love is part of this too.",
  "Being ashamed is tiring. You can set it down for a while.",
  "There’s no schedule for this, so you can’t be behind.",
  "It’s fine to change your mind, about a thing or about a day.",
  "The person who gave it to you gave you more than the thing.",
  "Rest is not something you have to earn.",
  "Some things are hard because they matter to you. That’s not a weakness.",
  "You’ve made hard decisions before, and you took your time. You can take it again.",
  "A small thing done slowly is still done.",
  "You can be proud of a day that nobody else would notice.",
  "If you said something harsh to yourself, you can take it back.",
  "You can like your things and want more room. Plenty of people do both.",
  "It’s harder to decide when you’re hungry, hurried or worn out. It can wait until you’re not.",
  "Asking for help is a way of looking after yourself.",
  "You don’t have to feel ready to begin, and you don’t have to begin today.",
  "Worrying about waste means you care. You can care about yourself as well.",
  "You did your best with what you knew at the time.",
  "Nothing you’ve done comes undone when you stop for a while.",
  "You’re allowed to take up room in your own home.",
];
