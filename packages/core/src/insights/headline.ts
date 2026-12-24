import { patchMain, profileOf } from "../data";
import { ownRules } from "../reframes";
import { daysBetween, journalDateFor, weekdayOf } from "../time";
import type {
  Belief,
  Change,
  Data,
  DateKey,
  DayPart,
  Feeling,
  Id,
  Ms,
  Place,
  RoomUse,
} from "../types";
import { most } from "./pattern";
import type { Pattern, PatternCount } from "./pattern";
import {
  feelingsAround,
  guessVsReal,
  howItEased,
  roomsOverTime,
  whatHelped,
  whatPulls,
  whenItComesIn,
} from "./selectors";
import type { EasedSession, GuessedSession } from "./selectors";

/** Some days out of all the days that say. */
export interface PartOf {
  days: number;
  of: number;
}

/** How a room was the first time they said, and the last time. */
export interface RoomThenNow {
  roomId: Id;
  from: RoomUse;
  to: RoomUse;
}

/** When or where things tempt them: the ones a rule can be about, and worth a word on Today. */
export type Tempting =
  | { code: "weekday"; weekday: number; isToday: boolean; counts: PatternCount<number>[] }
  | { code: "place"; place: Place; counts: PatternCount<Place>[] }
  /** `afterMidnight`: at night, and on most of those nights after twelve. */
  | { code: "dayPart"; dayPart: DayPart; afterMidnight: boolean; counts: PatternCount<DayPart>[] };

/**
 * One true and useful thing in their notes, with the numbers its small drawing shows. The words are
 * in content/patterns, and a test there reads each sentence against these numbers.
 */
export type Finding =
  /** `bothWays`: easier and harder equally often. `every`: no sort they rated is left out. */
  | {
      code: "easier" | "harder" | "asGuessed" | "bothWays";
      times: number;
      sessions: GuessedSession[];
      every: boolean;
    }
  | { code: "eased"; times: number; sessions: EasedSession[]; every: boolean }
  | Tempting
  /** Every room they have said it about more than once, in their own order. */
  | { code: "rooms"; rooms: RoomThenNow[] }
  /** `compared`: how often on those days, against the other days. A hair's breadth is "same". */
  | {
      code: "feeling";
      feeling: Feeling;
      compared: "more" | "same" | "less";
      those: PartOf;
      others: PartOf;
    }
  | { code: "belief"; belief: Belief; counts: PatternCount<Belief>[] }
  | { code: "helped"; reframeId: Id; times: number }
  | NoLonger;

/** They have read here that one came up most, and now none does. */
export type NoLonger = { code: "noLonger" } & (
  | { topic: "weekday"; counts: PatternCount<number>[] }
  | { topic: "place"; counts: PatternCount<Place>[] }
  | { topic: "dayPart"; counts: PatternCount<DayPart>[] }
  | { topic: "belief"; counts: PatternCount<Belief>[] }
);

export type Headline = Finding;

/** `clear`: it stands out right now, so it is worth a place on a page about something else too. */
interface Found {
  finding: Finding;
  clear: boolean;
}

/** One of each kind first, then what is left of each. */
const inTurn = (kinds: Found[][]): Finding[] =>
  [...kinds.flatMap((kind) => kind.slice(0, 1)), ...kinds.flatMap((kind) => kind.slice(1))].map(
    ({ finding }) => finding,
  );

function kindsOf(data: Data, today: DateKey): Found[][] {
  const known = new Set(profileOf(data).patternsShown);
  return [
    sorting(data, known),
    whenTempted(data, today, known),
    rooms(data, today),
    feelings(data, today, [...known]),
    belief(data, today, known),
    helped(data),
  ];
}

/**
 * What the page of patterns says, always in the same order: one about sorting, one about when things
 * tempt them, one about their rooms, a feeling, a thought, and what is left over of each after that.
 *
 * A pattern comes in once it clearly stands out. After they have read it (`rememberPatterns`) it
 * stays, and says what the numbers under it say now: gone without a word, it would look like good
 * news held back. What has evened out comes last.
 */
export function findings(data: Data, today: DateKey): Finding[] {
  const all = inTurn(kindsOf(data, today));
  const even = (f: Finding) =>
    f.code === "noLonger" ||
    f.code === "bothWays" ||
    (f.code === "feeling" && f.compared !== "more");
  return [...all.filter((f) => !even(f)), ...all.filter(even)];
}

/**
 * At most two of what clearly stands out, for a page that has other things to say. Nobody opens the
 * app to be met by a room that got harder, so of the rooms it has the ones that got better.
 */
export const headline = (data: Data, today: DateKey): Finding[] =>
  inTurn(kindsOf(data, today).map((kind) => kind.filter(({ clear }) => clear)))
    .slice(0, 2)
    .map((f) =>
      f.code === "rooms" ? { ...f, rooms: f.rooms.filter(({ from, to }) => to > from) } : f,
    );

