/** The house rules for words (docs/build/BRIEF.md §3), checked on these four features. */
import { CHECK_IN_QUESTIONS, ROOM_KINDS, ROOM_USES, SAFETY_ITEMS } from "@clearing/core";
import type { Headline, LessOffer, PatternUnit } from "@clearing/core";
import { lessWords, patternWords, WEEKDAYS } from ".";
import { checkInWords } from "../check-in";
import { roomWords } from "../rooms";
import { safetyWords } from "../safety";

const UNITS: PatternUnit[] = [
  "sessions",
  "temptedDays",
  "placeDays",
  "pauseDays",
  "beliefDays",
  "feelingDays",
  "ratings",
  "weeks",
  "checks",
];
const headlines: Headline[] = [
  { code: "easier", easier: 7, of: 10 },
  { code: "falls", by: 1.2 },
  { code: "roomBetter", roomId: "r", from: 2, to: 3 },
  { code: "helped", reframeId: "x", times: 2 },
  { code: "weeks", weeks: 6 },
  { code: "weekday", weekday: 6, isToday: true },
  { code: "weekday", weekday: 1, isToday: false },
  { code: "place", place: "curbside" },
  { code: "dayPart", dayPart: "night" },
  { code: "belief", belief: "responsibility" },
  { code: "feeling", feeling: "lonely" },
];
const offers: LessOffer[] = [
  { kind: "fewerReminders", lookBacks: 22, keep: [0, 1, 4] },
  { kind: "fewerReminders", lookBacks: 24, keep: [] },
  { kind: "shorterLookBack", lookBacks: 45 },
  { kind: "nextHabit", settled: "reflect", next: "pause" },
  { kind: "nextHabit", settled: "safe", next: "sort" },
  { kind: "nextHabit", settled: "safe", next: null },
];
const guess = (easier: number, averageGap: number, averageFall: number | null) =>
  patternWords.guess
    .summary({ sessions: Array(4).fill({}), easier, same: 0, harder: 0, averageGap, averageFall })
    .join(" ");

/** Every plain string, plus what the small functions say for ordinary values. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
}
const said = [
  ...strings([patternWords, checkInWords, roomWords, safetyWords, lessWords]),
  ...headlines.map((h) => patternWords.headline(h, "Kitchen")),
  ...offers.flatMap((o) => strings(lessWords.offer(o))),
  ...CHECK_IN_QUESTIONS.flatMap((id) =>
    (["easier", "same", "harder"] as const).map((c) => checkInWords.trend.change(id, c, "January")),
  ),
  guess(3, 2.3, 2),
  guess(0, -1.6, null),
  guess(4, 0.2, 0),
  ...UNITS.map((unit) => patternWords.waitingFor({ unit, have: 1, need: 3 })),
  ...ROOM_USES.map((use) => roomWords.card.use(use)),
  patternWords.rooms.summary(4, 2),
  patternWords.when.dayPart.missing(3),
  patternWords.headline({ code: "helped", reframeId: "gone", times: 2 }),
  roomWords.rate.ask("Kitchen"),
  safetyWords.list.summary(0, 0),
  safetyWords.list.summary(0, 3),
  safetyWords.list.summary(4, 1),
];

test("nothing shames, pushes, promises or shouts", () => {
  const never =
    /hoard|clutter|\bjunk(?! mail)|\bmess|dirty|\blazy|addict|failure|\bshould\b|\bjust\b|simply|\bonly\b|journey|empower|unlock|streak|missed|\bcure|diagnos|proven|buried|[—!]|\bscore of/i;
  expect(said.filter((s) => never.test(s))).toEqual([]);
  expect(said.filter((s) => !s.trim() || /undefined|null|NaN/.test(s))).toEqual([]);
});

test("numbers read as sentences", () => {
  expect(patternWords.headline(headlines[0]!)).toBe(
    "7 of the last 10 times you rated it, sorting was easier than you guessed.",
  );
  expect(guess(3, 2.3, 2)).toBe(
    "On average, the hardest moment was about 2 points lower than you guessed. It was easier than you guessed 3 of 4 times. By the end, it had come down by about 2 points.",
  );
  // The headline has said how far it falls, so the chart under it says the rest.
  const fell = { sessions: [], easier: 0, same: 0, harder: 0, averageGap: 0, averageFall: 2 };
  expect(patternWords.guess.summary(fell, "falls")).toEqual([
    "On average, the hardest moment was about what you guessed.",
  ]);
  expect(patternWords.waitingFor({ unit: "sessions", have: 2, need: 3 })).toBe(
    "This appears after 1 more time you sort and rate how it felt.",
  );
  expect(lessWords.offer(offers[0]!).body).toContain("Sundays, Mondays and Thursdays");
  expect(patternWords.when.place.missing(0)).toBe("");
  expect(patternWords.when.place.missing(1)).toBe("On 1 other day, no place was written down.");
  expect(patternWords.when.route.missing(2)).toBe(
    "On 2 other days, how it came to you wasn’t written down.",
  );
  expect(patternWords.when.route.summary("bought")).toBe("Buying comes up most often.");
  expect(patternWords.when.route.summary("gift")).toBe("Gifts come up most often.");
  expect(
    patternWords.pulls.summary({ days: 9, top: "memory", counts: [{ key: "memory", count: 6 }] }),
  ).toBe("“It holds a memory” came up most, on 6 of the 9 days you marked one.");
  expect(WEEKDAYS[6]).toBe("Saturday");
});

test("every room starts with something safer to do, and every safety item says who to call", () => {
  for (const kind of ROOM_KINDS) {
    const { steps, purposes } = roomWords.kinds[kind];
    const lastSafe = steps.map((s) => s.safety).lastIndexOf(true);
    expect(steps[0]!.safety).toBe(true);
    expect(steps.slice(0, lastSafe).every((s) => s.safety)).toBe(true);
    expect(purposes.length).toBeGreaterThanOrEqual(3);
  }
  for (const item of SAFETY_ITEMS) {
    expect(safetyWords.items[item].fixes.length).toBeGreaterThanOrEqual(3);
    expect(safetyWords.items[item].call).not.toBe("");
  }
  expect(safetyWords.intro.body).toContain("Eleven");
  expect(SAFETY_ITEMS).toHaveLength(11);
});
