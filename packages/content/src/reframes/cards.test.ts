import { emptyData, rankReframes, sortReframes } from "@clearing/core";
import type { Belief, Route } from "@clearing/core";
import { REFRAME_CARDS } from ".";

const BELIEFS: Belief[] = ["emotional", "memory", "control", "responsibility"];
const ROUTES: Route[] = ["bought", "free", "gift", "found"];

test("every card is its own card, in two or three sentences", () => {
  expect(new Set(REFRAME_CARDS.map((c) => c.id)).size).toBe(REFRAME_CARDS.length);
  expect(new Set(REFRAME_CARDS.map((c) => c.title)).size).toBe(REFRAME_CARDS.length);
  const sentences = (body: string) => body.replace(/".*"/, "quote.").split(/(?<=[.?])\s/).length;
  expect(REFRAME_CARDS.filter((c) => ![2, 3].includes(sentences(c.body))).map((c) => c.id)).toEqual(
    [],
  );
  expect(REFRAME_CARDS.filter((c) => !c.beliefs.length)).toEqual([]);
});

test("whatever comes in and whatever the pull is about, three cards answer it", () => {
  for (const route of ROUTES)
    for (const belief of BELIEFS) {
      const top = rankReframes(REFRAME_CARDS, emptyData(), {
        moment: "pause",
        route,
        beliefs: [belief],
      });
      expect(top.length).toBeGreaterThanOrEqual(12);
      const matches = top.slice(0, 3).filter((c) => c.beliefs.includes(belief)).length;
      // Few memories come attached to a thing they don't own yet.
      expect([route, belief, matches >= (belief === "memory" ? 1 : 3)]).toEqual([
        route,
        belief,
        true,
      ]);
    }
  for (const belief of BELIEFS)
    expect(
      rankReframes(REFRAME_CARDS, emptyData(), { moment: "sort", beliefs: [belief] })
        .slice(0, 3)
        .every((c) => c.beliefs.includes(belief)),
    ).toBe(true);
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
  const top = (category: "gifts" | "keepsakes") =>
    sortReframes(REFRAME_CARDS, emptyData(), { category, beliefs: [] })[0];
  expect(top("gifts")?.routes).toEqual(["gift"]);
  expect(top("keepsakes")?.beliefs).toContain("memory");
});
