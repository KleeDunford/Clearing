/** The house rules for words (docs/build/BRIEF.md §3), checked on these four features. */
import { CHECK_IN_QUESTIONS, ROOM_KINDS, ROOM_USES, SAFETY_ITEMS } from "@clearing/core";
import type { Headline, LessOffer, PatternUnit } from "@clearing/core";
import { lessWords, patternWords, ruleAbout, ruleIdeas, WEEKDAYS } from ".";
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
const sorts = [8, 7, 6, 8].map((guess, i) => ({
  id: `s${i}`,
  journalDate: "2027-01-05",
  area: "",
  guess: guess as 8,
  peak: 5 as const,
  end: 2 as const,
}));
const headlines: Headline[] = [
  { code: "easier", times: 3, by: 2.3, sessions: sorts },
  { code: "harder", times: 4, by: 1, sessions: sorts },
  { code: "eased", times: 4, by: 3, sessions: sorts },
  { code: "roomBetter", roomId: "r", from: 2, to: 3, uses: [2, 2, 3] },
  { code: "helped", reframeId: "x", times: 2 },
  { code: "weekday", weekday: 6, isToday: true, counts: [] },
  { code: "weekday", weekday: 1, isToday: false, counts: [] },
  { code: "place", place: "curbside", counts: [] },
  { code: "dayPart", dayPart: "night", counts: [] },
  { code: "belief", belief: "responsibility", counts: [] },
  { code: "feeling", feeling: "lonely", those: { days: 5, of: 7 }, others: { days: 1, of: 9 } },
];
const offers: LessOffer[] = [
  { kind: "fewerReminders", lookBacks: 22, keep: [0, 1, 4] },
  { kind: "fewerReminders", lookBacks: 24, keep: [] },
  { kind: "shorterLookBack", lookBacks: 45 },
  { kind: "nextHabit", settled: "reflect", next: "pause" },
  { kind: "nextHabit", settled: "safe", next: "sort" },
  { kind: "nextHabit", settled: "safe", next: null },
];
/** Every plain string, plus what the small functions say for ordinary values. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
}
const said = [
  ...strings([patternWords, checkInWords, roomWords, safetyWords, lessWords]),
  ...headlines.flatMap((h) => [
    patternWords.headline(h, "Kitchen"),
    patternWords.action(h),
    ...(h.code === "helped" ? [] : [patternWords.note(h)]),
    ...ruleIdeas(ruleAbout(h) ?? ""),
  ]),
  ...["shop", "online", "thrift", "freeTable", "person", "home"].flatMap((p) =>
    ruleIdeas(`place-${p}`),
  ),
  ...["midday", "evening"].flatMap((p) => ruleIdeas(`dayPart-${p}`)),
  patternWords.said.uses([2, 3, 4]),
  ...offers.flatMap((o) => strings(lessWords.offer(o))),
  ...CHECK_IN_QUESTIONS.flatMap((id) =>
    (["easier", "same", "harder"] as const).map((c) => checkInWords.trend.change(id, c, "January")),
  ),
  ...UNITS.map((unit) => patternWords.waitingFor({ unit, have: 1, need: 3 })),
  ...ROOM_USES.map((use) => roomWords.card.use(use)),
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
    "Sorting was easier than you guessed, 3 of the last 4 times.",
  );
  expect(patternWords.headline(headlines[1]!)).toBe(
    "The last 4 times, sorting was harder than you guessed.",
  );
  expect(patternWords.note(headlines[0]!)).toContain("about 2 points lower");
  expect(patternWords.note(headlines[1]!)).toContain("about 1 point higher");
  expect(patternWords.waitingFor({ unit: "sessions", have: 2, need: 3 })).toBe(
    "This appears after 1 more time you sort and rate how it felt.",
  );
  expect(lessWords.offer(offers[0]!).body).toContain("Sundays, Mondays and Thursdays");
  expect(WEEKDAYS[6]).toBe("Saturday");
});

test("a rule can start from what a pattern is about, and the address holds no words", () => {
  expect(ruleIdeas("weekday-6")[0]).toBe("On Saturdays I write a list before I go out.");
  for (const h of headlines) {
    const about = ruleAbout(h);
    if (about) {
      expect(about).toMatch(/^[a-zA-Z]+-[a-zA-Z0-9]+$/);
      expect(ruleIdeas(about).length).toBeGreaterThan(1);
    }
  }
  for (const odd of ["", "weekday-9", "place-", "place-toString", "feeling-x", "x-y"])
    expect(ruleIdeas(odd)).toEqual([]);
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
