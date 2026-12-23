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
  GuessVsReal,
  HabitKey,
  Headline,
  LessOffer,
  Place,
  PatternUnit,
  Route,
  WhatPulls,
} from "@clearing/core";
import { beliefLabels } from "../reframes";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const points = (n: number) => `about ${count(Math.round(Math.abs(n)), "point")}`;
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

const DAY_PART: Record<DayPart, { label: string; hours: string; phrase: string }> = {
  morning: { label: "Morning", hours: "5 to 11 am", phrase: "in the morning" },
  midday: { label: "Midday", hours: "11 am to 2 pm", phrase: "in the middle of the day" },
  afternoon: { label: "Afternoon", hours: "2 to 6 pm", phrase: "in the afternoon" },
  evening: { label: "Evening", hours: "6 to 10 pm", phrase: "in the evening" },
  night: { label: "Night", hours: "10 pm to 5 am", phrase: "at night" },
};

// The labels for places and feelings are the ones the Pause and the look-back use, so people
// meet their own answers here. Change them together.
const PLACE: Record<Place, { label: string; phrase: string }> = {
  shop: { label: "In a store", phrase: "in stores" },
  online: { label: "Online", phrase: "online" },
  thrift: { label: "Thrift store or yard sale", phrase: "at thrift stores and yard sales" },
  curbside: { label: "By the curb", phrase: "by the curb" },
  freeTable: { label: "Free table or giveaway", phrase: "at free tables and giveaways" },
  person: { label: "Someone offered it", phrase: "when someone offers you something" },
  home: { label: "At home", phrase: "at home" },
  other: { label: "Somewhere else", phrase: "somewhere else" },
};

