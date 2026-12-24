/** The house rules for words (docs/build/BRIEF.md §3), checked on these four features. */
import {
  CHECK_IN_QUESTIONS,
  ROOM_KINDS,
  ROOM_USES,
  SAFETY_ITEMS,
  SAFETY_PLACES,
} from "@clearing/core";
import type { Headline, LessOffer } from "@clearing/core";
import { lessWords, patternWords, ruleAbout, ruleIdeas, WEEKDAYS } from ".";
import { checkInWords } from "../check-in";
import { roomWords } from "../rooms";
import { safetyWords } from "../safety";

const sorts = [8, 7, 6, 8].map((guess, i) => ({
  id: `s${i}`,
  journalDate: "2027-01-05",
  area: "",
  guess: guess as 8,
  peak: 5 as const,
  end: 2 as const,
}));
const headlines: Headline[] = [
  { code: "easier", times: 3, sessions: sorts },
  { code: "harder", times: 4, sessions: sorts },
  { code: "eased", times: 4, sessions: sorts },
  { code: "eased", times: 0, sessions: sorts },
  { code: "asGuessed", times: 3, sessions: sorts },
  { code: "bothWays", times: 1, sessions: sorts },
  { code: "roomBetter", roomId: "r", from: 2, to: 3 },
  { code: "roomHarder", roomId: "r", from: 2, to: 1 },
  { code: "roomSame", roomId: "r", from: 2, to: 2 },
  { code: "helped", reframeId: "x", times: 2 },
  { code: "weekday", weekday: 6, isToday: true, counts: [] },
  { code: "weekday", weekday: 1, isToday: false, counts: [] },
  { code: "place", place: "curbside", counts: [] },
  { code: "dayPart", dayPart: "night", afterMidnight: false, counts: [] },
  { code: "dayPart", dayPart: "night", afterMidnight: true, counts: [] },
  { code: "belief", belief: "responsibility", counts: [] },
  ...[true, false].map((more) => ({
    code: "feeling" as const,
    feeling: "lonely" as const,
    more,
    those: { days: 5, of: 7 },
    others: { days: 1, of: 9 },
  })),
  ...(["weekday", "place", "dayPart", "belief"] as const).map((topic) => ({
    code: "noLonger" as const,
    topic,
    counts: [],
  })),
];
const isRoom = (h: Headline) => h.code.startsWith("room");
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
    patternWords.headline(h),
    // Some have nothing under the drawing, or nothing to do about them.
    ...[patternWords.action(h), patternWords.note(h)].filter(Boolean),
    ...(isRoom(h) ? [] : [patternWords.topic(h)]),
    ...ruleIdeas(ruleAbout(h) ?? ""),
  ]),
  ...["shop", "online", "thrift", "freeTable", "person", "home"].flatMap((p) =>
    ruleIdeas(`place-${p}`),
  ),
  ...["midday", "evening"].flatMap((p) => ruleIdeas(`dayPart-${p}`)),
  patternWords.placeMost({ place: "thrift", days: 4, of: 7 }),
  patternWords.placeMost({ place: "person", days: 3, of: 3 }),
  ...offers.flatMap((o) => strings(lessWords.offer(o))),
  ...CHECK_IN_QUESTIONS.flatMap((id) =>
    (["easier", "harder"] as const).map((c) => checkInWords.questions[id].change[c]("January")),
  ),
  ...ROOM_USES.map((use) => roomWords.card.use(use)),
  patternWords.headline({ code: "helped", reframeId: "gone", times: 2 }),
  roomWords.rate.ask("Kitchen"),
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
  expect(patternWords.headline(headlines[5]!)).toBe(
    "Of the last 4 times, sorting was easier than you guessed 1 time and harder 1 time.",
  );
  expect(patternWords.placeMost({ place: "thrift", days: 4, of: 7 })).toBe(
    "So far, things have tempted you most often at thrift stores and yard sales: on 4 of the 7 days when you said where.",
  );
  expect(lessWords.offer(offers[0]!).body).toContain("Sundays, Mondays and Thursdays");
  expect(WEEKDAYS[6]).toBe("Saturday");
});

test("a room that got harder is said as plainly as one that got better", () => {
  const [better, harder] = ["roomBetter", "roomHarder"].map((code) =>
    patternWords.headline(
      headlines.find((h) => h.code === code)!,
      "Bedroom",
    ),
  );
  expect(better).toBe("Bedroom: this room works better for you than when you first rated it.");
  expect(harder).toBe("Bedroom: this room is harder to use than when you first rated it.");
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
    // What to do about a letter depends on who it is from: safety/letter.ts.
    expect(safetyWords.items[item].fixes.length >= 3).toBe(item !== "housing");
    expect(safetyWords.items[item].call).not.toBe("");
  }
  for (const text of [safetyWords.intro.body, safetyWords.row.start]) expect(text).toContain("ten");
  expect(SAFETY_PLACES).toHaveLength(10);
});
