import { patchMain, profileOf } from "../data";
import { daysBetween, weekdayOf } from "../time";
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
import type { PatternCount } from "./pattern";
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

/**
 * One true and useful thing in their notes, with the numbers its small drawing shows. The words are
 * in content/patterns. `isToday` is for the weekday it is now.
 */
export type Finding =
  | { code: "easier" | "harder" | "asGuessed"; times: number; sessions: GuessedSession[] }
  /** Easier and harder equally often. */
  | { code: "bothWays"; times: number; sessions: GuessedSession[] }
  | { code: "eased"; times: number; sessions: EasedSession[] }
  | { code: "weekday"; weekday: number; isToday: boolean; counts: PatternCount<number>[] }
  | { code: "place"; place: Place; counts: PatternCount<Place>[] }
  /** `afterMidnight`: at night, and on most of those nights after twelve. */
  | { code: "dayPart"; dayPart: DayPart; afterMidnight: boolean; counts: PatternCount<DayPart>[] }
  /** Against the first time they rated it. `roomSame`: it changed, and is back where it began. */
  | { code: "roomBetter" | "roomHarder" | "roomSame"; roomId: Id; from: RoomUse; to: RoomUse }
  /** `more`: clearly more often on those days. False once it was, and isn't now. */
  | { code: "feeling"; feeling: Feeling; more: boolean; those: PartOf; others: PartOf }
  | { code: "belief"; belief: Belief; counts: PatternCount<Belief>[] }
  | { code: "helped"; reframeId: Id; times: number }
  | NoLonger;

/** They have read here that one stood out, and now none does. */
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
 * tempt them, one about a room, a feeling, a thought, and what is left over of each after that.
 *
 * A pattern comes in once it clearly stands out. After they have read it (`rememberPatterns`) it
 * stays, and says what is true now: gone without a word, it would look like good news held back.
 * What no longer stands out, or is back where it was, comes last.
 */
export function findings(data: Data, today: DateKey): Finding[] {
  const all = inTurn(kindsOf(data, today));
  const over = (f: Finding) =>
    f.code === "noLonger" || f.code === "roomSame" || (f.code === "feeling" && !f.more);
  return [...all.filter((f) => !over(f)), ...all.filter(over)];
}

/** At most two of what clearly stands out, for a page that has other things to say. */
export const headline = (data: Data, today: DateKey): Finding[] =>
  inTurn(kindsOf(data, today).map((kind) => kind.filter(({ clear }) => clear))).slice(0, 2);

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

/** Three times and more than half: "2 of the last 3" could go the other way next time. */
const mostly = (times: number, of: number) => times >= 3 && times * 2 > of;

function sorting(data: Data, known: ReadonlySet<string>): Found[] {
  const found: Found[] = [];
  const guess = guessVsReal(data);
  if (guess.ready) {
    const { sessions, easier, harder, averageGap } = guess;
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
    found.push({ finding: { code, times, sessions }, clear });
  }
  const eased = howItEased(data);
  if (eased.ready) {
    const { sessions, eased: times, averageFall } = eased;
    const clear = mostly(times, sessions.length) && averageFall >= 1;
    const one = { finding: { code: "eased" as const, times, sessions }, clear };
    // Before "harder than you guessed", because it is the rest of that story.
    if (clear && found[0]?.finding.code === "harder") found.unshift(one);
    else if (clear || known.has("eased")) found.push(one);
  }
  return found;
}

/** A place first, because a rule can be about it. On the weekday itself, that comes before it. */
function whenTempted(data: Data, today: DateKey, known: ReadonlySet<string>): Found[] {
  const { weekday, place, dayPart } = whenItComesIn(data, today);
  const found: Found[] = [];
  if (place.ready && place.top)
    found.push(clearly({ code: "place", place: place.top, counts: place.counts }));
  else if (place.ready && known.has("place"))
    found.push(noLonger({ topic: "place", counts: place.counts }));
  if (weekday.ready && weekday.top !== null) {
    const isToday = weekday.top === weekdayOf(today);
    const day = clearly({
      code: "weekday",
      weekday: weekday.top,
      isToday,
      counts: weekday.counts,
    });
    if (isToday) found.unshift(day);
    else found.push(day);
  } else if (weekday.ready && known.has("weekday"))
    found.push(noLonger({ topic: "weekday", counts: weekday.counts }));
  if (dayPart.ready && dayPart.top) {
    const { top, counts } = dayPart;
    const nights = counts.find(({ key }) => key === "night")!.count;
    const afterMidnight = top === "night" && dayPart.afterMidnight * 3 >= nights * 2;
    found.push(clearly({ code: "dayPart", dayPart: top, afterMidnight, counts }));
  } else if (dayPart.ready && known.has("dayPart"))
    found.push(noLonger({ topic: "dayPart", counts: dayPart.counts }));
  return found;
}

const clearly = (finding: Finding): Found => ({ finding, clear: true });
type Topic<T> = T extends NoLonger ? Omit<T, "code"> : never;
const noLonger = (about: Topic<NoLonger>): Found => ({
  finding: { code: "noLonger", ...about } as NoLonger,
  clear: false,
});

const LATELY = 30;

/**
 * Every room whose rating has moved since the first, the one they rated last first. One that got
 * harder is said as plainly as one that got better, on this page. Today only brings the good news of
 * the last weeks: nobody opens the app to be met by the other.
 */
function rooms(data: Data, today: DateKey): Found[] {
  return roomsOverTime(data)
    .flatMap(({ room: { id }, line }) => {
      if (!line.ready) return [];
      const { points, from, to } = line;
      if (points.every(({ use }) => use === from)) return [];
      const code = to > from ? "roomBetter" : to < from ? "roomHarder" : "roomSame";
      const on = points.at(-1)!.journalDate;
      return [{ on, finding: { code, roomId: id, from, to } as const }];
    })
    .sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0))
    .map(({ on, finding }, i) => ({
      finding,
      clear: i === 0 && finding.code === "roomBetter" && daysBetween(on, today) <= LATELY,
    }));
}

const MOST_FEELINGS = 3;

/** The one that stands out, and then the ones they have been shown before, the latest first. */
function feelings(data: Data, today: DateKey, known: readonly string[]): Found[] {
  const around = feelingsAround(data, today);
  if (!around.ready) return [];
  const { counts, top, days, otherDays } = around;
  const before = known
    .filter((key) => key.startsWith(FEELING))
    .map((key) => key.slice(FEELING.length));
  return [...new Set([top, ...before.reverse()])]
    .flatMap((feeling) => counts.find(({ key }) => key === feeling) ?? [])
    .slice(0, MOST_FEELINGS)
    .map(({ key, count, other }) => ({
      finding: {
        code: "feeling",
        feeling: key,
        more: key === top,
        those: { days: count, of: days },
        others: { days: other, of: otherDays },
      },
      clear: key === top,
    }));
}

function belief(data: Data, today: DateKey, known: ReadonlySet<string>): Found[] {
  const pulls = whatPulls(data, today);
  if (!pulls.ready) return [];
  const { top, counts } = pulls;
  if (top) return [clearly({ code: "belief", belief: top, counts })];
  return known.has("belief") ? [noLonger({ topic: "belief", counts })] : [];
}

function helped(data: Data): Found[] {
  const [first] = whatHelped(data);
  return first && first.times >= 2
    ? [clearly({ code: "helped", reframeId: first.id, times: first.times })]
    : [];
}
