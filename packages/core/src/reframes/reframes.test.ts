import { applyChanges, emptyData, put } from "../data";
import { draftReflection, pileOf } from "../reflect";
import { answerLeaving, startedPlaces, stillLeaving, suggestSession } from "../sort";
import { DAY_MS } from "../time";
import type { Belief, Data, MaybeBox, PauseRecord, Place, Route, SortSession } from "../types";
import {
  addMemory,
  addOwnWords,
  addReason,
  BELIEFS,
  deleteMemory,
  deleteOwnWords,
  evidenceFor,
  isForAnyone,
  markHelped,
  NO_REASONS,
  ownEvidence,
  ownReframes,
  ownRules,
  ownWordsFor,
  rankReframes,
  reframesThatHelped,
  removeReason,
  ruleFor,
  saveOneThing,
  usualBelief,
} from ".";
import type { OneThing, ReframeCard } from ".";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const TODAY = "2027-01-05";

const card = (id: string, patch: Partial<ReframeCard> = {}): ReframeCard => ({
  id,
  title: id,
  body: "",
  keep: "",
  beliefs: [],
  style: null,
  moment: "any",
  routes: null,
  ...patch,
});
const pause = (n: number, patch: Partial<PauseRecord>) =>
  put("pauses", {
    id: `p${n}`,
    createdAt: NOW + n,
    journalDate: "2026-12-01",
    item: "",
    beliefs: [],
    reframesSeen: [],
    reframeHelped: null,
    urgeBefore: null,
    urgeAfter: null,
    outcome: "left",
    waitResult: null,
    ...patch,
  } as PauseRecord);
const sort = (n: number, patch: Partial<SortSession>) =>
  put("sorts", {
    id: `s${n}`,
    createdAt: NOW + n,
    area: "Shelf",
    beliefs: [],
    reframeHelped: null,
    predicted: 5,
    peak: null,
    end: null,
    ...patch,
  } as SortSession);
const withData = (...changes: Parameters<typeof applyChanges>[1]): Data =>
  applyChanges(emptyData(), changes);

const ids = (cards: ReframeCard[]) => cards.map((c) => c.id);
const plain = ["a", "b", "c", "d", "e", "f"].map((id) => card(id));

test("a card has to fit the moment and the way it is coming in", () => {
  const cards = [
    card("pause", { moment: "pause" }),
    card("sort", { moment: "sort" }),
    card("free", { routes: ["free", "found"] }),
    card("bought", { routes: ["bought"] }),
  ];
  const pick = (wish: Parameters<typeof rankReframes>[2]) =>
    ids(rankReframes(cards, emptyData(), wish)).sort();
  expect(pick({ moment: "pause", route: "free" })).toEqual(["free", "pause"]);
  expect(pick({ moment: "sort" })).toEqual(["bought", "free", "sort"]);
  expect(pick({ moment: "any" })).toHaveLength(4);
  expect(pick({ moment: "any", exclude: ["free", "sort"] })).toEqual(["bought", "pause"]);
});

test("what they said makes it hard decides, and until they say it, what they have named before", () => {
  const cards = [
    ...plain,
    card("waste", { beliefs: ["responsibility"] }),
    card("mem", { beliefs: ["memory"] }),
  ];
  expect(ids(rankReframes(cards, emptyData(), { moment: "any", beliefs: ["memory"] }))).toEqual([
    "mem",
  ]);
  const data = withData(pause(1, { beliefs: ["responsibility"] }));
  expect(usualBelief(data)).toBe("responsibility");
  expect(ids(rankReframes(cards, data, { moment: "any" }))[0]).toBe("waste");
  expect(usualBelief(emptyData())).toBeNull();
});

test("for a thing at home: they can keep it, then both sides in turn, and nothing about magazines", () => {
  const memory = { beliefs: ["memory" as const] };
  const cards = [
    card("go1", { ...memory, leans: "letGo" }),
    card("go2", { ...memory, leans: "letGo" }),
    card("either", memory),
    card("stay1", { ...memory, leans: "keep" }),
    card("stay2", { ...memory, leans: "keep" }),
    card("keep", { ...memory, leans: "keep", first: true }),
    card("read", { ...memory, about: ["papers"] }),
    card("why", { beliefs: ["control"] }),
  ];
  const sides = (wish: Partial<Parameters<typeof rankReframes>[2]> = {}) =>
    rankReframes(cards, emptyData(), { moment: "sort", ...memory, ...wish });
  expect(sides()[0]?.id).toBe("keep");
  expect(sides().map((c) => c.leans === "keep")).toEqual([true, false, true, false, true, false]);
  expect(ids(sides())).not.toContain("read");
  expect(ids(sides({ category: "papers" }))).toContain("read");
  // Seen already, it doesn't have the first word again.
  expect(sides({ exclude: ["keep"] })[0]?.leans).not.toBe("keep");
});

