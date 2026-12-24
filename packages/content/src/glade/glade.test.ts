import {
  applyChanges,
  emptyData,
  FLOWERS,
  gladeView,
  NOTE_DAYS,
  put,
  TIN,
  BLOOM_DAYS,
  journalDateFor,
  BIRD_DAYS,
  feedBirds,
  PARTS,
  rewardPractice,
  rewardReflection,
  rewardSummary,
  THINGS,
  VISITOR_NAMES,
  VISITORS,
} from "@clearing/core";
import type { Change, SortSession } from "@clearing/core";
import {
  answerText,
  describeGlade,
  glade,
  offerText,
  rewardLine,
  thankYouNote,
  theVisitor,
  visitText,
  VISITOR_WORDS,
  THING_WORDS,
  PART_WORDS,
  FLOWER_WORDS,
} from ".";

const words = (text: string) => text.split(/\s+/).length;
const sentences = (text: string) => text.match(/[.?!]+[’”)]*(?=\s|$)/g)?.length ?? 0;

/** Every string, calling the small functions with whichever id or number they understand. */
function everyString(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function")
    return ["robin", "kite", "pond", "poppies", 0, 1, 3].flatMap((arg) => {
      try {
        return everyString(value(arg, "kite")).filter((s) => !/undefined|NaN/.test(s));
      } catch {
        return [];
      }
    });
  return Object.values(value as object).flatMap(everyString);
}
const all = everyString([VISITOR_WORDS, THING_WORDS, PART_WORDS, FLOWER_WORDS, glade]);

test.each(VISITOR_NAMES)("the story of %s has every part, short enough to read tonight", (name) => {
  const v = VISITOR_WORDS[name];
  expect(v.story).toHaveLength(VISITORS[name].chapters);
  for (const part of v.story) {
    expect(sentences(part)).toBeGreaterThanOrEqual(2);
    expect(sentences(part)).toBeLessThanOrEqual(5);
    expect(words(part)).toBeLessThanOrEqual(60);
  }
  for (const line of [...v.company, ...v.after, ...Object.values(v.thanks)])
    expect(words(line)).toBeLessThanOrEqual(35);
});

test("the words keep to the house rules", () => {
  expect(all.length).toBeGreaterThan(300);
  const banned =
    /\b(just|simply|only|should|clutter\w*|hoard\w*|junk|mess|messy|dirty|lazy|addict\w*|fail\w*|journey|empower\w*|unlock\w*|missed you|hurry up|streak|glade|sessions?)\b|[!—–]|\p{Extended_Pictographic}/iu;
  expect(all.filter((s) => banned.test(s))).toEqual([]);
});

test("no line is used twice", () => {
  const lines = Object.values(VISITOR_WORDS).flatMap((v) => everyString(v));
  const twice = lines.filter(
    (s, i) => lines.indexOf(s) !== i && !/kite|robin|pond|poppies|\d/.test(s),
  );
  expect(twice).toEqual([]);
});

test("a visit says its chapter, a small line, or something for after the story", () => {
  const robin = VISITOR_WORDS.robin;
  const says = (chapter: number, line?: number) => visitText({ visitorId: "robin", chapter, line });
  expect(says(3)).toBe(robin.story[3]);
  expect(says(3, 0)).toBe(robin.company[0]);
  expect(says(3, robin.company.length)).toBe(robin.company[0]);
  expect(says(8, 0)).toBe(robin.after[0]);
  expect(says(8, robin.after.length)).toBe(robin.company[0]);
});

test("offers and answers name the thing", () => {
  expect(offerText("owl", "gives", "umbrella")).toContain("an umbrella");
  expect(offerText("fox", "asks", "stoneDish")).toContain("the stone dish");
  const { accepted, declined, given, kept, thanks } = VISITOR_WORDS.fox;
  expect(answerText("fox", "gives", "accept")).toBe(accepted);
  expect(answerText("fox", "gives", "decline")).toBe(declined);
  expect(answerText("fox", "asks", "passOn")).toBe(given);
  expect(answerText("fox", "asks", "decline")).toBe(kept);
  expect(thankYouNote("fox", "kite")).toBe(thanks.kite);
  expect(theVisitor("traveler")).toBe("the traveler");
});

