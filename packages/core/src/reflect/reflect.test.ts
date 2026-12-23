import { applyChanges, emptyData, put } from "../data";
import { rewardReflection } from "../glade";
import type { Change, Collections, Data, MaybeBox, PauseRecord, SortSession } from "../types";
import {
  beliefsIntroduced,
  canReflectOn,
  closingFor,
  deleteReflection,
  draftReflection,
  followOn,
  guessAndEnd,
  isPlanned,
  isQuiet,
  pastThought,
  pileOf,
  reflectionsByMonth,
  reflectSteps,
  saveReflection,
} from ".";

jest.mock("../glade", () => ({ rewardReflection: jest.fn(() => []) }));
const reward = jest.mocked(rewardReflection);

const DAY = "2027-01-05";
const EVENING = new Date("2027-01-05T20:00:00").getTime();
const NEXT_DAY = new Date("2027-01-06T10:00:00").getTime();
const stamps = { createdAt: 1, updatedAt: 1 };

const pause = (id: string, patch: Partial<PauseRecord>) =>
  put("pauses", {
    id,
    ...stamps,
    journalDate: DAY,
    item: id,
    route: "free",
    outcome: "left",
    waitResult: null,
    beliefs: [],
    ...patch,
  } as PauseRecord);
const sort = (id: string, patch: Partial<SortSession>) =>
  put("sorts", {
    id,
    ...stamps,
    journalDate: DAY,
    area: id,
    category: "papers",
    predicted: 7,
    end: 3,
    counts: null,
    beliefs: [],
    letGoPlan: null,
    ...patch,
  } as SortSession);
const data = (...changes: Change[]) => applyChanges(emptyData(), changes);
const save = (d: Data, draft = draftReflection(d, DAY, EVENING), now = EVENING) =>
  applyChanges(d, saveReflection(d, draft, now));

test("a day fills itself in from Pauses, Sorts and Maybe boxes", () => {
  const d = data(
    pause("lamp", { outcome: "took" }),
    pause("vase", { outcome: "left" }),
    pause("chair", { outcome: "waiting" }),
    pause("mug", {
      journalDate: "2027-01-02",
      outcome: "waiting",
      waitResult: "took",
      updatedAt: EVENING,
    }),
    pause("old", { journalDate: "2027-01-04", outcome: "took" }),
    sort("drawer", { counts: { keep: 1, letGo: 4, maybe: 0 } }),
    sort("shelf", { letGoPlan: { way: "donate", when: DAY, done: false } }),
    sort("closet", { letGoPlan: { way: "donate", when: "2027-01-09", done: false } }),
    put("maybeBoxes", {
      id: "b",
      ...stamps,
      label: "Hall box",
      outcome: "letGo",
      revisitedAt: EVENING - 1000,
    } as MaybeBox),
  );
  const draft = draftReflection(d, DAY, EVENING);
  expect(draft.cameIn.map((c) => c.what)).toEqual(["lamp", "mug"]);
  expect(draft.wentOut.map((w) => [w.what, w.way])).toEqual([
    ["drawer", "recycle"],
    ["shelf", "donate"],
    ["Hall box", "donate"],
  ]);
  expect(draft.urgesRidden).toBe(1);
  expect(draft.sortIds).toHaveLength(3);
  expect(guessAndEnd(d, draft)).toEqual({ guess: 7, end: 3 });
});

test("editing keeps their changes and adds what happened since", () => {
  let d = data(pause("lamp", { outcome: "took" }));
  const draft = draftReflection(d, DAY, EVENING);
  d = save(d, { ...draft, cameIn: [], reframe: "I had a long day" });
  expect(draftReflection(d, DAY, EVENING)).toMatchObject({
    cameIn: [],
    reframe: "I had a long day",
  });
  d = applyChanges(d, [pause("rug", { outcome: "took" })]);
  expect(draftReflection(d, DAY, EVENING).cameIn.map((c) => c.what)).toEqual(["rug"]);
});

test("a Maybe box answered a second time is still one line", () => {
  const box = (revisitedAt: number) =>
    put("maybeBoxes", {
      id: "b",
      ...stamps,
      label: "Hall box",
      outcome: "letGo",
      revisitedAt,
    } as MaybeBox);
  let d = data(box(EVENING - 1000));
  d = save(d, draftReflection(d, DAY, EVENING));
  d = applyChanges(d, [box(EVENING + 1000)]);
  expect(draftReflection(d, DAY, EVENING + 2000).wentOut.map((w) => w.id)).toEqual(["maybe:b"]);
});