test("a card about a cart is for a thing online, and one for the curb never is", () => {
  const cards = [
    card("cart", { where: "online" }),
    card("curb", { where: "there" }),
    card("sale", { routes: ["bought"] }),
    ...plain,
  ];
  const pick = (online?: boolean) =>
    ids(rankReframes(cards, emptyData(), { moment: "pause", route: "bought", online }));
  expect(pick(true).slice(0, 2)).toEqual(["cart", "sale"]);
  expect(pick(true)).not.toContain("curb");
  expect(pick()).toContain("curb");
  expect(pick()).not.toContain("cart");
});

test("what isn't theirs gets cards of its own, and is never called theirs to keep", () => {
  const anyone = { beliefs: BELIEFS.filter((b) => b !== "notMine") };
  const cards = [
    card("keep", { ...anyone, leans: "keep", first: true }),
    card("ask", { beliefs: ["notMine"] }),
    card("wait", { beliefs: [...BELIEFS] }),
  ];
  expect(cards.map(isForAnyone)).toEqual([true, false, true]);
  const pick = (beliefs: Belief[]) =>
    ids(rankReframes(cards, emptyData(), { moment: "sort", beliefs }));
  expect(pick(["notMine"])).toEqual(["ask", "wait"]);
  expect(pick(["memory"])[0]).toBe("keep");
});

test("one thing they were stuck on: kept, on its way out or in a box, it is one record", () => {
  const thing = { id: "vase", what: " The blue vase ", belief: "memory" } as const;
  const plan = { way: "giveTo", when: "2027-01-08" } as const;
  const save = (data: Data, goes: "keep" | "letGo" | "maybe") =>
    applyChanges(data, saveOneThing(data, { ...thing, goes, plan }, NOW));
  const gone = save(emptyData(), "letGo");
  expect(stillLeaving(gone)).toMatchObject([{ what: "The blue vase", plan: { ...plan } }]);
  // On its day's page it goes by its own name, and never as "some things from The blue vase".
  const went = { ...gone, sorts: { vase: { ...gone.sorts.vase!, letGoPlan: null } } };
  expect(pileOf(went, { id: "sort:vase", what: "The blue vase", way: null, sortId: "vase" })).toBe(
    null,
  );
  const later = applyChanges(gone, answerLeaving(gone, { from: "sort", id: "vase" }, "left", NOW));
  expect(draftReflection(later, TODAY, NOW).wentOut).toMatchObject([
    { what: "The blue vase", way: "giveTo" },
  ]);
  // Another answer is a correction, and keeping it plans nothing.
  const kept = save(gone, "keep");
  expect(stillLeaving(kept)).toEqual([]);
  expect(Object.keys(kept.sorts)).toEqual(["vase"]);
  // It says nothing about how long the next sort can be, and isn't a spot they began.
  expect(suggestSession(kept, NOW)).toEqual(suggestSession(emptyData(), NOW));
  expect(startedPlaces(kept)).toEqual([]);
});

test("one thing keeps the last day it can go back, and has one Maybe box or none", () => {
  const thing = { id: "coat", what: "Puffer coat", belief: "paid" } as const;
  const plan = { way: "return", when: "2027-01-20", backBy: "2027-01-22" } as const;
  const box = { label: "Coat", where: "", revisitOn: "2027-02-04" };
  const save = (data: Data, input: Pick<OneThing, "goes" | "plan" | "box">) =>
    applyChanges(data, saveOneThing(data, { ...thing, ...input }, NOW));
  const back = save(emptyData(), { goes: "letGo", plan });
  expect(back.sorts.coat!.letGoPlan).toEqual({ ...plan, done: false });
  // They go back, and it goes in a box, which they then call something else.
  const first = save(back, { goes: "maybe", box });
  const second = save(first, { goes: "maybe", box: { ...box, label: "Winter coat" } });
  expect(stillLeaving(second)).toEqual([]);
  expect(Object.values(second.maybeBoxes)).toMatchObject([
    { label: "Winter coat", sortId: "coat", revisitOn: "2027-02-04" },
  ]);
  expect(second.sorts.coat).toMatchObject({ piles: ["maybe"], maybeBoxId: "coat-maybe" });
  // And they keep it after all: nothing asks about a box that isn't there.
  const kept = save(second, { goes: "keep" });
  expect(kept.maybeBoxes).toEqual({});
  expect(kept.sorts.coat).toMatchObject({ piles: ["keep"], maybeBoxId: null });
  // Whichever it was, it earned the same, once.
  expect(Object.keys(kept.ledger)).toEqual(Object.keys(back.ledger));
});