/** How a pattern that can go quiet is remembered. Null for one that is there as long as its notes. */
function keyOf(f: Finding): string | null {
  switch (f.code) {
    case "eased":
    case "weekday":
    case "place":
    case "dayPart":
    case "belief":
      return f.code;
    case "feeling":
      return `${FEELING}${f.feeling}`;
    default:
      return null;
  }
}
const FEELING = "feeling-";

/** They have these in front of them. None is taken away again. */
export function rememberPatterns(data: Data, shown: readonly Finding[], now: Ms): Change[] {
  const before = profileOf(data).patternsShown ?? [];
  const fresh = shown.flatMap((f) => keyOf(f) ?? []).filter((key) => !before.includes(key));
  if (!fresh.length) return [];
  return [patchMain(data, "profile", { patternsShown: [...before, ...fresh] }, now)];
}

/* ------------------------------------------------------ a rule, and once on Today */

/**
 * What a rule can be about, small enough for an address: "weekday-6". It holds no words, because
 * addresses end up in a browser's history. A rule made from it keeps it (`OwnWords.about`).
 */
export function ruleAbout(f: Finding): string | null {
  switch (f.code) {
    case "weekday":
      return `weekday-${f.weekday}`;
    case "place":
      return `place-${f.place}`;
    case "dayPart":
      return `dayPart-${f.dayPart}`;
    case "feeling":
      return `feeling-${f.feeling}`;
    default:
      return null;
  }
}

/** The rules to start from for one address, which are words: `ruleIdeas` in content/patterns. */
export type RuleIdeas = (about: string) => readonly string[];

/** The latest rule they made about this: from its page, or one of its ideas. Null when there is none. */
export function ruleMade(data: Data, f: Finding, ideas: RuleIdeas): string | null {
  const about = ruleAbout(f);
  if (!about) return null;
  const made = ownRules(data).find((r) => r.about === about || ideas(about).includes(r.text));
  return made?.text ?? null;
}

/**
 * A pattern worth knowing, for Today: where things tempt them most, when, or both, the place first.
 * On one day, once: the rule that fits is of use the next evening, not after somebody happens to
 * look at the page of patterns. Null after that day, once they have read it on that page, and once
 * they have a rule about it. `ruleAbout` of the first one is what the rule is about.
 */
export function worthKnowing(data: Data, today: DateKey, ideas: RuleIdeas): Tempting[] | null {
  const { patternsShown = [], patternToday } = profileOf(data);
  const already = patternToday?.on === today ? patternToday.keys : null;
  const here = whenTempted(data, today, new Set())
    .map(({ finding }) => finding as Tempting)
    .filter((f) => (already ? already.includes(f.code) : !patternsShown.includes(f.code)));
  const fresh = here.filter((f) => !ruleMade(data, f, ideas));
  // They have just made the rule. What is left of it doesn't come up in its place.
  if (already && fresh.length < here.length) return null;
  const place = fresh.find((f) => f.code === "place");
  const dayPart = fresh.find((f) => f.code === "dayPart");
  const both = [place, dayPart].filter((f) => f !== undefined);
  return both.length ? both : fresh.length ? fresh.slice(0, 1) : null;
}

/** It is on Today now. It stays there until the day is over, and doesn't come back. */
export function noteWorthKnowing(data: Data, shown: readonly Tempting[], now: Ms): Change[] {
  const { patternsShown = [], patternToday } = profileOf(data);
  const on = journalDateFor(now);
  if (!shown.length || patternToday?.on === on) return [];
  const keys = shown.map((f) => f.code);
  return [
    patchMain(
      data,
      "profile",
      {
        patternToday: { on, keys },
        patternsShown: [...new Set([...patternsShown, ...keys])],
      },
      now,
    ),
  ];
}

/* --------------------------------------------------------------- one kind at a time */

/** Three times and more than half: "2 of the last 3" could go the other way next time. */
const mostly = (times: number, of: number) => times >= 3 && times * 2 > of;

function sorting(data: Data, known: ReadonlySet<string>): Found[] {
  const found: Found[] = [];
  const guess = guessVsReal(data);
  if (guess.ready) {
    const { sessions, every, easier, harder, averageGap } = guess;
    const same = sessions.length - easier - harder;
    const [code, times] =
      easier === harder && easier >= same
        ? (["bothWays", easier] as const)
        : easier > harder && easier >= same
          ? (["easier", easier] as const)
          : harder > easier && harder >= same
            ? (["harder", harder] as const)
            : (["asGuessed", same] as const);
    const far = (code === "easier" ? averageGap : -averageGap) >= 1;
    const clear = (code === "easier" || code === "harder") && mostly(times, sessions.length) && far;
    found.push({ finding: { code, times, sessions, every }, clear });
  }
  const eased = howItEased(data);
  if (eased.ready) {
    const { sessions, every, eased: times, averageFall } = eased;
    const clear = mostly(times, sessions.length) && averageFall >= 1;
    const one = { finding: { code: "eased" as const, times, sessions, every }, clear };
    // Before "harder than you guessed", because it is the rest of that story.
    if (clear && found[0]?.finding.code === "harder") found.unshift(one);
    else if (clear || known.has("eased")) found.push(one);
  }
  return found;
}

