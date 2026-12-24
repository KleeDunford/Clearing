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
  Room,
  RoomThenNow,
  Tempting,
} from "@clearing/core";
import { ruleAbout } from "@clearing/core";
import { onramp } from "../onramp";
import { beliefLabels } from "../reframes";
import { roomWords } from "../rooms";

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

const capital = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`;

/**
 * Which times a sentence is about. Some sorts have no guess, or nothing about the end, and those are
 * not in it: a sort that was too much, and stopped, is no part of "the last 6 times".
 */
const TIMES = {
  felt: "you said how it felt",
  guess: "you made a guess and said how it felt",
  end: "you said how it felt and how it ended",
};
/** "The last 3 times …, …" when it was every time, and otherwise "…, 5 of the last 6 times …". */
const often = (times: number, of: number, which: string, what: string) =>
  times === of
    ? `The last ${of} times ${which}, ${what}.`
    : `${capital(what)}, ${times} of the last ${of} times ${which}.`;

/** A room in a sentence. One that goes by its usual name is "the kitchen", and any other is as typed. */
const inSentence = ({ name, kind }: Pick<Room, "name" | "kind">) => {
  const usual = roomWords.kinds[kind].name;
  return kind !== "other" && name.toLowerCase() === usual.toLowerCase()
    ? `the ${usual.toLowerCase()}`
    : name.replace(/^The /, "the ");
};

const TOPIC = {
  weekday: "Days of the week",
  place: "Places",
  dayPart: "Time of day",
  belief: "What pulls at you",
};
const COMPARED = { more: "more often", same: "about as often", less: "less often" };
/** "No one … stands out anymore.": two or more came up on as many days. */
const NONE_OF = {
  weekday: "day of the week",
  place: "place",
  dayPart: "time of day",
  belief: "reason",
};
const COUNTED = {
  weekday:
    "Each mark is a day in the last three months when you wrote that something tempted you or came in.",
  place:
    "Each mark is a day in the last three months when you used “Something is tempting me” and said where.",
  dayPart: "Each mark is a day in the last three months when you used “Something is tempting me.”",
  belief: "Each mark is a day in the last three months when you said so.",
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

  /** A few words over each one. */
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
      case "rooms":
        return "Your rooms";
      case "helped":
        return "A thought that helped";
      case "noLonger":
        return TOPIC[h.topic];
      case "weekday":
      case "place":
      case "dayPart":
      case "belief":
        return TOPIC[h.code];
    }
  },

  /**
   * The sentence. It agrees with the numbers drawn under it, whatever they are: `agree.test.ts`.
   * `named` has their rooms, and the marked thought in its own words. Without it the thought is left
   * out, for where it stands beside the sentence already or is gone.
   */
  headline(h: Headline, named: Named = {}): string {
    switch (h.code) {
      case "easier":
      case "harder":
      case "asGuessed": {
        const which = h.every ? TIMES.felt : TIMES.guess;
        const what = { easier: "easier than", harder: "harder than", asGuessed: "as hard as" };
        return often(h.times, h.sessions.length, which, `sorting was ${what[h.code]} you guessed`);
      }
      case "bothWays":
        return `Of the last ${h.sessions.length} times ${h.every ? TIMES.felt : TIMES.guess}, sorting was easier than you guessed ${count(h.times, "time")} and harder ${count(h.times, "time")}.`;
      case "eased": {
        const which = h.every ? TIMES.felt : TIMES.end;
        return h.times
          ? often(
              h.times,
              h.sessions.length,
              which,
              "the hard feeling had come down by the end of a sort",
            )
          : `The last ${h.sessions.length} times ${which}, the hard feeling hadn’t come down by the end of a sort.`;
      }
      case "rooms":
        return roomsSaid(h.rooms, named.rooms ?? {});
      case "helped":
        return named.thought
          ? `This thought has helped you ${count(h.times, "time")}: “${named.thought}”`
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
        return `You picked “${FEELING[h.feeling].toLowerCase()}” ${COMPARED[h.compared]} on days when something tempted you or came in${h.compared === "same" ? " as on other days" : ""}.`;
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
        return "“Felt” is the hardest moment.";
      case "feeling":
        return "It counts the days in the last three months when you picked a feeling. It doesn’t say that one led to the other.";
      case "rooms":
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
      case "weekday":
        return `Make a rule for ${WEEKDAYS[h.weekday]}s`;
      case "place":
        return `Make a rule for ${RULE_FOR.place[h.place]}`;
      case "dayPart":
        return `Make a rule for ${RULE_FOR.dayPart[h.dayPart]}`;
      case "feeling":
        return h.compared === "more" ? "Make a rule for days like that" : "";
      case "belief":
      case "helped":
        return "Thoughts that may help";
      // Each room is a way to that room.
      case "rooms":
      case "noLonger":
        return "";
    }
  },
  /** In place of that, once they have made one. */
  yourRule: "Your rule",

  /**
   * For Today, once: where things tempt them most, when, or both, and the rule that fits. `shown` is
   * `worthKnowing`. The words for making it a rule are the ones after a Pause.
   */
  worth: {
    says([first, second]: readonly Tempting[]): string {
      if (first?.code !== "place" || second?.code !== "dayPart")
        return first ? patternWords.headline(first) : "";
      return `Things have tempted you most often ${PLACE[first.place].phrase}, and most often ${DAY_PART[second.dayPart].phrase}.`;
    },
    rule: ([first]: readonly Tempting[]) => ruleIdeas((first && ruleAbout(first)) ?? "")[0] ?? "",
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
    then: (use: string) => `When you started: ${use}.`,
    now: (use: string) => `Now: ${use}.`,
    same: (use: string) => `When you started, and now: ${use}.`,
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

/** Their rooms, and the words of a thought: what a sentence can name. */
export interface Named {
  rooms?: Readonly<Record<string, Pick<Room, "name" | "kind">>>;
  thought?: string;
}

/** "The living room and the kitchen work better than when you started. The bedroom is the same." */
function roomsSaid(all: readonly RoomThenNow[], rooms: NonNullable<Named["rooms"]>): string {
  const where = (fits: (r: RoomThenNow) => boolean) =>
    all.filter(fits).flatMap(({ roomId }) => (rooms[roomId] ? [inSentence(rooms[roomId])] : []));
  const said = [
    [where((r) => r.to > r.from), "works better", "work better", "than when you started"] as const,
    [
      where((r) => r.to < r.from),
      "is harder to use",
      "are harder to use",
      "than when you started",
    ] as const,
    [where((r) => r.to === r.from), "is the same", "are the same", "as when you started"] as const,
  ].filter(([names]) => names.length);
  return said
    .map(
      ([names, one, more, than], i) =>
        `${capital(listed([...names]))} ${names.length > 1 ? more : one}${i ? "" : ` ${than}`}.`,
    )
    .join(" ");
}

/** Rules to start from for what `ruleAbout` says. None for an address this version doesn't know. */
export function ruleIdeas(about = ""): string[] {
  const [kind, key = ""] = about.split("-");
  if (kind === "weekday" && WEEKDAYS[Number(key)]) return dayRules(WEEKDAYS[Number(key)]!);
  if (kind === "place" && Object.hasOwn(PLACE_RULES, key)) return PLACE_RULES[key as Place];
  if (kind === "dayPart" && Object.hasOwn(DAY_PART, key))
    return key === "night"
      ? ["What I want at night waits until morning.", "At night nothing goes in the cart."]
      : partRules(key === "midday" ? "middle of the day" : key);
  if (kind === "feeling" && Object.hasOwn(FEELING, key)) return feelingRules(key);
  return [];
}

/* ------------------------------------------------------------ needing it less */

/** A habit goes by the one name it has everywhere. */
const habit = (key: HabitKey) => onramp.roadmap.habits[key].title;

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
          body: `You looked back on ${count(offer.lookBacks, "evening")} in the last eight weeks. You know how this goes. It could be one page now: what you did that day.`,
          yes: "Make it shorter",
          no: "Keep it as it is",
          done: "Your look-back is shorter now. You can bring the rest back in Settings any time.",
        };
      case "nextHabit":
        return offer.next
          ? {
              // A home can be safe after one afternoon. The others take some weeks.
              title:
                offer.settled === "safe"
                  ? "Does your home feel safe to you now?"
                  : `Is “${habit(offer.settled)}” a habit now?`,
              body: `${offer.settled === "safe" ? "From what you’ve said, nothing pressing is wrong there now." : "From what you’ve written down, it’s becoming one."} The next of your five habits is “${habit(offer.next)}”.`,
              yes: "Yes",
              no: "Not yet",
              done: `Next: ${habit(offer.next)}. Everything else stays open to you.`,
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
