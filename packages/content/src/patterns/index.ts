/**
 * Words for Patterns (S6), and for the offers to need Clearing less (P3).
 *
 * The rule for every sentence here: say what was written down. Never say why, never say what will
 * happen, never say what it means about the person.
 */
import type {
  Belief,
  DayPart,
  Feeling,
  HabitKey,
  Headline,
  LessOffer,
  Place,
  PatternUnit,
} from "@clearing/core";
import { beliefLabels } from "../reframes";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const points = (n: number) => `about ${count(Math.round(n), "point")}`;
const listed = (words: string[]) =>
  words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

/* -------------------------------------------------------------------- labels */

/** 0 = Sunday. */
export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DAY_PART: Record<DayPart, { label: string; phrase: string }> = {
  morning: { label: "Morning", phrase: "in the morning" },
  midday: { label: "Midday", phrase: "in the middle of the day" },
  afternoon: { label: "Afternoon", phrase: "in the afternoon" },
  evening: { label: "Evening", phrase: "in the evening" },
  night: { label: "Night", phrase: "at night" },
};

// The labels for places and feelings are the ones the Pause and the look-back use, so people
// meet their own answers here. Change them together.
const PLACE: Record<Place, { label: string; phrase: string }> = {
  shop: { label: "In a store", phrase: "in stores" },
  online: { label: "Online store", phrase: "online" },
  post: { label: "Marketplace or free post", phrase: "in posts online" },
  thrift: { label: "Thrift store or yard sale", phrase: "at thrift stores and yard sales" },
  curbside: { label: "By the curb", phrase: "by the curb" },
  freeTable: { label: "Free table or giveaway", phrase: "at free tables and giveaways" },
  person: { label: "Someone offered it", phrase: "when someone offers you something" },
  home: { label: "At home", phrase: "at home" },
  other: { label: "Somewhere else", phrase: "somewhere else" },
};

const FEELING: Record<Feeling, string> = {
  calm: "Calm",
  hopeful: "Hopeful",
  proud: "Proud",
  tired: "Tired",
  lonely: "Lonely",
  anxious: "Anxious",
  sad: "Sad",
  bored: "Bored",
  overwhelmed: "Overwhelmed",
  irritated: "Irritated",
};

const WAITING_FOR: Record<PatternUnit, [one: string, many: string]> = {
  sessions: ["time you sort and rate how it felt", "times you sort and rate how it felt"],
  temptedDays: [
    "day with something that tempted you or came in",
    "days with something that tempted you or came in",
  ],
  placeDays: [
    "day with a Pause that says where you were",
    "days with a Pause that says where you were",
  ],
  pauseDays: ["day with a Pause", "days with a Pause"],
  beliefDays: [
    "day when you mark what was pulling at you",
    "days when you mark what was pulling at you",
  ],
  feelingDays: [
    "day when something tempts you or comes in and you write down a feeling",
    "days when something tempts you or comes in and you write down a feeling",
  ],
  ratings: ["rating of this room", "ratings of this room"],
  weeks: ["week with a look-back, a Pause or a sort", "weeks with a look-back, a Pause or a sort"],
  checks: ["monthly check", "monthly checks"],
};

/** Finishes "Make a rule for". */
const RULE_FOR = {
  place: {
    shop: "stores",
    online: "shopping online",
    post: "posts online",
    thrift: "thrift stores",
    curbside: "the curb",
    freeTable: "free tables",
    person: "things people offer",
    home: "things at home",
    other: "that place",
  } satisfies Record<Place, string>,
  dayPart: {
    morning: "mornings",
    midday: "the middle of the day",
    afternoon: "afternoons",
    evening: "evenings",
    night: "nights",
  } satisfies Record<DayPart, string>,
};

/** Rules to start from, for the thing a pattern is about. They are offered, and can be changed. */
const PLACE_RULES: Record<Place, string[]> = {
  shop: ["I go in with a list, and I leave when it’s done.", "I walk past the clearance shelf."],
  online: ["Things wait in the cart until morning.", "I take my card out of the saved ones."],
  post: [
    "I read the posts in the morning, not at night.",
    "I know where it’ll go before I write back.",
  ],
  thrift: [
    "I know where it’ll go before I pay for it.",
    "I bring somebody with me, or I go another day.",
  ],
  curbside: [
    "I look, and I keep walking. If I still want it at the corner, I can go back.",
    "I take a picture of it, not the thing.",
  ],
  freeTable: ["Free things get the same questions as bought ones.", "One thing, or none."],
  person: ["I say, “Let me think about it,” every time.", "I say thank you, and no."],
  home: ["Nothing gets ordered from the couch.", "I look for one I already have first."],
  other: [],
};
const dayRules = (day: string) => [
  `On ${day}s I write a list before I go out.`,
  `On ${day}s I do a Pause before I bring anything in.`,
  `On ${day}s I plan something that isn’t shopping.`,
];
const partRules = (part: string) => [
  `In the ${part} I do a Pause before I bring anything in.`,
  `What I want in the ${part} waits until the next day.`,
];
const feelingRules = (feeling: string) => [
  `When I’m ${feeling}, I call somebody before I go out.`,
  `When I’m ${feeling}, anything I want waits a day.`,
];

