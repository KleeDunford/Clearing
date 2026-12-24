import {
  addDays,
  applyChanges,
  emptyData,
  FLOWERS,
  gladeView,
  NOTE_DAYS,
  put,
  BLOOM_DAYS,
  journalDateFor,
  BIRD_DAYS,
  feedBirds,
  PARTS,
  rewardPractice,
  rewardReflection,
  rewardSummary,
  seedBalance,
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
  springLine,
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
    /\b(clearing|just|simply|only|should|clutter\w*|hoard\w*|junk|mess|messy|dirty|lazy|addict\w*|fail\w*|journey|empower\w*|unlock\w*|missed you|hurry up|streak|glade|sessions?)\b|[!—–]|\p{Extended_Pictographic}/iu;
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
  const gives = { kind: "gives", thingId: "umbrella", before: 0 } as const;
  const asks = { kind: "asks", thingId: "stoneDish", before: 0 } as const;
  expect(offerText("owl", gives)).toContain("an umbrella");
  expect(offerText("fox", asks)).toContain("the stone dish");
  const { presents, given, kept, thanks } = VISITOR_WORDS.fox;
  expect(answerText("fox", gives, "accept")).toBe(presents[0]!.accepted);
  expect(answerText("fox", gives, "decline")).toBe(presents[0]!.declined);
  expect(answerText("fox", asks, "passOn")).toBe(given);
  expect(answerText("fox", asks, "decline")).toBe(kept);
  expect(thankYouNote("fox", "kite")).toBe(thanks.kite);
  expect(theVisitor("traveler")).toBe("the traveler");
});

test.each(VISITOR_NAMES)("%s has three speeches for presents, for any of the things", (id) => {
  const { presents } = VISITOR_WORDS[id];
  expect(presents).toHaveLength(3);
  for (const thingId of THINGS)
    presents.forEach((present, before) => {
      const offer = { kind: "gives", thingId, before } as const;
      expect(offerText(id, offer)).toContain(` ${THING_WORDS[thingId].a}`);
      expect(words(offerText(id, offer))).toBeLessThanOrEqual(40);
      expect(answerText(id, offer, "accept")).toBe(present.accepted);
      expect(answerText(id, offer, "decline")).toBe(present.declined);
    });
  const fourth = { kind: "gives", thingId: "kite", before: 3 } as const;
  expect(offerText(id, fourth)).toBe(offerText(id, { ...fourth, before: 0 }));
});

test("the spring has another line each day, and none twice in a week", () => {
  const week = Array.from({ length: 7 }, (_, i) => springLine("full", addDays("2027-01-05", i)));
  expect(new Set(week).size).toBe(7);
  for (let i = 0; i < 30; i++)
    expect(springLine("low", addDays("2027-01-05", i))).toMatch(/when you look back on a day\.$/);
  // A clock that was never set.
  expect(springLine("full", "1970-01-01")).toBe(glade.spring.full[0]);
});

test("the end of the look-back says what happened in a line", () => {
  const now = new Date("2027-01-05T20:00:00").getTime();
  const before = emptyData();
  const after = applyChanges(before, rewardReflection(before, "2027-01-05", now));
  expect(rewardLine(rewardSummary(before, after))).toBe(
    "In the woods, the spring is full, and the robin has come to drink.",
  );
  expect(rewardLine(rewardSummary(after, after))).toBe("");
  expect(rewardLine(rewardSummary(before, applyChanges(before, rewardPractice(before, now))))).toBe(
    "",
  );
  const nothing = {
    springFilled: false,
    visitors: [],
    evenings: null,
    parts: [],
    flowers: [],
    birds: false,
  };
  expect(
    rewardLine({
      springFilled: true,
      visitors: ["heron", "robin", "fox"],
      evenings: 14,
      parts: ["pond"],
      flowers: ["poppies", "heather"],
      birds: false,
    }),
  ).toBe(
    "In the woods, the spring is full, and the heron, the robin, and the fox have come to drink. " +
      "You’ve looked back on 14 evenings, and there’s a path to the pond now, and poppies and heather have come up.",
  );
  expect(rewardLine({ ...nothing, parts: ["orchard"] })).toBe(
    "In the woods, there’s a path to the orchard now.",
  );
  expect(rewardLine({ ...nothing, birds: true })).toBe("In the woods, small birds have come by.");
  expect(rewardLine({ ...nothing, evenings: 30, flowers: ["heather"] })).toBe(
    "You’ve looked back on 30 evenings. In the woods, heather has come up.",
  );
  expect(describeGlade(gladeView(after, journalDateFor(now)))).toBe(
    "A spring in the woods. It’s full. The robin is here. Beside it: a basket.",
  );
  const fed = applyChanges(after, feedBirds(after, now));
  expect(describeGlade(gladeView(fed, journalDateFor(now)))).toContain("Small birds");
});

test("no page of the woods has a price, a limit, or a number of seeds", () => {
  const { visitors: _, stories: __, ...rest } = glade;
  expect(everyString(rest).filter((s) => /\d|\bseeds\b|enough|at most/.test(s))).toEqual([]);
  // A seed is nothing to go and look at, so an afternoon of sorting announces nothing here.
  const now = new Date("2027-01-05T20:00:00").getTime();
  const sorted: Change = put("sorts", {
    id: "s",
    createdAt: now,
    updatedAt: now,
    journalDate: journalDateFor(now),
  } as SortSession);
  const start = applyChanges(emptyData(), [sorted]);
  const practiced = applyChanges(start, rewardPractice(start, now));
  expect(seedBalance(practiced)).toBe(1);
  expect(rewardLine(rewardSummary(start, practiced))).toBe("");
  expect(glade.something.now(["birds"])).toBe("Seed for the birds");
  expect(glade.something.now(["birds", "meal", "flowers"])).toBe(
    "Seed for the birds, a meal, or flowers",
  );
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
  expect([THINGS, PARTS, FLOWERS].map((x) => x.length)).toEqual([8, 4, 4]);
});