test("the end of the look-back says what happened in a line", () => {
  const now = new Date("2027-01-05T20:00:00").getTime();
  const before = emptyData();
  const after = applyChanges(before, rewardReflection(before, "2027-01-05", now));
  expect(rewardLine(rewardSummary(before, after))).toBe(
    "In the clearing, the spring is full, and the robin has come to drink. The robin brought a few seeds to start with. You have 3.",
  );
  expect(rewardLine(rewardSummary(after, after))).toBe("");
  expect(rewardLine(rewardSummary(before, applyChanges(before, rewardPractice(before, now))))).toBe(
    "",
  );
  const nothing = {
    seeds: 0,
    seedsNow: 7,
    welcome: false,
    springFilled: false,
    visitors: [],
    evenings: null,
    parts: [],
    flowers: [],
  };
  expect(
    rewardLine({
      seeds: 1,
      seedsNow: 16,
      welcome: false,
      springFilled: true,
      visitors: ["heron", "robin", "fox"],
      evenings: 14,
      parts: ["pond"],
      flowers: ["poppies", "heather"],
    }),
  ).toBe(
    "In the clearing, the spring is full, and the heron, the robin, and the fox have come to drink. " +
      "You’ve looked back on 14 evenings, and there’s a path to the pond now, and poppies and heather have come up.",
  );
  expect(rewardLine({ ...nothing, parts: ["orchard"] })).toBe(
    "In the clearing, there’s a path to the orchard now.",
  );
  expect(rewardLine({ ...nothing, seeds: 1 })).toBe("You have 7 seeds for the clearing.");
  expect(rewardLine({ ...nothing, evenings: 30, flowers: ["heather"] })).toBe(
    "You’ve looked back on 30 evenings. In the clearing, heather has come up.",
  );
  expect(describeGlade(gladeView(after, journalDateFor(now)))).toBe(
    "A clearing in the woods. The spring is full. The robin is here. In the clearing: a basket. Some spots are open.",
  );
  const fed = applyChanges(after, feedBirds(after, now));
  expect(describeGlade(gladeView(fed, journalDateFor(now)))).toContain("Small birds");
});

test("whatever says a number of seeds says the one the clearing shows", () => {
  const now = new Date("2027-01-05T20:00:00").getTime();
  const today = journalDateFor(now);
  const sorted: Change = put("sorts", {
    id: "s",
    createdAt: now,
    updatedAt: now,
    journalDate: today,
  } as SortSession);
  // The welcome's small sort comes before the first look-back, and brings a seed of its own.
  const start = applyChanges(emptyData(), [sorted]);
  const practiced = applyChanges(start, rewardPractice(start, now));
  expect(rewardLine(rewardSummary(start, practiced))).toBe("You have 1 seed for the clearing.");
  expect(gladeView(practiced, today).seeds).toBe(1);
  const looked = applyChanges(practiced, rewardReflection(practiced, today, now));
  expect(rewardLine(rewardSummary(practiced, looked))).toMatch(
    /The robin brought a few seeds to start with\. You have 4\.$/,
  );
  expect(gladeView(looked, today).seeds).toBe(4);
  expect(glade.seeds.have(4)).toBe("You have 4 seeds.");
});

test("the way to a story says it is for reading", () => {
  const { read } = glade.visitors;
  expect(read({ visitorId: "robin", seenAt: null })).toBe("Read the robin’s story");
  expect(read({ visitorId: "heron", line: 2, seenAt: null })).toBe("Read what the heron says");
  expect(read({ visitorId: "fox", seenAt: 1 })).toBe("Answer the fox");
});

test("the numbers in the words match the rules", () => {
  expect(BLOOM_DAYS).toBe(14); // "about two weeks"
  expect(BIRD_DAYS).toBe(7); // "about a week"
  expect(NOTE_DAYS).toBe(7); // "A note will come in about a week"
  expect(glade.seeds.more.lines[1]).toContain(` ${TIN} at most`);
  expect([THINGS, PARTS, FLOWERS].map((x) => x.length)).toEqual([8, 4, 4]);
});
