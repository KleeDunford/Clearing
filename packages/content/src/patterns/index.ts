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
  PlaceMost,
} from "@clearing/core";
import { beliefLabels } from "../reframes";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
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
  angry: "Angry",
  ashamed: "Ashamed",
  bored: "Bored",
  overwhelmed: "Overwhelmed",
  irritated: "Irritated",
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
  `On ${day}s I stop and think before I bring anything in.`,
  `On ${day}s I plan something that isn’t shopping.`,
];
const partRules = (part: string) => [
  `In the ${part} I stop and think before I bring anything in.`,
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

const TOPIC = {
  weekday: "Days of the week",
  place: "Places",
  dayPart: "Time of day",
  belief: "What pulls at you",
};
/** "No one … stands out anymore." */
const NONE_OF = {
  weekday: "day of the week",
  place: "place",
  dayPart: "time of day",
  belief: "reason",
};
const COUNTED = {
  weekday:
    "Each mark is a day from the last three months. It counts your look-backs and “Something is tempting me.”",
  place: "Each mark is a day when you used “Something is tempting me,” from the last three months.",
  dayPart:
    "Each mark is a day when you used “Something is tempting me,” from the last three months.",
  belief: "Each mark is a day when you said so, from the last three months.",
};

/* --------------------------------------------------------------------- words */

export const patternWords = {
  title: "Patterns",
  lede: "From what you’ve written down.",
  /** Nothing is written down yet. */
  empty: "This page fills in by itself as you write things down.",
  /** Some notes, and nothing in them stands out. */
  even: "Nothing stands out in your notes right now. This page fills in by itself as you write things down.",
  lookBack: "Look back on today",

  /** A few words over each one. A room goes by its name. */
  topic(h: Headline): string {
    switch (h.code) {
      case "easier":
      case "harder":
      case "asGuessed":
      case "bothWays":
        return "Your guesses";
      case "eased":
        return "By the end of a sort";
      case "feeling":
        return `${FEELING[h.feeling]} days`;
      case "helped":
        return "A thought that helped";
      case "noLonger":
        return TOPIC[h.topic];
      case "weekday":
      case "place":
      case "dayPart":
      case "belief":
        return TOPIC[h.code];
      default:
        return "";
    }
  },

  /**
   * The sentence. `name`: the room's name for the three about a room, the thought's own words for
   * "helped". Leave it out where it stands beside the sentence already, or if they have deleted it.
   */
  headline(h: Headline, name = ""): string {
    const room = (what: string) => (name ? `${name}: this room ${what}` : `This room ${what}`);
    switch (h.code) {
      case "easier":
        return often(h.times, h.sessions.length, "sorting was easier than you guessed");
      case "harder":
        return often(h.times, h.sessions.length, "sorting was harder than you guessed");
      case "asGuessed":
        return often(h.times, h.sessions.length, "sorting was as hard as you guessed");
      case "bothWays":
        return `Of the last ${h.sessions.length} times, sorting was easier than you guessed ${count(h.times, "time")} and harder ${count(h.times, "time")}.`;
      case "eased":
        return h.times
          ? often(h.times, h.sessions.length, "the hard feeling had come down by the end of a sort")
          : `The last ${h.sessions.length} times, the hard feeling hadn’t come down by the end of a sort.`;
      case "roomBetter":
        return room("works better for you than when you first rated it.");
      case "roomHarder":
        return room("is harder to use than when you first rated it.");
      case "roomSame":
        return room("works the same for you as when you first rated it.");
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
        return h.afterMidnight
          ? "Things have tempted you most often at night, and mostly after midnight."
          : `Things have tempted you most often ${DAY_PART[h.dayPart].phrase}.`;
      case "belief":
        return `What has pulled at you most: “${beliefLabels[h.belief].label}.”`;
      case "feeling":
        return h.more
          ? `You wrote “${FEELING[h.feeling].toLowerCase()}” more often on days when something tempted you or came in.`
          : `“${FEELING[h.feeling]}” doesn’t stand out anymore on days when something tempts you or comes in.`;
      case "noLonger":
        return `No one ${NONE_OF[h.topic]} stands out anymore.`;
    }
  },

  /** For a lesson that asks where things tempt them: the most so far, with the count. */
  placeMost: ({ place, days, of }: PlaceMost) =>
    days === of
      ? `So far, things have tempted you ${PLACE[place].phrase} every time you said where.`
      : `So far, things have tempted you most often ${PLACE[place].phrase}: on ${days} of the ${of} days when you said where.`,

  /** Under the drawing: what is in it, and what is counted. */
  note(h: Headline): string {
    switch (h.code) {
      case "easier":
      case "harder":
      case "asGuessed":
      case "bothWays":
      case "eased":
        return "The last 3 times. “Felt” is the hardest moment.";
      case "feeling":
        return "These happened on the same day. That doesn’t mean one led to the other.";
      case "roomBetter":
      case "roomHarder":
      case "roomSame":
      case "helped":
        return "";
      default:
        return COUNTED[h.code === "noLonger" ? h.topic : h.code];
    }
  },

  /** The one thing to do about it, or nothing. */
  action(h: Headline): string {
    switch (h.code) {
      case "easier":
      case "asGuessed":
      case "bothWays":
      case "eased":
        return "Sort one small area";
      case "harder":
        return "Try a smaller area";
      case "roomBetter":
      case "roomHarder":
      case "roomSame":
        return "Go to this room";
      case "weekday":
        return `Make a rule for ${WEEKDAYS[h.weekday]}s`;
      case "place":
        return `Make a rule for ${RULE_FOR.place[h.place]}`;
      case "dayPart":
        return `Make a rule for ${RULE_FOR.dayPart[h.dayPart]}`;
      case "feeling":
        return h.more ? "Make a rule for days like that" : "";
      case "belief":
      case "helped":
        return "Thoughts that may help";
      case "noLonger":
        return "";
    }
  },

  /** Written by hand on the drawings. */
  pen: {
    guess: "guess",
    felt: "felt",
    end: "end",
    then: "then",
    now: "now",
  },

  /** What a screen reader says in place of a drawing, one line for each thing drawn. */
  said: {
    guess: (guess: number, peak: number) => `You guessed ${guess}. The hardest moment was ${peak}.`,
    eased: (peak: number, end: number) =>
      `The hardest moment was ${peak}. At the end it was ${end}.`,
    days: (label: string, n: number) => `${label}: ${count(n, "day")}`,
    part: (label: string, days: number, of: number) => `${label}: ${days} of ${count(of, "day")}`,
    then: (use: string) => `When you first rated it: ${use}.`,
    now: (use: string) => `The last time: ${use}.`,
  },
  label: {
    weekday: (day: number) => WEEKDAYS[day]!,
    dayPart: (part: DayPart) => DAY_PART[part].label,
    place: (place: Place) => PLACE[place].label,
    belief: (belief: Belief) => beliefLabels[belief].label,
  },
  /** The two rows of days for a feeling. */
  feelingDays: { those: "Something tempted you or came in", others: "Other days" },
  part: (n: number, of: number) => `${n} of ${count(of, "day")}`,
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