test("a quiet day is one tap and a full look-back", () => {
  const draft = draftReflection(emptyData(), DAY, EVENING);
  expect(isQuiet(draft)).toBe(true);
  expect(reflectSteps(draft, { quiet: true })).toEqual(["cameIn", "day"]);
  expect(reflectSteps(draft)).toHaveLength(5);
  expect(reflectSteps(draft, { short: true })).toEqual(["cameIn", "wentOut", "day"]);
  const d = save(emptyData(), draft);
  expect(d.reflections[DAY]).toMatchObject({ id: DAY, createdAt: EVENING, dayRating: null });
  expect(closingFor(d.reflections[DAY]!)).toBe("quiet");
});

test("today and yesterday can be written; older and later days cannot", () => {
  expect(canReflectOn(DAY, EVENING)).toBe(true);
  expect(canReflectOn(DAY, NEXT_DAY)).toBe(true);
  expect(canReflectOn(DAY, NEXT_DAY + 86_400_000)).toBe(false);
  expect(canReflectOn("2027-01-06", EVENING)).toBe(false);
  // 1 am still belongs to the evening before.
  expect(canReflectOn("2027-01-04", new Date("2027-01-06T01:00:00").getTime())).toBe(true);
  const draft = draftReflection(emptyData(), "2027-01-01", EVENING);
  expect(saveReflection(emptyData(), draft, EVENING)).toEqual([]);
});

test("a slip, a win and a quiet day ask for the same reward, saved together with the record", () => {
  const paid = put("ledger", { id: "paid", ...stamps } as Collections["ledger"]);
  reward.mockClear();
  reward.mockReturnValue([paid]);
  const quiet = draftReflection(emptyData(), DAY, EVENING);
  const slip = { ...quiet, cameIn: [{ id: "a", what: "", route: "free" as const, pauseId: null }] };
  const win = {
    ...quiet,
    wentOut: [{ id: "b", what: " Rug ", way: "donate" as const, sortId: null }],
  };
  for (const draft of [quiet, slip, win]) {
    const changes = saveReflection(emptyData(), draft, EVENING);
    expect(changes.map((c) => c.collection)).toEqual(["reflections", "ledger"]);
  }
  for (const [seen, date, now] of reward.mock.calls) {
    expect(seen.reflections[DAY]).toBeDefined();
    expect([date, now]).toEqual([DAY, EVENING]);
  }
  reward.mockReturnValue([]);
});

test("a pile on the list has left, so nobody asks again", () => {
  const plan = { way: "donate" as const, when: DAY, done: false };
  const d = data(sort("shelf", { letGoPlan: plan }), sort("bag", { letGoPlan: plan }));
  const draft = draftReflection(d, DAY, EVENING);
  const saved = save(d, { ...draft, wentOut: draft.wentOut.filter((w) => w.what === "shelf") });
  expect(saved.sorts.shelf!.letGoPlan!.done).toBe(true);
  expect(saved.sorts.bag!.letGoPlan!.done).toBe(false);
});

test("a later pile shows up on the day it left, once", () => {
  const plan = { way: "sell" as const, when: "2027-01-06", done: false };
  let d = data(sort("shelf", { letGoPlan: plan }));
  expect(draftReflection(d, DAY, EVENING).wentOut).toEqual([]);
  d = applyChanges(d, [sort("shelf", { letGoPlan: { ...plan, done: true }, updatedAt: NEXT_DAY })]);
  const next = draftReflection(d, "2027-01-06", NEXT_DAY);
  expect(next.wentOut.map((w) => [w.what, w.way])).toEqual([["shelf", "sell"]]);
  d = save(d, next, NEXT_DAY);
  expect(draftReflection(d, DAY, NEXT_DAY).wentOut).toEqual([]);
  // Its guess belongs to the day of the sort.
  expect(guessAndEnd(d, next)).toBeNull();
});

test("a pile that was only planned is not called gone by someone who never saw the list", () => {
  const plan = { way: "donate" as const, when: DAY, done: false };
  const d = data(
    sort("shelf", { letGoPlan: plan }),
    sort("bag", { letGoPlan: { ...plan, done: true }, updatedAt: EVENING }),
  );
  const draft = draftReflection(d, DAY, EVENING);
  expect(draft.wentOut.map((w) => [w.what, isPlanned(d, w)])).toEqual([
    ["bag", false],
    ["shelf", true],
  ]);
  const early = applyChanges(d, saveReflection(d, draft, EVENING, "cameIn"));
  expect(early.reflections[DAY]!.wentOut.map((w) => w.what)).toEqual(["bag"]);
  expect(early.sorts.shelf!.letGoPlan!.done).toBe(false);
});

