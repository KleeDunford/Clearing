import { applyChanges, emptyData, put } from "../data";
import { DAY_MS } from "../time";
import type { Data, MaybeBox, PauseRecord, SortSession } from "../types";
import {
  addMemory,
  addOwnWords,
  addReason,
  deleteMemory,
  deleteOwnWords,
  markHelped,
  NO_REASONS,
  ownEvidence,
  ownReframes,
  ownRules,
  rankReframes,
  reframesThatHelped,
  removeReason,
  usualBelief,
} from ".";
import type { ReframeCard } from ".";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const TODAY = "2027-01-05";

const card = (id: string, patch: Partial<ReframeCard> = {}): ReframeCard => ({
  id,
  title: id,
  body: "",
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

test("the belief they named comes first, then what they have named before", () => {
  const cards = [
    ...plain,
    card("waste", { beliefs: ["responsibility"] }),
    card("mem", { beliefs: ["memory"] }),
  ];
  expect(ids(rankReframes(cards, emptyData(), { moment: "any", beliefs: ["memory"] }))[0]).toBe(
    "mem",
  );
  const data = withData(pause(1, { beliefs: ["responsibility"] }));
  expect(usualBelief(data)).toBe("responsibility");
  expect(ids(rankReframes(cards, data, { moment: "any" }))[0]).toBe("waste");
  expect(usualBelief(emptyData())).toBeNull();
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
  const fits = [...plain, card("mem", { beliefs: ["memory"] })];
  const again = withData(pause(1, { reframesSeen: ["mem"] }));
  const lead = (d: Data) =>
    ids(rankReframes(fits, d, { moment: "any", beliefs: ["memory"] })).slice(0, 3);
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
