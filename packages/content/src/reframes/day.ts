/**
 * Short thoughts for after the look-back. They are about the day somebody has had and never about
 * a thing they own. A few are for a hard day, a few for a day when something came in, and the rest
 * fit any day. The order is worked out in core (`dayThoughts`). Never change or reuse an id.
 */
import type { DayThought } from "@clearing/core";

export const DAY_THOUGHTS: readonly DayThought[] = [
  {
    id: "day-heavy",
    title: "You can put this one down",
    body: "Some days are heavy, and it isn’t because you did something wrong. You wrote it down, so you don’t have to carry it to bed.",
    day: "hard",
  },
  {
    id: "day-own-side",
    title: "Be on your own side tonight",
    body: "If a friend had a day like yours, you’d put the kettle on and let them talk. You can be that friend for yourself.",
    day: "hard",
  },
  {
    id: "day-tired",
    title: "Being tired makes it look worse",
    body: "Everything looks bigger at the end of a long day. Nothing here has to be settled tonight.",
    day: "hard",
  },
  {
    id: "day-one-hour",
    title: "One hour isn’t the whole day",
    body: "A bad hour can color everything around it. Was there one small good thing too, even a cup of coffee? It belongs to the day as well.",
    day: "hard",
  },
  {
    id: "day-not-undone",
    title: "Nothing is undone",
    body: "A hard day doesn’t take back the ones before it. What you’ve practiced is still yours in the morning.",
    day: "hard",
  },
  {
    id: "day-company",
    title: "Other people know this feeling",
    body: "An evening like this can feel lonely. A lot of people know what it’s like, on a lot of other sofas.",
    day: "hard",
  },
  {
    id: "day-told-the-truth",
    title: "You said how it was",
    body: "It takes some nerve to look at a day like this one. You did, and that’s enough for tonight.",
    day: "hard",
  },
  {
    id: "day-saw-it",
    title: "You saw it come in",
    body: "Things can come in without anyone noticing. This time you noticed, and you wrote it down. That’s where a change starts.",
    day: "cameIn",
  },
  {
    id: "day-about-today",
    title: "It says something about today",
    body: "Something came home today. That’s a fact about the day you had. It isn’t a verdict on you.",
    day: "cameIn",
  },
  {
    id: "day-what-for",
    title: "What were you hoping for?",
    body: "Things often come in on days that are lonely, long or dull. What did you hope it would do for you? That wish deserves some care too.",
    day: "cameIn",
  },
  {
    id: "day-next-one",
    title: "There will be a next time",
    body: "Wanting things is ordinary, and so is taking them home. Another one will come along, and you can stop and look at it first.",
    day: "cameIn",
  },
  {
    id: "day-slow",
    title: "Nobody is timing you",
    body: "You can take one small step and then sit down. Slow counts exactly the same.",
    day: null,
  },
  {
    id: "day-nice-spot",
    title: "One spot you like",
    body: "Is there a corner at home you like looking at? Sit where you can see it for a minute before bed.",
    day: null,
  },
  {
    id: "day-tomorrow",
    title: "One nice thing for tomorrow",
    body: "Think of something you’d enjoy tomorrow that has nothing to do with sorting. It can be as small as toast.",
    day: null,
  },
  {
    id: "day-rest",
    title: "The day can rest now",
    body: "You looked at it, and it’s written down. There’s nothing more you need to do about it.",
    day: null,
  },
  {
    id: "day-someone",
    title: "Who was in it?",
    body: "Did somebody make you smile today, or say something kind? If so, that’s worth taking to bed with you.",
    day: null,
  },
  {
    id: "day-small",
    title: "A little at a time",
    body: "One bag, one shelf, one evening of writing it down. That’s how a home changes, and people too.",
    day: null,
  },
  {
    id: "day-ordinary",
    title: "An ordinary day is a good day",
    body: "Not every day has to teach you something. Some days you eat, you rest, and you look out of the window for a while.",
    day: null,
  },
];