test("a pile goes by its place until the person says what it was", () => {
  const d = data(
    sort("Hall closet", { counts: { keep: 0, letGo: 3, maybe: 0 } }),
    sort("A receipt", { counts: { keep: 0, letGo: 1, maybe: 0 }, firstTry: true }),
    put("maybeBoxes", {
      id: "box",
      ...stamps,
      label: "Attic",
      outcome: "letGo",
      revisitedAt: EVENING,
    } as MaybeBox),
  );
  const { wentOut } = draftReflection(d, DAY, EVENING);
  expect(Object.fromEntries(wentOut.map((w) => [w.what, pileOf(d, w)]))).toEqual({
    "Hall closet": "sort",
    "A receipt": null,
    Attic: "maybeBox",
  });
  const own = wentOut.map((w) => pileOf(d, { ...w, what: "Old coats" }));
  expect(own).toEqual([null, null, null]);
});

test("deleting a day removes that day and touches nothing else", () => {
  const d = save(emptyData());
  expect(deleteReflection(d, DAY)).toEqual([{ collection: "reflections", id: DAY, value: null }]);
  expect(deleteReflection(d, "2027-01-01")).toEqual([]);
});

test("kinds of reason stay hidden until they have been explained", () => {
  const took = pause("lamp", { outcome: "took", beliefs: ["memory"] });
  expect(draftReflection(data(took), DAY, EVENING).beliefs).toEqual([]);
  const taught = data(
    took,
    put("course", { id: "me-3", ...stamps, completedAt: 5 } as Collections["course"]),
  );
  expect(draftReflection(taught, DAY, EVENING).beliefs).toEqual(["memory"]);
  const week = Array.from({ length: 7 }, (_, i) =>
    put("reflections", { id: `2026-12-0${i + 1}`, ...stamps } as Collections["reflections"]),
  );
  expect(beliefsIntroduced(data(...week.slice(1)))).toBe(false);
  expect(beliefsIntroduced(data(...week))).toBe(true);
});

test("their own words from other days come back, a different one each evening", () => {
  expect(pastThought(emptyData(), DAY)).toBeNull();
  const wrote = (id: string, reframe: string) =>
    put("reflections", { id, ...stamps, reframe } as Collections["reflections"]);
  const d = data(
    wrote("2027-01-02", "I can wait a day"),
    wrote("2027-01-03", ""),
    wrote(DAY, "Tonight's own words"),
    put("ownWords", {
      id: "w",
      kind: "reframe",
      text: "Enough is plenty",
      createdAt: new Date("2027-01-04T01:00:00").getTime(),
    } as Collections["ownWords"]),
  );
  const others = ["I can wait a day", "Enough is plenty"];
  expect(others).toContain(pastThought(d, DAY)!.text);
  // Written at 1 am, so it belongs to the evening before.
  expect(["2027-01-02", "2027-01-03"]).toContain(pastThought(d, DAY)!.on);
  const nights = ["2027-01-06", "2027-01-07"].map((date) => pastThought(d, date));
  expect(nights[0]).not.toEqual(nights[1]);
  expect(pastThought(data(wrote(DAY, "Tonight's own words")), DAY)).toBeNull();
});

test("closing words fit the day, and a hard day leads to help", () => {
  const quiet = draftReflection(emptyData(), DAY, EVENING);
  const slip = {
    ...quiet,
    cameIn: [{ id: "a", what: "x", route: "free" as const, pauseId: null }],
  };
  expect(closingFor(slip)).toBe("cameIn");
  expect(followOn(slip).kind).toBe("reframes");
  expect(closingFor({ ...slip, dayRating: 1 })).toBe("hard");
  // One reason marked: straight to the thoughts for it. More than one: they choose.
  const reasons = (beliefs: Collections["reflections"]["beliefs"]) =>
    followOn({ ...slip, beliefs });
  expect(reasons(["control"])).toEqual({ kind: "reframes", route: "/reframes?belief=control" });
  expect(reasons(["control", "memory"])).toEqual({ kind: "reframes", route: "/reframes" });
  // To people to talk to, not to 911.
  expect(followOn({ ...slip, dayRating: 1 })).toEqual({ kind: "help", route: "/help?need=talk" });
  expect(followOn({ ...quiet, feelings: ["sad", "lonely"] }).kind).toBe("help");
  expect(followOn({ ...quiet, feelings: ["sad", "lonely"], dayRating: 3 }).kind).toBe("help");
  expect(followOn({ ...quiet, feelings: ["sad", "lonely"], dayRating: 4 }).kind).toBe("glade");
  expect(closingFor({ ...quiet, urgesRidden: 1 })).toBe("practice");
  expect(followOn(quiet).kind).toBe("glade");
});

test("history lists every look-back, newest first", () => {
  const d = data(
    ...["2026-12-30", "2027-01-02", "2027-01-05"].map((id) =>
      put("reflections", { id, ...stamps } as Collections["reflections"]),
    ),
  );
  expect(reflectionsByMonth(d).map((m) => [m.month, m.days.map((r) => r.id)])).toEqual([
    ["2027-01", ["2027-01-05", "2027-01-02"]],
    ["2026-12", ["2026-12-30"]],
  ]);
});
