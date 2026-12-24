/** The house rules for words (docs/build/BRIEF.md §3), checked on these four features. */
import {
  CHECK_IN_QUESTIONS,
  ROOM_KINDS,
  ROOM_USES,
  ruleAbout,
  SAFETY_ITEMS,
  SAFETY_PLACES,
} from "@clearing/core";
import type { Headline, LessOffer } from "@clearing/core";
import { lessWords, patternWords, ruleIdeas, WEEKDAYS } from ".";
import type { Named } from ".";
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
  { code: "easier", times: 3, sessions: sorts, every: true },
  { code: "harder", times: 4, sessions: sorts, every: true },
  { code: "eased", times: 4, sessions: sorts, every: false },
  { code: "eased", times: 0, sessions: sorts, every: true },
  { code: "asGuessed", times: 3, sessions: sorts, every: false },
  { code: "bothWays", times: 1, sessions: sorts, every: true },
  {
    code: "rooms",
    rooms: ["l", "k", "b"].map((roomId, i) => ({ roomId, from: 2, to: i < 2 ? 3 : 2 })),
  },
  { code: "rooms", rooms: [{ roomId: "m", from: 2, to: 1 }] },
  {
    code: "rooms",
    rooms: [
      { roomId: "o", from: 4, to: 3 },
      { roomId: "l", from: 2, to: 5 },
    ],
  },
  {
    code: "rooms",
    rooms: [
      { roomId: "b", from: 2, to: 2 },
      { roomId: "m", from: 3, to: 3 },
    ],
  },
  { code: "helped", reframeId: "x", times: 2 },
  { code: "weekday", weekday: 6, isToday: true, counts: [] },
  { code: "weekday", weekday: 1, isToday: false, counts: [] },
  { code: "place", place: "curbside", counts: [] },
  { code: "dayPart", dayPart: "night", afterMidnight: false, counts: [] },
  { code: "dayPart", dayPart: "night", afterMidnight: true, counts: [] },
  { code: "belief", belief: "responsibility", counts: [] },
  ...(["more", "same", "less"] as const).map((compared) => ({
    code: "feeling" as const,
    feeling: "lonely" as const,
    compared,
    those: { days: 5, of: 7 },
    others: { days: 1, of: 9 },
  })),
  ...(["weekday", "place", "dayPart", "belief"] as const).map((topic) => ({
    code: "noLonger" as const,
    topic,
    counts: [],
  })),
];
const named: Named = {
  thought: "It was hard, and I did it.",
  rooms: {
    l: { name: "Living room", kind: "living" },
    k: { name: "Kitchen", kind: "kitchen" },
    b: { name: "Bedroom", kind: "bedroom" },
    m: { name: "Mom’s room", kind: "bedroom" },
    o: { name: "The back room", kind: "other" },
  },
};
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
    patternWords.headline(h, named),
    // Some have nothing under the drawing, or nothing to do about them.
    ...[patternWords.action(h), patternWords.note(h)].filter(Boolean),
    patternWords.topic(h),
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

const says = (code: Headline["code"], nth = 0) =>
  patternWords.headline(headlines.filter((h) => h.code === code)[nth]!, named);

test("numbers read as sentences, and say which times they are about", () => {
  expect(says("easier")).toBe(
    "Sorting was easier than you guessed, 3 of the last 4 times you said how it felt.",
  );
  expect(says("harder")).toBe(
    "The last 4 times you said how it felt, sorting was harder than you guessed.",
  );
  expect(says("asGuessed")).toBe(
    "Sorting was as hard as you guessed, 3 of the last 4 times you made a guess and said how it felt.",
  );
  expect(says("bothWays")).toBe(
    "Of the last 4 times you said how it felt, sorting was easier than you guessed 1 time and harder 1 time.",
  );
  expect(patternWords.placeMost({ place: "thrift", days: 4, of: 7 })).toBe(
    "So far, things have tempted you most often at thrift stores and yard sales: on 4 of the 7 days when you said where.",
  );
  expect(lessWords.offer(offers[0]!).body).toContain("Sundays, Mondays and Thursdays");
  expect(WEEKDAYS[6]).toBe("Saturday");
});

test("all the rooms are in one row, and one that got harder is said as plainly as the others", () => {
  expect(says("rooms")).toBe(
    "The living room and the kitchen work better than when you started. The bedroom is the same.",
  );
  expect(says("rooms", 1)).toBe("Mom’s room is harder to use than when you started.");
  expect(says("rooms", 2)).toBe(
    "The living room works better than when you started. The back room is harder to use.",
  );
  expect(says("rooms", 3)).toBe("The bedroom and Mom’s room are the same as when you started.");
});

test("for Today: where and when in one sentence, and the rule that fits", () => {
  const online = { code: "place", place: "online", counts: [] } as const;
  const night = { code: "dayPart", dayPart: "night", afterMidnight: true, counts: [] } as const;
  const { says, rule } = patternWords.worth;
  expect(
    says([
      { ...online, counts: [] },
      { ...night, counts: [] },
    ]),
  ).toBe("Things have tempted you most often online, and most often at night.");
  expect(rule([{ ...online, counts: [] }])).toBe("Things wait in the cart until morning.");
  expect(says([{ ...night, counts: [] }])).toBe(
    "Things have tempted you most often at night, and mostly after midnight.",
  );
  expect(rule([{ ...night, counts: [] }])).toBe("What I want at night waits until morning.");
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