/** "The last 3 times, …" when it was every time, and otherwise "…, 5 of the last 6 times". */
const often = (times: number, of: number, what: string) =>
  times === of
    ? `The last ${of} times, ${what}.`
    : `${what.charAt(0).toUpperCase()}${what.slice(1)}, ${times} of the last ${of} times.`;

/* --------------------------------------------------------------------- words */

export const patternWords = {
  title: "Patterns",
  lede: "From what you’ve written down. It shows what has been, not what will be.",
  empty: {
    title: "Your patterns will show up here",
    body: "As you look back in the evening, pause, and practice letting go, this page fills in. There’s nothing extra to do.",
    button: "Look back on today",
  },
  /** Some notes, but not enough yet to say anything. */
  early: {
    title: "You’ve made a start",
    body: "A pattern needs a few days of notes behind it.",
  },
  /** Enough notes, and nothing in them stands out. */
  even: {
    title: "Nothing stands out right now",
    body: "Your notes don’t point to one day, one place or one feeling. That’s worth knowing too.",
  },
  /** Under the drawing on the empty page. */
  example: "The last 3 times, sorting was easier than you guessed.",
  more: "See more",
  less: "See less",
  waiting: "Still to come",

  waitingFor({ unit, have, need }: { unit: PatternUnit; have: number; need: number }): string {
    const more = need - have;
    return `This appears after ${more} more ${WAITING_FOR[unit][more === 1 ? 0 : 1]}.`;
  },
  /** What is still waiting for more notes. */
  topics: {
    guess: "Was it as hard as you guessed?",
    weekday: "Which day things tempt you",
    dayPart: "What time things tempt you",
    place: "Where things tempt you",
    belief: "What pulls at you",
    feeling: "Feelings when things tempt you",
  },

  /**
   * `name`: the room's name for "roomBetter", the thought's own words for "helped". Leave it out
   * where the thought stands beside the sentence, or if they have deleted it since.
   */
  headline(h: Headline, name = ""): string {
    switch (h.code) {
      case "easier":
        return often(h.times, h.sessions.length, "sorting was easier than you guessed");
      case "harder":
        return often(h.times, h.sessions.length, "sorting was harder than you guessed");
      case "eased":
        return often(
          h.times,
          h.sessions.length,
          "the hard feeling had come down by the end of a sort",
        );
      case "roomBetter":
        return `${name}: this room works better for you than when you first rated it.`;
      case "helped":
        return name
          ? `This thought has helped you ${count(h.times, "time")}: “${name}”`
          : `This thought has helped you ${count(h.times, "time")}.`;
      case "weekday":
        return h.isToday
          ? `Things have tempted you or come in most often on ${WEEKDAYS[h.weekday]}s, and that’s today.`
          : `Things have tempted you or come in most often on ${WEEKDAYS[h.weekday]}s.`;
      case "place":
        return `Things have tempted you most often ${PLACE[h.place].phrase}.`;
      case "dayPart":
        return `Things have tempted you most often ${DAY_PART[h.dayPart].phrase}.`;
      case "belief":
        return `What has pulled at you most: “${beliefLabels[h.belief].label}.”`;
      case "feeling":
        return `You wrote “${FEELING[h.feeling].toLowerCase()}” more often on days when something tempted you or came in.`;
    }
  },

  /** What the small drawing under it shows. */
  note(h: Headline): string {
    switch (h.code) {
      case "easier":
        return `In each pair: your guess, then the hardest moment. It was ${points(h.by)} lower on average.`;
      case "harder":
        return `In each pair: your guess, then the hardest moment. It was ${points(h.by)} higher on average.`;
      case "eased":
        return `In each pair: the hardest moment, then the end. It was ${points(h.by)} lower on average.`;
      case "roomBetter":
        return `It went from ${h.from} to ${h.to}, out of 5.`;
      case "weekday":
      case "place":
      case "dayPart":
      case "belief":
        return "Counted in days, over the last 90.";
      case "feeling":
        return "These happened on the same day. That doesn’t mean one led to the other.";
      case "helped":
        return "";
    }
  },

  /** The one thing to do about it. */
  action(h: Headline): string {
    switch (h.code) {
      case "easier":
      case "eased":
        return "Sort one small area";
      case "harder":
        return "Try a smaller area";
      case "roomBetter":
        return "Go to this room";
      case "weekday":
        return h.isToday ? "Start a Pause" : `Make a rule for ${WEEKDAYS[h.weekday]}s`;
      case "place":
        return `Make a rule for ${RULE_FOR.place[h.place]}`;
      case "dayPart":
        return `Make a rule for ${RULE_FOR.dayPart[h.dayPart]}`;
      case "feeling":
        return "Make a rule for days like that";
      case "belief":
      case "helped":
        return "Thoughts that may help";
    }
  },

  /** What a screen reader says in place of a drawing, one line for each thing drawn. */
  said: {
    guess: (guess: number, peak: number) => `You guessed ${guess}. The hardest moment was ${peak}.`,
    eased: (peak: number, end: number) =>
      `The hardest moment was ${peak}. At the end it was ${end}.`,
    days: (label: string, n: number) => `${label}: ${count(n, "day")}`,
    part: (label: string, days: number, of: number) => `${label}: ${days} of ${count(of, "day")}`,
    uses: (uses: number[]) => `Your ratings: ${listed(uses.map(String))}.`,
  },
  label: {
    weekday: (day: number) => WEEKDAYS[day]!,
    weekdayShort: (day: number) => WEEKDAYS_SHORT[day]!,
    dayPart: (part: DayPart) => DAY_PART[part].label,
    place: (place: Place) => PLACE[place].label,
    belief: (belief: Belief) => beliefLabels[belief].label,
  },
  /** The two bars for a feeling. */
  feelingDays: { those: "Something tempted you or came in", others: "Other days" },
  part: (n: number, of: number) => `${n} of ${of}`,
  room: { top: "5: works the way you want", bottom: "1: can’t be used right now" },
};

