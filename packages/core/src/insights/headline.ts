import { daysBetween, weekdayOf } from "../time";
import type { Belief, Data, DateKey, DayPart, Feeling, Id, Place, RoomUse } from "../types";
import {
  feelingsAround,
  guessVsReal,
  practiceOverTime,
  roomsOverTime,
  whatHelped,
  whatPulls,
  whenItComesIn,
} from "./selectors";

/** One sentence worth reading now. The words are in content/patterns `headline`. */
export type Headline =
  | { code: "easier"; easier: number; of: number; gap: number }
  | { code: "falls"; by: number }
  | { code: "roomBetter"; roomId: Id; from: RoomUse; to: RoomUse }
  | { code: "helped"; reframeId: Id; times: number }
  | { code: "weeks"; weeks: number }
  | { code: "weekday"; weekday: number; isToday: boolean }
  | { code: "place"; place: Place }
  | { code: "dayPart"; dayPart: DayPart }
  | { code: "belief"; belief: Belief }
  | { code: "feeling"; feeling: Feeling };

/**
 * At most two: something the person has shown they can do, then something worth noticing. The order
 * inside each is the order of use, with today's own weekday first. Empty while nothing is ready.
 */
export function headline(data: Data, today: DateKey): Headline[] {
  return [shownYouCan(data, today), worthNoticing(data, today)].filter((h) => h !== null);
}

function shownYouCan(data: Data, today: DateKey): Headline | null {
  const guess = guessVsReal(data);
  if (guess.ready && guess.averageGap >= 0.5 && guess.easier * 2 > guess.sessions.length)
    return {
      code: "easier",
      easier: guess.easier,
      of: guess.sessions.length,
      gap: guess.averageGap,
    };
  if (guess.ready && (guess.averageFall ?? 0) >= 1)
    return { code: "falls", by: guess.averageFall! };

  for (const { room, line } of roomsOverTime(data)) {
    const last = line.ready && line.points[line.points.length - 1];
    if (last && line.to > line.from && daysBetween(last.journalDate, today) <= 30)
      return { code: "roomBetter", roomId: room.id, from: line.from, to: line.to };
  }
  const helped = whatHelped(data)[0];
  if (helped && helped.times >= 2)
    return { code: "helped", reframeId: helped.id, times: helped.times };

  const practice = practiceOverTime(data);
  return practice.ready ? { code: "weeks", weeks: practice.total } : null;
}

function worthNoticing(data: Data, today: DateKey): Headline | null {
  const { weekday, place, dayPart } = whenItComesIn(data, today);
  const day = weekday.ready ? weekday.top : null;
  if (day === weekdayOf(today)) return { code: "weekday", weekday: day, isToday: true };
  if (place.ready && place.top && place.top !== "other") return { code: "place", place: place.top };
  if (dayPart.ready && dayPart.top) return { code: "dayPart", dayPart: dayPart.top };
  if (day !== null) return { code: "weekday", weekday: day, isToday: false };

  const pulls = whatPulls(data, today, 30);
  if (pulls.ready && pulls.top) return { code: "belief", belief: pulls.top };
  const feelings = feelingsAround(data, today);
  if (feelings.ready && feelings.top) return { code: "feeling", feeling: feelings.top };
  return null;
}
