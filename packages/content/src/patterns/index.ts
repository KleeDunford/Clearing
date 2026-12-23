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

const PLACE: Record<Place, { label: string; phrase: string }> = {
  shop: { label: "Store", phrase: "in stores" },
  online: { label: "Online", phrase: "online" },
  thrift: { label: "Thrift store or yard sale", phrase: "at thrift stores and yard sales" },
  curbside: { label: "Curb", phrase: "at the curb" },
  freeTable: { label: "Free table", phrase: "at free tables" },
  person: { label: "From someone", phrase: "when someone offers you something" },
  home: { label: "At home", phrase: "at home" },
  other: { label: "Somewhere else", phrase: "somewhere else" },
};

const ROUTE: Record<Route, { label: string; top: string }> = {
  bought: { label: "Bought", top: "Buying comes up most often." },
  free: { label: "Free", top: "Free things come up most often." },
  gift: { label: "Gift", top: "Gifts come up most often." },
  found: { label: "Found", top: "Found things come up most often." },
};

const BELIEF: Record<Belief, { label: string; about: string }> = {
  emotional: { label: "The feeling it gives me", about: "Comfort, or a sense of who you are." },
  memory: { label: "The memory in it", about: "Worry that letting go means forgetting." },
  control: { label: "It's mine to decide", about: "Wanting nobody else to choose for you." },
  responsibility: { label: "Not wanting to waste it", about: "It could be useful one day." },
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
  moments: [
    "thing that tempted you or came in, from a pause or a look-back",
    "things that tempted you or came in, from pauses or look-backs",
  ],
  pauses: ["pause", "pauses"],
  weeks: ["week with something written down", "weeks with something written down"],
  beliefDays: [
    "day when you mark what was pulling at you",
    "days when you mark what was pulling at you",
  ],
  feelingDays: [
    "day when something tempts you or comes in and you write down a feeling",
    "days when something tempts you or comes in and you write down a feeling",
  ],
  ratings: ["rating of this room", "ratings of this room"],
  checks: ["monthly check", "monthly checks"],
};

/* --------------------------------------------------------------------- words */

