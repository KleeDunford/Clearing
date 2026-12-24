import {
  BELIEFS,
  emptyData,
  isForAnyone,
  keepsFirst,
  newPauseDraft,
  pauseReframes,
  rankReframes,
  sortReframes,
} from "@clearing/core";
import type { Belief, Route } from "@clearing/core";
import { DAY_THOUGHTS, REFRAME_CARDS } from ".";

const ROUTES: Route[] = ["bought", "free", "gift", "found"];

test("every card is its own card, in two or three sentences", () => {
  expect(new Set(REFRAME_CARDS.map((c) => c.id)).size).toBe(REFRAME_CARDS.length);
  expect(new Set(REFRAME_CARDS.map((c) => c.title)).size).toBe(REFRAME_CARDS.length);
  const sentences = (body: string) => body.replace(/“.*”/, "quote.").split(/(?<=[.?])\s/).length;
  expect(REFRAME_CARDS.filter((c) => ![2, 3].includes(sentences(c.body))).map((c) => c.id)).toEqual(
    [],
  );
  expect(REFRAME_CARDS.filter((c) => !c.beliefs.length)).toEqual([]);
});

test("whatever comes in and whatever the pull is about, enough cards answer it", () => {
  for (const route of ROUTES)
    for (const belief of BELIEFS) {
      const top = rankReframes(REFRAME_CARDS, emptyData(), {
        moment: "pause",
        route,
        beliefs: [belief],
      });
      expect([route, belief, top.length >= 5]).toEqual([route, belief, true]);
      expect(top.every((c) => c.beliefs.includes(belief))).toBe(true);
    }
});

test("with two reasons for one thing, each is answered before either is answered twice", () => {
  const twoReasons: Belief[][] = [
    ["deal", "repair"],
    ["repair", "memory"],
    ["deal", "responsibility"],
  ];
  for (const beliefs of twoReasons) {
    const draft = { ...newPauseDraft(0, "saw", { place: "post" }), beliefs };
    const top = pauseReframes(REFRAME_CARDS, emptyData(), draft).slice(0, 2);
    const own = (b: Belief) => top.some((c) => !isForAnyone(c) && c.beliefs.includes(b));
    expect([beliefs, beliefs.map(own)]).toEqual([beliefs, [true, true]]);
  }
});

const atHome = (beliefs: Belief[]) =>
  rankReframes(REFRAME_CARDS, emptyData(), { moment: "sort", beliefs });

const AT_HOME = BELIEFS.filter((b) => b !== "deal");

test("stuck on a thing at home: a memory can stay, and any other reason is answered first", () => {
  for (const belief of AT_HOME) {
    const [first, second, ...rest] = atHome([belief]);
    if (keepsFirst([belief])) {
      expect(first?.id).toBe("you-can-keep-it");
      expect([belief, second?.leans === "keep"]).toEqual([belief, false]);
      expect([belief, rest[0]?.leans]).toEqual([belief, "keep"]);
    } else {
      // Two that speak of the reason they gave, and then the one that says they can keep it.
      expect([belief, [first!, second!].map(isForAnyone)]).toEqual([belief, [false, false]]);
      expect([first, second].map((c) => c?.leans)).not.toContain("keep");
      expect([belief, rest[0]?.id]).toEqual([belief, "you-can-keep-it"]);
    }
  }
});

test("something to repair is asked about when, with what, and how many are waiting", () => {
  const ids = atHome(["repair"]).map((c) => c.id);
  expect(ids.length).toBeGreaterThanOrEqual(8);
  for (const id of ["when-would-you-fix-it", "do-you-have-the-part", "how-many-are-waiting"])
    expect(ids.slice(0, 7)).toContain(id);
});

test("a thing that holds a memory is never set against a table, a stack or a shelf in a store", () => {
  const memory = atHome(["memory"]);
  expect(memory.length).toBeGreaterThanOrEqual(8);
  const words = memory.map((c) => `${c.title} ${c.body}`).join(" ");
  expect(words).not.toMatch(/magazine|thrift|donat|space|room for|afternoon|table|waste|money/i);
  // It says so in so many words, more than once, and pushes nobody.
  expect(memory.filter((c) => c.leans === "keep").length).toBeGreaterThan(
    memory.filter((c) => c.leans === "letGo").length,
  );
});

test("with nothing said about why, the first thoughts fit anyone", () => {
  expect(atHome([]).slice(0, 2).every(isForAnyone)).toBe(true);
});

test("a thought about the day is about the day, and there are enough for a week of hard ones", () => {
  expect(new Set(DAY_THOUGHTS.map((t) => t.id)).size).toBe(DAY_THOUGHTS.length);
  const of = (day: string | null) => DAY_THOUGHTS.filter((t) => t.day === day);
  expect(of("hard")).toHaveLength(7);
  // Core moves on by three a day. With a multiple of three it would come round too soon.
  for (const day of ["hard", "cameIn", null]) expect(of(day).length % 3).not.toBe(0);
  const words = of("hard").map((t) => `${t.title} ${t.body}`);
  expect(words.filter((w) => /\b(keep|let(ting)? go|clutter|sort|shelf|bag)\b/i.test(w))).toEqual(
    [],
  );
});

test("money is never brought up about a free thing, and gifts get their own", () => {
  const ids = (route: Route) =>
    rankReframes(REFRAME_CARDS, emptyData(), { moment: "any", route }).map((c) => c.id);
  expect(ids("free")).not.toContain("at-full-price");
  expect(ids("bought")).not.toContain("free-sends-a-bill");
  expect(ids("gift")).toEqual(expect.arrayContaining(["yes-to-them", "the-gift-is-given"]));
});

test("an answer in the Pause brings up the card written for it", () => {
  const first = (reason: "noSpot" | "haveOne" | "notSoon" | "notGoal" | "canGetLater") =>
    rankReframes(REFRAME_CARDS, emptyData(), {
      moment: "pause",
      route: "bought",
      reasons: [reason],
    })
      .slice(0, 1)
      .map((c) => c.fits);
  for (const reason of ["noSpot", "haveOne", "notSoon", "notGoal", "canGetLater"] as const)
    expect(first(reason)).toEqual([[reason]]);
});

test("stuck while sorting gifts or keepsakes, the first cards are about those", () => {
  const after = (category: "gifts" | "keepsakes" | "papers" | "clothes") =>
    sortReframes(REFRAME_CARDS, emptyData(), { category, beliefs: [] }).filter((c) => !c.first);
  expect(after("gifts")[0]?.routes).toEqual(["gift"]);
  expect(after("keepsakes")[0]?.beliefs).toContain("memory");
  const ids = (category: "papers" | "clothes") => after(category).map((c) => c.id);
  expect(ids("papers")).toContain("saved-to-read");
  expect(ids("clothes")).not.toContain("saved-to-read");
});
