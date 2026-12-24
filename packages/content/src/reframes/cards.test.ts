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
import type { Belief, Data, Place, ReframeCard, Route } from "@clearing/core";
import { lineToKeep, REFRAME_CARDS } from ".";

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

/** The two that are only ever about a thing at home. */
const TEMPTED = BELIEFS.filter((b) => b !== "paid" && b !== "notMine");

test("whatever comes in and whatever the pull is about, enough cards answer it", () => {
  for (const route of ROUTES)
    for (const belief of TEMPTED) {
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

/** A thing that isn't theirs has a test of its own. */
const AT_HOME = BELIEFS.filter((b) => b !== "deal" && b !== "notMine");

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

/** The same home after so many sorts: every one of them shuffles the ties again. */
const SHUFFLES = Array.from({ length: 30 }, (_, n): Data => {
  const sorts = Array.from({ length: n }, (_, i) => [`s${i}`, { id: `s${i}`, beliefs: [] }]);
  return { ...emptyData(), sorts: Object.fromEntries(sorts) };
});

test("whatever the ties, the first thoughts answer what they said and don’t only go with it", () => {
  const answers = (belief: Belief, cards: ReframeCard[]) =>
    cards.map((c) => c.answers === belief || !!c.first);
  for (const data of SHUFFLES)
    for (const belief of BELIEFS.filter((b) => b !== "deal")) {
      const home = rankReframes(REFRAME_CARDS, data, { moment: "sort", beliefs: [belief] });
      expect([belief, answers(belief, home.slice(0, 2))]).toEqual([belief, [true, true]]);
    }
  // In front of a thing in a store there may be one that does. It is first there.
  const places: Place[] = ["shop", "online", "curbside", "person", "thrift", "post"];
  for (const data of SHUFFLES)
    for (const place of places)
      for (const belief of TEMPTED.filter((b) => b !== "control" || place !== "online")) {
        const draft = { ...newPauseDraft(0, "saw", { place }), beliefs: [belief] };
        const top = pauseReframes(REFRAME_CARDS, data, draft).slice(0, 1);
        expect([place, belief, answers(belief, top)]).toEqual([place, belief, [true]]);
      }
});

test("only a thing that is broken is told that it can still get fixed", () => {
  const broken = REFRAME_CARDS.filter((c) => /fix|broken|repair/i.test(`${c.title} ${c.keep}`));
  expect(broken.map((c) => c.id)).toContain("it-can-still-get-fixed");
  for (const { id, beliefs } of broken) expect([id, beliefs]).toEqual([id, ["repair"]]);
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
  // Nobody said that they paid for it, or that it is somebody else's.
  const only = atHome([]).filter((c) => c.beliefs.every((b) => b === "paid" || b === "notMine"));
  expect(only.map((c) => c.id)).toEqual([]);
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

/** Said of a thing in a store or at the curb, and never of one at home. */
const NOT_AT_HOME =
  /never theirs|leave (it|this one)|put this back|didn’t put it there|stay in the store|the cart|comes? home/i;
/** Said of a thing at home, and never of one in a store. */
const AT_HOME_ONLY = /Maybe box|if it stays|keep(ing)? it\b|give it a box|let(ting)? it go/i;

test("things at home and things in a store are two lists of thoughts", () => {
  const says = (moments: string[], pattern: RegExp) =>
    REFRAME_CARDS.filter(
      (c) => moments.includes(c.moment) && pattern.test(`${c.title} ${c.body} ${c.keep}`),
    ).map((c) => c.id);
  expect(says(["sort", "any"], NOT_AT_HOME)).toEqual([]);
  expect(says(["pause", "any"], AT_HOME_ONLY)).toEqual([]);
});

test("every card has a line to keep, and it is never a question", () => {
  for (const { id, keep } of REFRAME_CARDS)
    expect([id, /^[A-Z].*\.$/.test(keep) && !keep.includes("?")]).toEqual([id, true]);
  // One that was kept by its title says something they can lean on. Their own words stay theirs.
  expect(lineToKeep("Are you afraid you’ll forget?")).toBe(
    "It’s in you, and it has been all along.",
  );
  expect(lineToKeep("Free things send a bill later")).toBe("Free things still take up room.");
  expect(lineToKeep("I liked looking.")).toBe("I liked looking.");
});

test("online, the cards about carts and sales come first, and none is about a curb", () => {
  const online = (beliefs: Belief[]) =>
    rankReframes(REFRAME_CARDS, emptyData(), {
      moment: "pause",
      route: "bought",
      online: true,
      beliefs,
    });
  for (const belief of TEMPTED) {
    const top = online([belief]);
    expect([belief, top.length >= 5]).toEqual([belief, true]);
    expect(top.filter((c) => c.where === "there").map((c) => c.id)).toEqual([]);
  }
  expect(online([])[0]?.where).toBe("online");
  expect(online(["deal"])[0]?.where).toBe("online");
});

test("a thing that isn’t theirs is never theirs to keep, or to give away", () => {
  const cards = atHome(["notMine"]);
  expect(cards[0]?.id).toBe("ask-them-first");
  expect(cards.map((c) => c.id)).not.toContain("you-can-keep-it");
  expect(cards.length).toBeGreaterThanOrEqual(4);
});