export const patternWords = {
  title: "Patterns",
  intro:
    "Everything here comes from what you've written down. It shows what has been, not what will be.",
  /** Above the headline sentences. */
  source: "From what you've written down",
  empty: {
    title: "Your patterns will show up here",
    body: "As you look back in the evening, pause, and practice letting go, this page fills in. There's nothing extra to do.",
    button: "Look back on today",
  },
  /** Every chart can be read as a list instead. */
  showList: "Show as a list",
  showChart: "Show as a chart",

  /** Under a chart's title, in place of the chart. */
  waitingFor({ unit, have, need }: { unit: PatternUnit; have: number; need: number }): string {
    const more = need - have;
    return `This appears after ${more} more ${WAITING_FOR[unit][more === 1 ? 0 : 1]}.`;
  },

  /** `name`: the room's name for "roomBetter", the thought's own words for "helped". */
  headline(h: Headline, name = ""): string {
    switch (h.code) {
      case "easier":
        return `Letting go was easier than you guessed in ${h.easier} of the last ${h.of} times you sorted.`;
      case "falls":
        return `By the time you finished sorting, the discomfort had come down by ${points(h.by)} out of 10.`;
      case "roomBetter":
        return `${name} works better for you than when you first rated it. It went from ${h.from} to ${h.to}.`;
      case "helped":
        return `This thought has helped you ${count(h.times, "time")}: “${name}”`;
      case "weeks":
        return `You've practiced in ${count(h.weeks, "week")} so far.`;
      case "weekday":
        return h.isToday
          ? `Things have tempted you or come in most often on ${WEEKDAYS[h.weekday]}s, and that's today. The pause is there if you want it.`
          : `Things have tempted you or come in most often on ${WEEKDAYS[h.weekday]}s.`;
      case "place":
        return `Things have tempted you most often ${PLACE[h.place].phrase}.`;
      case "dayPart":
        return `Things have tempted you most often ${DAY_PART[h.dayPart].phrase}.`;
      case "belief":
        return `What has pulled at you most in the last 30 days: “${BELIEF[h.belief].label}”.`;
      case "feeling":
        return `You wrote “${FEELING[h.feeling].toLowerCase()}” more often on days when something tempted you or came in than on other days.`;
    }
  },

  guess: {
    title: "Your guess, and how it was",
    about:
      "Before you sort, you guess how uncomfortable it will be. Afterward you say how hard the hardest moment was, and how it felt at the end.",
    axis: { side: "Discomfort, 0 to 10", bottom: "Each time you sorted, oldest first" },
    series: { guess: "Your guess", peak: "Hardest moment", end: "At the end" },
    /** Short sentences, one or more. Also what a screen reader hears in place of the chart. */
    summary({ sessions, easier, averageGap, averageFall }: GuessVsReal): string[] {
      const n = sessions.length;
      const lines = [
        averageGap >= 0.5
          ? `On average, the hardest moment was ${points(averageGap)} lower than you guessed.`
          : averageGap <= -0.5
            ? `On average, the hardest moment was ${points(averageGap)} higher than you guessed. A smaller area or an easier kind of thing is always open to you.`
            : "On average, the hardest moment was about what you guessed.",
      ];
      if (easier > 0)
        lines.push(
          easier === n
            ? `It was easier than you guessed all ${n} times.`
            : `It was easier than you guessed ${easier} of ${n} times.`,
        );
      if (averageFall !== null && averageFall >= 0.5)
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
    about: "Times you paused, and things that came in, over the last 90 days.",
    axis: { side: "How many times" },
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
    },
    place: {
      title: "Place",
      label: (place: Place) => PLACE[place].label,
      summary: (top: Place | null) =>
        top === null ? "No one place stands out." : `It comes up most often ${PLACE[top].phrase}.`,
    },
    route: {
      title: "How it comes in",
      label: (route: Route) => ROUTE[route].label,
      summary: (top: Route | null) => (top === null ? "No one way stands out." : ROUTE[top].top),
    },
    row: (label: string, n: number) => `${label}: ${count(n, "time")}`,
    /** Under place and time of day, when some moments came from look-backs alone. */
    missing: (n: number) =>
      n === 0
        ? ""
        : `${count(n, "thing")} from your look-backs ${n === 1 ? "isn't" : "aren't"} counted here, because a look-back doesn't ask where or what time.`,
  },

  pulls: {
    title: "What pulls at you",
    about: "The kinds of thought you marked, counted in days.",
    range: { 30: "Last 30 days", 90: "Last 90 days" },
    axis: { side: "Days it came up" },
    label: (belief: Belief) => BELIEF[belief].label,
    detail: (belief: Belief) => BELIEF[belief].about,
    summary({ top, counts, days }: WhatPulls): string {
      if (top === null) return "No one thought stands out.";
      const on = counts.find((c) => c.key === top)?.count ?? 0;
      return `“${BELIEF[top].label}” came up most, on ${on} of ${days} days.`;
    },
    row: (belief: Belief, n: number) => `${BELIEF[belief].label}: ${count(n, "day")}`,
    /** Opens the thoughts that answer this belief. */
    button: "Thoughts that may help",
  },

  helped: {
    title: "Thoughts that have helped",
    about: "The ones you marked while pausing or sorting.",
    times: (n: number) => (n === 1 ? "Helped once" : `Helped ${n} times`),
    empty: "When a thought helps you, mark it. It will be here when you want it again.",
  },

  feelings: {
    title: "Feelings on those days",
    about: "What you felt on days when something tempted you or came in, next to your other days.",
    axis: { side: "Share of days" },
    series: { those: "Something tempted you or came in", others: "Other days" },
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
    caution: "These happened on the same day. That doesn't mean one led to the other.",
  },

  rooms: {
    title: "Your rooms",
    about: "How well you can use each room for what it's for, from 1 to 5.",
    axis: { side: "How well it works, 1 to 5", bottom: "Your ratings, oldest first" },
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
    axis: { side: "How many", bottom: "Weeks with something in them" },
    series: { lookBacks: "Look-backs", practice: "Pausing and sorting" },
    summary: (total: number) => `You've practiced in ${count(total, "week")} so far.`,
    row: (date: string, lookBacks: number, practice: number) =>
      `Week of ${date}: ${count(lookBacks, "look-back")}, paused or sorted ${count(practice, "time")}`,
    /** When there are more weeks than the chart shows. */
    shown: (shown: number) => `The chart shows the latest ${shown}.`,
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
              body: `${looked} It's becoming a habit. Clearing could remind you on ${listed(offer.keep.map((d) => `${WEEKDAYS[d]}s`))}, and leave the other evenings to you.`,
              yes: "Remind me less",
              no: "Keep them as they are",
              done: "Done. You can change this in Settings any time.",
            }
          : {
              title: "Ready to go without the reminder?",
              body: `${looked} You may not need Clearing to ask any more. You can still look back whenever you like.`,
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
              title: "Ready for the next habit?",
              body: `From what you've written down, ${HABIT[offer.settled]} is becoming a habit. The next one on your list is ${HABIT[offer.next]}.`,
              yes: "Move on to the next one",
              no: "Stay with this one",
              done: `Next: ${HABIT[offer.next]}. Everything else stays open to you.`,
            }
          : {
              title: "You may not need Clearing every day",
              body: "From what you've written down, all five habits are becoming yours. That's what Clearing is for. Come when it helps, and leave it alone when it doesn't.",
              yes: "Good to know",
              no: "Keep things as they are",
              done: "Clearing is here whenever you want it.",
            };
    }
  },
};
