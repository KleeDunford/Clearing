/**
 * Once there is no lesson left to put forward, Learn has one page a week from the lessons they have
 * read: something they wrote there, with its question, or a page that goes with their last week.
 *
 * The rule: a week starts on Monday, and what it shows stays until the next one. One week it is a
 * line of theirs, the other a page about something that happened in the week before. They take
 * turns, and each has a list of its own that it goes round, so it is never the same twice in a row.
 */
import { list, profileOf } from "../data";
import { somethingCameIn } from "../reflect/ordered";
import { addDays, dayNumber, weekdayOf } from "../time";
import type { Data, DateKey } from "../types";
import type { Lesson } from ".";
import { cardsFor } from "./cards";

/**
 * What a page goes with. `quiet` is for the week of their own words, when they have written none:
 * those pages are never shown in the other week.
 */
export type LessonMoment = "tempted" | "cameIn" | "sorted" | "away" | "quiet";

export interface PageAgain<D extends Lesson> {
  day: D;
  card: D["cards"][number];
  /** What they wrote there. Null when it is the page itself that is worth another look. */
  wrote: { id: string; text: string } | null;
}

/** What they wrote, unless they have changed it or taken it away since, in another place. */
function stillTheirs(data: Data, id: string, savesTo: string | undefined, text: string): boolean {
  if (savesTo === undefined) return true;
  if (savesTo === "profile.why") return profileOf(data).why === text;
  return data.ownWords[`course:${id}`]?.text === text;
}

/** What happened on these days. When they wrote nothing at all, they were away. */
function momentsIn(data: Data, from: DateKey, to: DateKey): Set<LessonMoment> {
  const within = ({ date }: { date: DateKey }) => date >= from && date <= to;
  const on = (r: { journalDate: DateKey }) => within({ date: r.journalDate });
  const days = Object.keys(data.reflections).filter((date) => within({ date }));
  const moments = new Set<LessonMoment>();
  if (list(data, "pauses").some((p) => !p.practiceTrip && on(p))) moments.add("tempted");
  if (days.some((date) => somethingCameIn(data, data.reflections[date]!))) moments.add("cameIn");
  if (list(data, "sorts").some((s) => !s.firstTry && on(s))) moments.add("sorted");
  if (!moments.size && !days.length) moments.add("away");
  return moments;
}

export function pageAgain<D extends Lesson>(
  data: Data,
  days: readonly D[],
  today: DateKey,
): PageAgain<D> | null {
  const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
  const week = Math.floor(dayNumber(monday) / 7);
  const pages = days
    .filter((day) => day.audience === "me" && data.course[day.id]?.completedAt)
    .sort((a, b) => a.number - b.number)
    .flatMap((day) => cardsFor(day, data.course[day.id]!.answers).map((card) => ({ day, card })));
  const next = (all: readonly PageAgain<D>[]) => all[Math.floor(week / 2) % all.length] ?? null;
  const about = (fits: (moment: LessonMoment) => boolean) =>
    pages.flatMap((page): PageAgain<D>[] =>
      page.card.goesWith && fits(page.card.goesWith) ? [{ ...page, wrote: null }] : [],
    );

  if (week % 2) {
    const moments = momentsIn(data, addDays(monday, -7), addDays(monday, -1));
    return next(about((m) => moments.has(m))) ?? next(about((m) => m !== "quiet"));
  }
  const lines = pages.flatMap((page) =>
    page.card.blocks.flatMap((block): PageAgain<D>[] => {
      if (block.type !== "write" || !block.id) return [];
      const text = String(data.course[page.day.id]!.answers[block.id] ?? "").trim();
      return text && stillTheirs(data, block.id, block.savesTo, text)
        ? [{ ...page, wrote: { id: block.id, text } }]
        : [];
    }),
  );
  return next(lines) ?? next(about((m) => m === "quiet"));
}