/**
 * What a pattern asks the notebook to help with, small enough for an address: "weekday-6". It holds
 * no words, because addresses end up in a browser's history.
 */
export function ruleAbout(h: Headline): string | null {
  switch (h.code) {
    case "weekday":
      return `weekday-${h.weekday}`;
    case "place":
      return `place-${h.place}`;
    case "dayPart":
      return `dayPart-${h.dayPart}`;
    case "feeling":
      return `feeling-${h.feeling}`;
    default:
      return null;
  }
}

/** Rules to start from for that. None for an address this version doesn't know. */
export function ruleIdeas(about = ""): string[] {
  const [kind, key = ""] = about.split("-");
  if (kind === "weekday" && WEEKDAYS[Number(key)]) return dayRules(WEEKDAYS[Number(key)]!);
  if (kind === "place" && Object.hasOwn(PLACE_RULES, key)) return PLACE_RULES[key as Place];
  if (kind === "dayPart" && Object.hasOwn(DAY_PART, key))
    return key === "night"
      ? ["At night nothing goes in the cart.", "What I want at night waits until morning."]
      : partRules(key === "midday" ? "middle of the day" : key);
  if (kind === "feeling" && Object.hasOwn(FEELING, key)) return feelingRules(key);
  return [];
}

/* ------------------------------------------------------------ needing it less */

const HABIT: Record<HabitKey, string> = {
  reflect: "looking back each evening",
  pause: "pausing before you bring something in",
  sort: "practicing letting go",
  place: "giving what stays a home",
  safe: "keeping the way clear",
};

export const lessWords = {
  /** Above the offer. */
  label: "You may need this less now",
  offer(offer: LessOffer): { title: string; body: string; yes: string; no: string; done: string } {
    switch (offer.kind) {
      case "fewerReminders": {
        const looked = `You looked back on ${count(offer.lookBacks, "evening")} in the last four weeks.`;
        return offer.keep.length
          ? {
              title: "Fewer reminders?",
              body: `${looked} It’s becoming a habit. Clearing could remind you on ${listed(offer.keep.map((d) => `${WEEKDAYS[d]}s`))}, and leave the other evenings to you.`,
              yes: "Remind me less",
              no: "Keep them as they are",
              done: "Done. You can change this in Settings any time.",
            }
          : {
              title: "Ready to go without the reminder?",
              body: `${looked} You may not need Clearing to ask anymore. You can still look back whenever you like.`,
              yes: "Turn it off",
              no: "Keep the reminder",
              done: "The reminder is off. You can turn it on in Settings any time.",
            };
      }
      case "shorterLookBack":
        return {
          title: "A shorter look-back?",
          body: `You looked back on ${count(offer.lookBacks, "evening")} in the last eight weeks. You know how this goes. It could be three things now: what came in, what went out, and how the day felt.`,
          yes: "Make it shorter",
          no: "Keep it as it is",
          done: "Your look-back is shorter now. You can bring the rest back in Settings any time.",
        };
      case "nextHabit":
        return offer.next
          ? {
              title: "Does this one feel settled?",
              // The way can be clear after one afternoon. The others take some weeks.
              body: `${offer.settled === "safe" ? "The way is clear now, from what you’ve said." : `From what you’ve written down, ${HABIT[offer.settled]} is becoming a habit.`} The next one on your roadmap is ${HABIT[offer.next]}.`,
              yes: "It feels settled",
              no: "Not yet",
              done: `Next: ${HABIT[offer.next]}. Everything else stays open to you.`,
            }
          : {
              title: "You may not need Clearing every day",
              body: "From what you’ve written down, all five habits are becoming yours. That’s what Clearing is for. Come when it helps, and leave it alone when it doesn’t.",
              yes: "Good to know",
              no: "Keep things as they are",
              done: "Clearing is here whenever you want it.",
            };
    }
  },
};