test("another reason is answered first, by a card about it, and keeping comes later", () => {
  const anyone = { beliefs: [...BELIEFS] };
  const cards = [
    card("keep", { ...anyone, leans: "keep", first: true }),
    card("later", { ...anyone, leans: "keep" }),
    card("any1", { ...anyone, leans: "letGo" }),
    card("any2", anyone),
    card("fix1", { beliefs: ["repair"], leans: "letGo" }),
    card("fix2", { beliefs: ["repair"] }),
  ];
  const order = (...beliefs: Belief[]) =>
    ids(rankReframes(cards, emptyData(), { moment: "sort", beliefs }));
  expect(order("repair").slice(0, 2).sort()).toEqual(["fix1", "fix2"]);
  expect(order("repair")[2]).toBe("keep");
  expect(order()[0]).toBe("keep");
  expect(order("memory")[0]).toBe("keep");
  expect(order("emotional", "repair")[0]).toBe("keep");
});

test("a rule of theirs comes up where it speaks of the moment", () => {
  const rules = (...texts: string[]) =>
    withData(
      ...texts.flatMap((text, i) =>
        addOwnWords(emptyData(), { id: `r${i}`, kind: "rule", text }, NOW + i),
      ),
    );
  const pile = "The let-go pile leaves on Fridays.";
  const june = "Nothing comes home the day I first see it.";
  expect(ruleFor(emptyData(), "pause")).toBeNull();
  expect(ruleFor(rules(june, pile), "pause")?.text).toBe(june);
  expect(ruleFor(rules(june, pile), "sort")?.text).toBe(pile);
  for (const text of [
    "If I can’t say where it will live, it waits a day.",
    "No yard sales when I’m hungry.",
    "One comes in, one goes out.",
    "Free things get the same questions as bought ones.",
    "Sleep on it",
  ])
    expect(ruleFor(rules(text), "pause")?.text).toBe(text);
  for (const text of [pile, "I open the mail standing next to the recycling."])
    expect(ruleFor(rules(text), "pause")).toBeNull();
});

test("the rule that fits the place comes before the newest", () => {
  const texts = [
    "Nothing comes home the day I first see it.",
    "I walk past the curb on trash day.",
    "Nothing from Marketplace after nine.",
    "Free things get the same questions as bought ones.",
  ];
  const data = withData(
    ...texts.flatMap((text, i) =>
      addOwnWords(emptyData(), { id: `r${i}`, kind: "rule", text }, NOW + i),
    ),
  );
  const shown = (place: Place, route: Route) =>
    texts.indexOf(ruleFor(data, "pause", { place, route })!.text);
  expect(shown("thrift", "bought")).toBe(0);
  expect(shown("curbside", "found")).toBe(3);
  expect(shown("post", "bought")).toBe(2);
  expect(shown("freeTable", "free")).toBe(3);
  // Nobody has said where they are: one that holds everywhere.
  expect(texts.indexOf(ruleFor(data, "pause")!.text)).toBe(0);
  // Made since the last time: they were told they would see it, so it comes before a better fit.
  const at = { place: "shop", route: "bought" } as const;
  expect(ruleFor(data, "pause", at)?.text).toBe(texts[0]);
  expect(ruleFor(data, "pause", at, NOW + 2)?.text).toBe(texts[3]);
  expect(ruleFor(data, "pause", null, NOW + 1)?.text).toBe(texts[3]);
});

test("a card written for one answer waits for that answer", () => {
  const cards = [...plain, card("twin", { fits: ["haveOne"] })];
  const rank = (reasons: ("haveOne" | "noneLikeIt")[]) =>
    ids(rankReframes(cards, emptyData(), { moment: "any", reasons }));
  expect(rank(["haveOne"])[0]).toBe("twin");
  expect(rank(["noneLikeIt"]).pop()).toBe("twin");
});

