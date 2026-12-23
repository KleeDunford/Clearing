import { daysBetween, weekdayOf } from "../time";
import type { Belief, Data, DateKey, DayPart, Feeling, Id, Place, RoomUse } from "../types";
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
  | { code: "easier"; times: number; by: number; sessions: GuessedSession[] }
  | { code: "harder"; times: number; by: number; sessions: GuessedSession[] }
  | { code: "eased"; times: number; by: number; sessions: EasedSession[] }
  | { code: "weekday"; weekday: number; isToday: boolean; counts: PatternCount<number>[] }
  | { code: "place"; place: Place; counts: PatternCount<Place>[] }
  | { code: "dayPart"; dayPart: DayPart; counts: PatternCount<DayPart>[] }
  | { code: "roomBetter"; roomId: Id; from: RoomUse; to: RoomUse; uses: RoomUse[] }
  | { code: "feeling"; feeling: Feeling; those: PartOf; others: PartOf }
  | { code: "belief"; belief: Belief; counts: PatternCount<Belief>[] }
  | { code: "helped"; reframeId: Id; times: number };

export type Headline = Finding;

/**
 * Everything worth saying, the most useful first: one about sorting, one about when things tempt
 * them, one about a room, a feeling, a thought. What is left over of each comes after that. Nothing
 * is here that doesn't clearly stand out, so there is never a "no day stands out" to read.
 */
export function findings(data: Data, today: DateKey): Finding[] {
  const kinds = [
    sorting(data),
    whenTempted(data, today),
    room(data, today),
    feeling(data, today),
    belief(data, today),
    helped(data),
  ];
  return [...kinds.flatMap((kind) => kind.slice(0, 1)), ...kinds.flatMap((kind) => kind.slice(1))];
}

/** At most two, for a page that has other things to say. */
export const headline = (data: Data, today: DateKey): Finding[] =>
  findings(data, today).slice(0, 2);

/** Three times and more than half: "2 of the last 3" could go the other way next time. */
const mostly = (times: number, of: number) => times >= 3 && times * 2 > of;

function sorting(data: Data): Finding[] {
  const found: Finding[] = [];
  const guess = guessVsReal(data);
  const eased = howItEased(data);
  if (guess.ready) {
    const { sessions, easier, averageGap } = guess;
    if (mostly(easier, sessions.length) && averageGap >= 1)
      found.push({ code: "easier", times: easier, by: averageGap, sessions });
  }
  if (eased.ready && mostly(eased.eased, eased.sessions.length) && eased.averageFall >= 1) {
    const { sessions, eased: times, averageFall: by } = eased;
    found.push({ code: "eased", times, by, sessions });
  }
  if (guess.ready) {
    const { sessions, harder, averageGap } = guess;
    if (mostly(harder, sessions.length) && averageGap <= -1)
      found.push({ code: "harder", times: harder, by: -averageGap, sessions });
  }
  return found;
}

/** A place first, because a rule can be about it. On the weekday itself, that comes before it. */
function whenTempted(data: Data, today: DateKey): Finding[] {
  const { weekday, place, dayPart } = whenItComesIn(data, today);
  const found: Finding[] = [];
  if (place.ready && place.top)
    found.push({ code: "place", place: place.top, counts: place.counts });
  if (weekday.ready && weekday.top !== null) {
    const isToday = weekday.top === weekdayOf(today);
    const day = { code: "weekday" as const, weekday: weekday.top, isToday, counts: weekday.counts };
    if (isToday) found.unshift(day);
    else found.push(day);
  }
  if (dayPart.ready && dayPart.top)
    found.push({ code: "dayPart", dayPart: dayPart.top, counts: dayPart.counts });
  return found;
}

const LATELY = 30;

/** One room at most: the one they rated last. */
function room(data: Data, today: DateKey): Finding[] {
  const better = roomsOverTime(data).flatMap(({ room: { id }, line }) => {
    if (!line.ready || line.to <= line.from) return [];
    const on = line.points[line.points.length - 1]!.journalDate;
    if (daysBetween(on, today) > LATELY) return [];
    const uses = line.points.map((p) => p.use);
    return [{ on, code: "roomBetter" as const, roomId: id, from: line.from, to: line.to, uses }];
  });
  return better
    .sort((a, b) => (a.on < b.on ? 1 : -1))
    .slice(0, 1)
    .map(({ on: _, ...found }) => found);
}

function feeling(data: Data, today: DateKey): Finding[] {
  const around = feelingsAround(data, today);
  const top = around.ready && around.counts.find((c) => c.key === around.top);
  if (!around.ready || !top) return [];
  const those = { days: top.count, of: around.days };
  const others = { days: top.other, of: around.otherDays };
  return [{ code: "feeling", feeling: top.key, those, others }];
}

function belief(data: Data, today: DateKey): Finding[] {
  const pulls = whatPulls(data, today);
  return pulls.ready && pulls.top
    ? [{ code: "belief", belief: pulls.top, counts: pulls.counts }]
    : [];
}

function helped(data: Data): Finding[] {
  const [first] = whatHelped(data);
  return first && first.times >= 2
    ? [{ code: "helped", reframeId: first.id, times: first.times }]
    : [];
}
