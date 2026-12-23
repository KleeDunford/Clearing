import {
  applyChanges,
  emptyData,
  FLOWERS,
  GLADE_SPOTS,
  gladeView,
  BLOOM_DAYS,
  journalDateFor,
  MAX_PATCHES,
  nextMilestone,
  PARTS,
  rewardPractice,
  rewardReflection,
  rewardSummary,
  THINGS,
  VISITOR_NAMES,
  VISITORS,
} from "@clearing/core";
import {
  answerText,
  describeGlade,
  glade,
  milestoneLine,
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
    "In the clearing, the spring is full, and the robin has come to drink. You have 3 new seeds.",
  );
  expect(rewardLine(rewardSummary(after, after))).toBe("");
  expect(rewardLine(rewardSummary(before, applyChanges(before, rewardPractice(before, now))))).toBe(
    "",
  );
  expect(
    rewardLine({
      seeds: 4,
      springFilled: true,
      visitors: ["heron", "robin", "fox"],
      milestones: [{ kind: "journal", at: 14 }],
      parts: ["pond"],
    }),
  ).toBe(
    "In the clearing, the spring is full, and the heron, the robin, and the fox have come to drink. " +
      "There’s a path to the pond now. You’ve looked back on 14 evenings. You have 4 new seeds.",
  );
  const nothing = { seeds: 0, springFilled: false, visitors: [], milestones: [], parts: [] };
  expect(rewardLine({ ...nothing, parts: ["orchard"] })).toBe(
    "In the clearing, there’s a path to the orchard now.",
  );
  expect(rewardLine({ ...nothing, seeds: 2, milestones: [{ kind: "practice", at: 3 }] })).toBe(
    "You’ve practiced 3 times. You have 2 new seeds for the clearing.",
  );
  const two = [3, 7].map((at) => ({ kind: "journal" as const, at }));
  expect(rewardLine({ ...nothing, milestones: [...two, { kind: "practice", at: 1 }] })).toBe(
    "You’ve looked back on 7 evenings. That’s your first practice.",
  );
  expect(milestoneLine(nextMilestone(after, "journal"))).toBe(
    "At 3 evenings in all: 2 seeds. You’ve looked back on 1 so far.",
  );
  expect(milestoneLine(nextMilestone(after, "practice"))).toBe("At your first practice: 2 seeds.");
  expect(describeGlade(gladeView(after, journalDateFor(now)))).toBe(
    "A clearing in the woods. The spring is full. The robin is here. In the clearing: a basket. 4 open spots.",
  );
});

test("the numbers in the words match the rules", () => {
  expect(BLOOM_DAYS).toBe(14); // "about two weeks"
  expect(GLADE_SPOTS).toBe(5); // "There are five spots"
  expect(MAX_PATCHES).toBe(3); // "Three patches are in bloom"
  expect([THINGS, PARTS, FLOWERS].map((x) => x.length)).toEqual([8, 4, 4]);
});