test("what helped before comes back; the rest changes; the same input gives the same order", () => {
  const wish = { moment: "any" as const };
  const first = ids(rankReframes(plain, emptyData(), wish)).slice(0, 3);
  expect(ids(rankReframes([...plain].reverse(), emptyData(), wish)).slice(0, 3)).toEqual(first);

  const seen = withData(pause(1, { reframesSeen: first }));
  expect(
    ids(rankReframes(plain, seen, wish))
      .slice(0, 3)
      .filter((id) => first.includes(id)),
  ).toEqual([]);

  // Even when a card is the only one that fits, it does not lead twice running.
  const fits = ["mem", "m2", "m3", "m4"].map((id, i) =>
    card(id, { beliefs: ["memory"], ...(i === 0 ? { fits: ["haveOne"] } : null) }),
  );
  const again = withData(pause(1, { reframesSeen: ["mem"] }));
  const lead = (d: Data) =>
    ids(rankReframes(fits, d, { moment: "any", beliefs: ["memory"], reasons: ["haveOne"] })).slice(
      0,
      3,
    );
  expect(lead(emptyData())[0]).toBe("mem");
  expect(lead(again)).not.toContain("mem");

  const helped = withData(pause(1, { reframeHelped: "d" }), sort(1, { reframeHelped: "d" }));
  expect(ids(rankReframes(plain, helped, wish))[0]).toBe("d");
  expect(reframesThatHelped(helped)).toEqual([{ id: "d", times: 2 }]);
});

test("a thought that helped outside a Pause counts too, once a day, and never twice over", () => {
  let d = applyChanges(emptyData(), markHelped(emptyData(), "d", NOW));
  expect(reframesThatHelped(d)).toEqual([{ id: "d", times: 1 }]);
  expect(markHelped(d, "d", NOW + 1)).toEqual([]);
  expect(ids(rankReframes(plain, d, { moment: "any" }))[0]).toBe("d");
  d = applyChanges(d, markHelped(d, "d", NOW + DAY_MS));
  expect(reframesThatHelped(d)).toEqual([{ id: "d", times: 2 }]);
  // Marked on the page of thoughts and in the Pause it was opened from.
  d = applyChanges(d, [pause(1, { reframeHelped: "d", journalDate: TODAY })]);
  expect(reframesThatHelped(d)).toEqual([{ id: "d", times: 2 }]);
});

test("a fact of theirs is said where it speaks to the reason they gave", () => {
  const rated = sort(1, { predicted: 8, peak: 4 });
  const box = put("maybeBoxes", {
    ...{ id: "b", label: "Cables", journalDate: "2026-11-24" },
    ...{ neededAnything: false, revisitedAt: NOW },
  } as MaybeBox);
  const said = (belief: Belief | null, moment: "sort" | "pause" = "sort") =>
    evidenceFor(withData(rated, box), TODAY, moment, belief ? [belief] : [])?.kind;
  expect([said(null), said("emotional")]).toEqual(["easierThanGuessed", "easierThanGuessed"]);
  // How hard sorting was is no answer to "it would be a waste". That they needed nothing is one.
  expect(said("responsibility")).toBe("boxNotNeeded");
  for (const belief of ["repair", "paid", "control"] as const) expect(said(belief)).toBeUndefined();
  expect(said("repair", "pause")).toBe("boxNotNeeded");
});