/** These cover things left behind as well as things that came in, so none of them says "bought". */
const ROUTE: Record<Route, string> = {
  bought: "Buying",
  free: "Free things",
  gift: "Gifts",
  found: "Found things",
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

/** For days whose notes leave something out. `what` finishes the sentence. */
const notSaid = (n: number, what: string) =>
  n === 0 ? "" : `On ${count(n, "other day")}, ${what}.`;

/* --------------------------------------------------------------------- words */

export const patternWords = {
  title: "Patterns",
  intro:
    "Everything here comes from what you’ve written down. It shows what has been, not what will be.",
  /** Above the headline sentences. */
  source: "From what you’ve written down",
  empty: {
    title: "Your patterns will show up here",
    body: "As you look back in the evening, pause, and practice letting go, this page fills in. There’s nothing extra to do.",
    button: "Look back on today",
  },
  /** Some notes, but not enough yet for any picture. What each one needs is listed below it. */
  early: {
    title: "You’ve made a start",
    body: "A pattern needs a few days of notes behind it. These come first.",
  },
  /** Above the pictures that need more notes, at the end of the page. */
  waiting: { title: "More will show as you go", rest: "What else will show here" },
  /** Beside the headline when today is the weekday that stands out. */
  openPause: "Start a Pause",
  /** Every chart can be read as a list instead. */
  showList: "Show as a list",
  showChart: "Show as a chart",
  /** Read aloud in place of the two above, since there are several on the page. */
  showFor: (button: string, chart: string) => `${button}: ${chart}`,

  /** Under a chart's title, in place of the chart. */
  waitingFor({ unit, have, need }: { unit: PatternUnit; have: number; need: number }): string {
    const more = need - have;
    return `This appears after ${more} more ${WAITING_FOR[unit][more === 1 ? 0 : 1]}.`;
  },

  /**
   * `name`: the room's name for "roomBetter", the thought's own words for "helped". Leave it out if
   * they have deleted the thought since.
   */
  headline(h: Headline, name = ""): string {
    switch (h.code) {
      case "easier":
        if (h.easier === h.of)
          return `The last ${h.of} times you rated it, sorting was easier than you guessed.`;
        return `${h.easier} of the last ${h.of} times you rated it, sorting was easier than you guessed.`;
      case "falls":
        return `On average, the discomfort has come down by ${points(h.by)} out of 10 by the time you finish sorting.`;
      case "roomBetter":
        return `${name}: this room works better for you than when you first rated it. It went from ${h.from} to ${h.to}, out of 5.`;
      case "helped":
        return name
          ? `This thought has helped you ${count(h.times, "time")}: “${name}”`
          : `One thought has helped you ${count(h.times, "time")}.`;
      case "weeks":
        return `You’ve practiced in ${count(h.weeks, "different week")} so far.`;
      case "weekday":
        return h.isToday
          ? `Things have tempted you or come in most often on ${WEEKDAYS[h.weekday]}s, and that’s today. A Pause is there if you want one.`
          : `Things have tempted you or come in most often on ${WEEKDAYS[h.weekday]}s.`;
      case "place":
        return `Things have tempted you most often ${PLACE[h.place].phrase}.`;
      case "dayPart":
        return `Things have tempted you most often ${DAY_PART[h.dayPart].phrase}.`;
      case "belief":
        return `What has pulled at you most in the last 30 days: “${beliefLabels[h.belief].label}”.`;
      case "feeling":
        return `You wrote “${FEELING[h.feeling].toLowerCase()}” more often on days when something tempted you or came in than on other days.`;
    }
  },

  guess: {
    title: "Was it as hard as you guessed?",
    /** Between one session in words and the picture of them all, where that one is shaded. */
    about: "Each line below is one time you sorted. The one above is shaded.",
    /** The two ends of the discomfort rating, in the words the Sort session asks with. */
    axis: { top: "10: the most I can imagine", bottom: "0: not at all" },
    series: { guess: "Your guess", peak: "Hardest moment", end: "At the end" },
    /** The two arrows that move from one session to another. */
    earlier: "The time before",
    later: "The next time",
    /** For a session with no name for its area. */
    noArea: "One time you sorted",
    /** For a session with no rating at the end. */
    notRated: "Not rated",
    /** Short sentences, one or more. `said` is the headline above, so its fact isn't repeated. */
    summary(
      { sessions, easier, averageGap, averageFall }: GuessVsReal,
      said?: Headline["code"],
    ): string[] {
      const n = sessions.length;
      const lines = [
        averageGap >= 0.5
          ? `On average, the hardest moment was ${points(averageGap)} lower than you guessed.`
          : averageGap <= -0.5
            ? `On average, the hardest moment was ${points(averageGap)} higher than you guessed. A smaller area or an easier kind of thing is always open to you.`
            : "On average, the hardest moment was about what you guessed.",
      ];
      if (easier > 0 && said !== "easier")
        lines.push(
          easier === n
            ? `It was easier than you guessed all ${n} times.`
            : `It was easier than you guessed ${easier} of ${n} times.`,
        );
      if (averageFall !== null && averageFall >= 0.5 && said !== "falls")
        lines.push(`By the end, it had come down by ${points(averageFall)}.`);
      return lines;
    },
    row: (s: { date: string; area: string; guess: number; peak: number; end: number | null }) =>
      [
        s.area ? `${s.date}, ${s.area}.` : `${s.date}.`,
        `You guessed ${s.guess}. The hardest moment was ${s.peak}.`,
        s.end === null ? "" : `At the end it was ${s.end}.`,
      ]
        .filter(Boolean)
        .join(" "),
  },

  when: {
    title: "When things tempt you",
    about:
      "The last 90 days, from your Pauses and your look-backs. This counts days, not how many things.",
    weekday: {
      title: "Day of the week",
      label: (day: number) => WEEKDAYS[day]!,
      short: (day: number) => WEEKDAYS_SHORT[day]!,
      summary: (top: number | null) =>
        top === null ? "No one day stands out." : `${WEEKDAYS[top]}s come up most often.`,
    },
    dayPart: {
      title: "Time of day",
      label: (part: DayPart) => DAY_PART[part].label,
      hours: (part: DayPart) => DAY_PART[part].hours,
      summary: (top: DayPart | null) =>
        top === null
          ? "No one time of day stands out."
          : `It comes up most often ${DAY_PART[top].phrase}.`,
      missing: (n: number) => notSaid(n, "no time of day was written down"),
    },
    place: {
      title: "Place",
      label: (place: Place) => PLACE[place].label,
      summary: (top: Place | null) =>
        top === null ? "No one place stands out." : `It comes up most often ${PLACE[top].phrase}.`,
      missing: (n: number) => notSaid(n, "no place was written down"),
    },
    route: {
      title: "How it comes to you",
      label: (route: Route) => ROUTE[route],
      summary: (top: Route | null) =>
        top === null
          ? "No one way stands out."
          : `${ROUTE[top]} ${top === "bought" ? "comes" : "come"} up most often.`,
      missing: (n: number) => notSaid(n, "how it came to you wasn’t written down"),
    },
    row: (label: string, n: number) => `${label}: ${count(n, "day")}`,
  },

  pulls: {
    title: "What pulls at you",
    about: "The kinds of thought you marked, counted in days.",
    range: { 30: "Last 30 days", 90: "Last 90 days" },
    rangeLabel: "How far back",
    label: (belief: Belief) => beliefLabels[belief].label,
    detail: (belief: Belief) => beliefLabels[belief].detail,
    summary({ top, counts, days }: WhatPulls): string {
      if (top === null) return "No one thought stands out.";
      const on = counts.find((c) => c.key === top)?.count ?? 0;
      return `“${beliefLabels[top].label}” came up most, on ${on} of the ${days} days you marked one.`;
    },
    row: (belief: Belief, n: number) => `${beliefLabels[belief].label}: ${count(n, "day")}`,
    /** Opens the thoughts that answer this belief. */
    button: "Thoughts that may help",
  },

  helped: {
    title: "Thoughts that have helped",
    about: "The ones you marked while pausing or sorting.",
    times: (n: number) =>
      n === 1 ? "Helped once" : n === 2 ? "Helped twice" : `Helped ${n} times`,
    empty: "When a thought helps you, mark it. It will be here when you want it again.",
  },

  feelings: {
    title: "Feelings when things tempt you",
    about: "What you felt on days when something tempted you or came in, next to your other days.",
    series: { those: "Something tempted you or came in", others: "Other days" },
    /** At the end of a bar. */
    part: (n: number, days: number) => `${n} of ${days} ${days === 1 ? "day" : "days"}`,
    /** When there are more feelings than the chart shows. The list has them all. */
    shown: "The chart shows the four that came up most.",
    label: (feeling: Feeling) => FEELING[feeling],
    summary: (top: Feeling | null) =>
      top === null
        ? "No one feeling stands out."
        : `You wrote “${FEELING[top].toLowerCase()}” more often on those days than on other days.`,
    row: (feeling: Feeling, n: number, days: number, other: number, otherDays: number) =>
      otherDays === 0
        ? `${FEELING[feeling]}: ${n} of ${count(days, "day")}`
        : `${FEELING[feeling]}: ${n} of ${count(days, "day")}, and ${other} of ${count(otherDays, "other day")}`,
    /** Always shown with this chart. */
    caution: "These happened on the same day. That doesn’t mean one led to the other.",
  },

  rooms: {
    title: "Your rooms",
    about: "How well you can use each room for what it’s for, from 1 to 5.",
    axis: { top: "5: works the way you want", bottom: "1: can’t be used right now" },
    latest: (use: number | null) => (use === null ? "Not rated yet" : `Now: ${use} of 5`),
    summary: (from: number, to: number) =>
      to > from
        ? `It went from ${from} to ${to} since your first rating.`
        : to < from
          ? `It went from ${from} to ${to} since your first rating. Rooms go up and down. One small step is enough.`
          : `It is at ${to}, the same as your first rating.`,
    row: (date: string, use: number) => `${date}: ${use} of 5`,
    empty: "Add a room and rate it now and then, and its line will show here.",
  },

  practice: {
    title: "Weeks you practiced",
    about: "Looking back, pausing and sorting. Each one counts the same, whatever came of it.",
    series: { lookBacks: "Look-backs", practice: "Pausing and sorting" },
    summary: (total: number) => `You’ve practiced in ${count(total, "different week")} so far.`,
    row: (date: string, lookBacks: number, practice: number) =>
      `Week of ${date}: ${count(lookBacks, "look-back")}, paused or sorted ${count(practice, "time")}`,
    /** When there are more weeks than are shown. */
    shown: (shown: number) => `This shows the latest ${shown}.`,
  },
};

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