/**
 * The one to name. A clear one has to stand out. One they have read about stays by its name for as
 * long as it, or another, came up most: the numbers are right under it. "none" is a tie at the top.
 */
function toName<K>(
  part: Pattern<{ counts: PatternCount<K>[]; top: K | null }>,
  known: boolean,
): { key: K; clear: boolean } | "none" | null {
  if (!part.ready) return null;
  if (part.top !== null) return { key: part.top, clear: true };
  if (!known) return null;
  const key = most(part.counts);
  // "Somewhere else" is not one place.
  return key === null || key === "other" ? "none" : { key, clear: false };
}

/** A place first, because a rule can be about it. On the weekday itself, that comes before it. */
function whenTempted(data: Data, today: DateKey, known: ReadonlySet<string>): Found[] {
  const { weekday, place, dayPart } = whenItComesIn(data, today);
  const found: Found[] = [];
  const where = toName(place, known.has("place"));
  if (place.ready && where) {
    const { counts } = place;
    found.push(
      where === "none"
        ? noLonger({ topic: "place", counts })
        : { finding: { code: "place", place: where.key, counts }, clear: where.clear },
    );
  }
  const day = toName(weekday, known.has("weekday"));
  if (weekday.ready && day) {
    const { counts } = weekday;
    if (day === "none") found.push(noLonger({ topic: "weekday", counts }));
    else {
      const isToday = day.key === weekdayOf(today);
      const finding = { code: "weekday", weekday: day.key, isToday, counts } as const;
      found[isToday ? "unshift" : "push"]({ finding, clear: day.clear });
    }
  }
  const when = toName(dayPart, known.has("dayPart"));
  if (dayPart.ready && when) {
    const { counts } = dayPart;
    if (when === "none") found.push(noLonger({ topic: "dayPart", counts }));
    else {
      const nights = counts.find(({ key }) => key === "night")!.count;
      const afterMidnight = when.key === "night" && dayPart.afterMidnight * 3 >= nights * 2;
      const finding = { code: "dayPart", dayPart: when.key, afterMidnight, counts } as const;
      found.push({ finding, clear: when.clear });
    }
  }
  return found;
}

type Topic<T> = T extends NoLonger ? Omit<T, "code"> : never;
const noLonger = (about: Topic<NoLonger>): Found => ({
  finding: { code: "noLonger", ...about } as NoLonger,
  clear: false,
});

const LATELY = 30;

/**
 * All in one, once a rating has moved. One that got harder is said as plainly as one that got better,
 * on this page. It is worth a place elsewhere while the last one they rated is better, and lately.
 */
function rooms(data: Data, today: DateKey): Found[] {
  const lines = roomsOverTime(data).flatMap(({ room: { id: roomId }, line }) =>
    line.ready ? [{ roomId, ...line }] : [],
  );
  if (lines.every(({ points, from }) => points.every(({ use }) => use === from))) return [];
  const [last] = lines
    .map(({ points, from, to }) => ({ on: points.at(-1)!.journalDate, better: to > from }))
    .sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
  return [
    {
      finding: {
        code: "rooms",
        rooms: lines.map(({ roomId, from, to }) => ({ roomId, from, to })),
      },
      clear: last!.better && daysBetween(last!.on, today) <= LATELY,
    },
  ];
}

const MOST_FEELINGS = 3;
/** Two shares this close are about as often. */
const LEVEL = 0.05;

/** The one that stands out, and then the ones they have been shown before, the latest first. */
function feelings(data: Data, today: DateKey, known: readonly string[]): Found[] {
  const around = feelingsAround(data, today);
  if (!around.ready || !around.enough) return [];
  const { counts, top, days, otherDays } = around;
  const before = known
    .filter((key) => key.startsWith(FEELING))
    .map((key) => key.slice(FEELING.length));
  return [...new Set([top, ...before.reverse()])]
    .flatMap((feeling) => counts.find(({ key }) => key === feeling) ?? [])
    .slice(0, MOST_FEELINGS)
    .map(({ key, count, other }) => {
      const by = count / days - other / otherDays;
      return {
        finding: {
          code: "feeling",
          feeling: key,
          compared: Math.abs(by) <= LEVEL ? "same" : by > 0 ? "more" : "less",
          those: { days: count, of: days },
          others: { days: other, of: otherDays },
        },
        clear: key === top,
      };
    });
}

function belief(data: Data, today: DateKey, known: ReadonlySet<string>): Found[] {
  const pulls = whatPulls(data, today);
  const one = toName(pulls, known.has("belief"));
  if (!pulls.ready || !one) return [];
  const { counts } = pulls;
  if (one === "none") return [noLonger({ topic: "belief", counts })];
  return [{ finding: { code: "belief", belief: one.key, counts }, clear: one.clear }];
}

function helped(data: Data): Found[] {
  const [first] = whatHelped(data);
  return first && first.times >= 2
    ? [
        {
          finding: { code: "helped", reframeId: first.id, times: first.times },
          clear: true,
        },
      ]
    : [];
}