test("evidence is true, comes from them, and stays quiet when it would hurt", () => {
  expect(ownEvidence(emptyData(), TODAY)).toEqual([]);
  const kinds = (data: Data, moment?: "pause" | "sort") =>
    ownEvidence(data, TODAY, moment).map((e) => e.kind);

  expect(kinds(withData(sort(1, { predicted: 7, peak: 4 })))).toEqual(["easierThanGuessed"]);
  expect(kinds(withData(sort(1, { predicted: 3, peak: 8, end: 2 })))).toEqual(["cameDown"]);
  expect(kinds(withData(sort(1, { predicted: 3, peak: 8, end: 8 })))).toEqual([]);
  expect(kinds(withData(pause(1, { urgeBefore: 4, urgeAfter: 6 })))).toEqual([]);

  const three = ([7, 7, 3] as const).map((predicted, i) => sort(i, { predicted, peak: 5, end: 5 }));
  expect(ownEvidence(withData(...three), TODAY)).toEqual([
    { kind: "usuallyEasier", sessions: 3, easier: 2 },
  ]);

  const box = (neededAnything: boolean) =>
    put("maybeBoxes", {
      id: "b",
      label: "Cables",
      journalDate: "2026-12-01",
      neededAnything,
      revisitedAt: NOW,
    } as MaybeBox);
  expect(ownEvidence(withData(box(false)), TODAY)).toEqual([
    { kind: "boxNotNeeded", id: "b", label: "Cables", days: 35 },
  ]);
  expect(ownEvidence(withData(box(true)), TODAY)).toEqual([]);

  const mine = withData(
    sort(1, { predicted: 7, peak: 4 }),
    pause(1, { item: "Lamp", urgeBefore: 8, urgeAfter: 3 }),
    pause(2, { item: "Kite", journalDate: "2027-01-04" }),
    pause(3, { item: "Vase", outcome: "took" }),
    box(false),
  );
  expect(kinds(mine, "pause")).toEqual(["pullShrank", "leftBehind", "boxNotNeeded"]);
  expect(kinds(mine, "sort")).toEqual(["easierThanGuessed", "boxNotNeeded"]);
  expect(ownEvidence(mine, TODAY, "pause")[1]).toMatchObject({ item: "Lamp", days: 35 });

  // Waited on in December, left yesterday: it has not been gone for five weeks.
  const waited = (updatedAt: number) =>
    withData(pause(1, { item: "Kite", outcome: "waiting", waitResult: "left", updatedAt }));
  expect(ownEvidence(waited(NOW - DAY_MS), TODAY)).toEqual([]);
  expect(ownEvidence(waited(NOW - 20 * DAY_MS), TODAY)).toMatchObject([{ days: 20 }]);
});

test("own words and memories can be added, changed and taken out", () => {
  let d = applyChanges(emptyData(), [
    ...addOwnWords(emptyData(), { id: "r", kind: "rule", text: " One in, one out " }, NOW),
    ...addOwnWords(
      emptyData(),
      { id: "w", kind: "reframe", text: "It is a pan", belief: "memory" },
      NOW,
    ),
    ...addOwnWords(emptyData(), { id: "x", kind: "reframe", text: "Newer" }, NOW + 1),
  ]);
  expect(ownRules(d).map((w) => w.text)).toEqual(["One in, one out"]);
  expect(ownReframes(d).map((w) => w.id)).toEqual(["x", "w"]);
  expect(ownReframes(d, ["memory"]).map((w) => w.id)).toEqual(["w", "x"]);
  // One they tied to no reason is for every reason. One they put aside isn't offered.
  const offered = (data: Data, ...beliefs: Belief[]) => ownWordsFor(data, beliefs).map((w) => w.id);
  expect([offered(d, "memory"), offered(d, "control"), offered(d)]).toEqual([
    ["w", "x"],
    ["x"],
    ["x"],
  ]);
  const aside = applyChanges(d, [put("ownWords", { ...d.ownWords["x"]!, notAgain: true })]);
  expect(offered(aside, "control")).toEqual([]);
  d = applyChanges(
    d,
    addOwnWords(d, { id: "w", kind: "reframe", text: "She is not the pan" }, NOW + 9),
  );
  expect(d.ownWords["w"]).toMatchObject({
    text: "She is not the pan",
    belief: "memory",
    createdAt: NOW,
  });
  expect(addOwnWords(d, { id: "z", kind: "rule", text: "  " }, NOW)).toEqual([]);
  expect(applyChanges(d, deleteOwnWords(d, "w")).ownWords["w"]).toBeUndefined();

  d = applyChanges(
    d,
    addMemory(d, { id: "m", item: "Saucepan", sentence: "", photoId: "ph" }, NOW),
  );
  d = applyChanges(
    d,
    addMemory(d, { id: "m", item: "Saucepan", sentence: "Sunday soup" }, NOW + 9),
  );
  expect(d.memories["m"]).toMatchObject({
    sentence: "Sunday soup",
    photoId: "ph",
    journalDate: TODAY,
  });
  expect(addMemory(d, { id: "n", item: "", sentence: "" }, NOW)).toEqual([]);
  expect(applyChanges(d, deleteMemory(d, "m")).memories).toEqual({});
});

test("two sides: blanks and repeats change nothing", () => {
  let sides = addReason(NO_REASONS, "keep", " Dad made it ");
  sides = addReason(addReason(sides, "keep", "Dad made it"), "letGo", " ");
  expect(sides).toEqual({ keep: ["Dad made it"], letGo: [] });
  expect(removeReason(sides, "keep", "Dad made it")).toEqual(NO_REASONS);
});
