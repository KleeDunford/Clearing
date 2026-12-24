import { applyChanges, emptyData, put } from "../data";
import { rewardReflection } from "../glade";
import { addDays } from "../time";
import type { Change, Collections, Data, MaybeBox, PauseRecord, SortSession } from "../types";
import {
  beliefsIntroduced,
  canReflectOn,
  closingFor,
  deleteReflection,
  dontShowAgain,
  draftReflection,
  followOn,
  guessAndEnd,
  isPlanned,
  isQuiet,
  lineInTurn,
  pastThought,
  pileOf,
  putLineBack,
  reflectionsByMonth,
  reflectSteps,
  saveReflection,
  showAgain,
  saysQuiet,
  takeOutLine,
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
  // Where it went is open until somebody says so.
  expect(draft.wentOut.map((w) => [w.what, w.way])).toEqual([
    ["drawer", null],
    ["shelf", "donate"],
    ["Hall box", null],
  ]);
  expect(draft.urgesRidden).toBe(1);
  expect(draft.sortIds).toHaveLength(3);
  expect(guessAndEnd(d, draft)).toEqual({ guess: 7, end: 3 });
});

test("how something came in is left open when they never said", () => {
  const took = { outcome: "took" as const };
  const d = data(
    pause("saw", { ...took, route: "bought", placeSkipped: true }),
    pause("lamp", { ...took, route: "bought" }),
    pause("mug", { ...took, route: "gift", placeSkipped: true }),
  );
  const { cameIn } = draftReflection(d, DAY, EVENING);
  expect(Object.fromEntries(cameIn.map((c) => [c.what, c.route]))).toEqual({
    saw: null,
    lamp: "bought",
    mug: "gift",
  });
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

test("a Maybe box with a way out is on the list of the day it leaves", () => {
  const box = (letGoPlan: MaybeBox["letGoPlan"]) =>
    put("maybeBoxes", {
      id: "b",
      createdAt: 1,
      updatedAt: EVENING,
      label: "Cables",
      outcome: "letGo",
      revisitedAt: EVENING - 1000,
      letGoPlan,
    } as MaybeBox);
  const lines = (d: Data, day = DAY, now = EVENING) => draftReflection(d, day, now).wentOut;
  // For another day it waits. For the same day it is filled in, and says that nobody has said so.
  expect(lines(data(box({ way: "donate", when: "2027-01-09", done: false })))).toEqual([]);
  const today = data(box({ way: "donate", when: DAY, done: false }));
  expect(lines(today)).toMatchObject([{ id: "maybe:b", what: "Cables", way: "donate" }]);
  expect(isPlanned(today, lines(today)[0]!)).toBe(true);
  // Saved with it, it has left, on that day. Taken off, it is still to go.
  const draft = draftReflection(today, DAY, EVENING);
  const saved = (d: typeof draft) => applyChanges(today, saveReflection(today, d, EVENING));
  expect(saved(draft).maybeBoxes.b!.letGoPlan).toMatchObject({ done: true, leftOn: DAY });
  expect(saved({ ...draft, wentOut: [] }).maybeBoxes.b!.letGoPlan).toMatchObject({ done: false });
});

test("a pile goes by what was in it, when they said", () => {
  const plan = { way: "bin", when: DAY, done: false } as const;
  const d = data(sort("basket", { letGoPlan: plan, letGoWhat: "Old towels" }));
  const [line] = draftReflection(d, DAY, EVENING).wentOut;
  expect(line).toMatchObject({ what: "Old towels", way: "bin" });
  expect(pileOf(d, line!)).toBeNull();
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
  // The plain place to write is on every path, and comes before the kinder thought.
  expect(reflectSteps(draft)).toEqual(["cameIn", "wentOut", "day", "felt", "thought"]);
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

test("what the app filled in is not saved by someone who never saw it, and comes again", () => {
  const plan = { way: "donate" as const, when: DAY, done: false };
  const box = put("maybeBoxes", {
    id: "b",
    ...stamps,
    label: "Hall box",
    outcome: "letGo",
    revisitedAt: EVENING,
  } as MaybeBox);
  const lesson = put("course", { id: "me-3", ...stamps, completedAt: 5 } as Collections["course"]);
  const d = data(
    lesson,
    box,
    sort("shelf", { letGoPlan: plan, beliefs: ["memory"] }),
    sort("bag", { letGoPlan: { ...plan, done: true }, updatedAt: EVENING }),
  );
  const draft = draftReflection(d, DAY, EVENING);
  expect(draft.beliefs).toEqual(["memory"]);
  expect(draft.wentOut.map((w) => [w.what, isPlanned(d, w)])).toEqual([
    ["bag", false],
    ["shelf", true],
    ["Hall box", true],
  ]);
  const early = applyChanges(d, saveReflection(d, draft, EVENING, { seen: ["cameIn"] }));
  expect(early.reflections[DAY]).toMatchObject({ wentOut: [], beliefs: [], sortIds: [] });
  expect(early.sorts.shelf!.letGoPlan!.done).toBe(false);
  const again = draftReflection(early, DAY, EVENING + 1000);
  expect(again.wentOut.map((w) => w.what)).toEqual(["bag", "shelf", "Hall box"]);

  const seen = applyChanges(d, saveReflection(d, draft, EVENING, { seen: ["cameIn", "wentOut"] }));
  expect(seen.reflections[DAY]!.wentOut).toHaveLength(3);
  expect(seen.reflections[DAY]!.wentOut.map((w) => isPlanned(seen, w))).not.toContain(true);
});

test("what left to make room for something is on the list of that day, once", () => {
  const chair = (leftOn: string | null) =>
    pause("chair", {
      journalDate: "2027-01-02",
      letGoWhat: "The loose chair",
      letGoPlan: { way: null, when: DAY, done: !!leftOn, ...(leftOn ? { leftOn } : null) },
    });
  expect(draftReflection(data(chair(null)), DAY, EVENING).wentOut).toEqual([]);
  const d = data(chair(DAY));
  const day = draftReflection(d, DAY, EVENING);
  expect(day.wentOut).toEqual([
    { id: "room:chair", what: "The loose chair", way: null, sortId: null },
  ]);
  const saved = applyChanges(d, saveReflection(d, { ...day, wentOut: [] }, EVENING));
  expect(draftReflection(saved, DAY, EVENING).wentOut).toEqual([]);
  // On a page they never saw, it is offered again another time.
  const unseen = applyChanges(d, saveReflection(d, day, EVENING, { seen: ["cameIn"] }));
  expect(unseen.reflections[DAY]!.wentOut).toEqual([]);
  expect(draftReflection(unseen, DAY, EVENING).wentOut).toHaveLength(1);
});

test("a reason belongs to the day it was given", () => {
  const taught = put("course", { id: "me-3", ...stamps, completedAt: 5 } as Collections["course"]);
  const d = data(
    taught,
    pause("rug", {
      journalDate: "2026-12-30",
      outcome: "waiting",
      waitResult: "left",
      updatedAt: EVENING,
      beliefs: ["control"],
    }),
    sort("closet", {
      journalDate: "2027-01-02",
      letGoPlan: { way: "donate", when: DAY, done: true },
      updatedAt: EVENING,
      beliefs: ["emotional"],
    }),
  );
  const draft = draftReflection(d, DAY, EVENING);
  expect(draft.wentOut.map((w) => w.what)).toEqual(["closet"]);
  expect(draft.beliefs).toEqual([]);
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
  const gone = { collection: "reflections", id: DAY, value: null };
  expect(deleteReflection(d, DAY, EVENING)).toEqual([gone]);
  expect(deleteReflection(d, "2027-01-01", EVENING)).toEqual([]);
});

test("one line of their own can be taken out of a closed day, and the rest stays", () => {
  const thing = (id: string) => ({ id, what: id, route: "free" as const, pauseId: null });
  let d = save(data(sort("drawer", { hardest: "Her letters", updatedAt: EVENING })), {
    ...draftReflection(emptyData(), DAY, EVENING),
    cameIn: [thing("lamp"), thing("mug")],
    learned: "Carol called",
    reframe: "I am a silly old woman",
    keepThought: true,
  });
  const later = EVENING + 30 * 86_400_000;
  const out = (line: Parameters<typeof takeOutLine>[2]) => {
    d = applyChanges(d, takeOutLine(d, DAY, line, later));
  };
  out({ in: "reframe" });
  expect(d.reflections[DAY]).toMatchObject({ reframe: "", learned: "Carol called" });
  expect(pastThought(d, "2027-02-04")).toBeNull();
  out({ in: "cameIn", id: "lamp" });
  expect(d.reflections[DAY]!.cameIn.map((c) => c.id)).toEqual(["mug"]);
  // The last one can be put back, and an empty list doesn't claim that nothing came in.
  const before = d.reflections[DAY]!;
  out({ in: "cameIn", id: "mug" });
  expect(saysQuiet(d.reflections[DAY]!)).toBe(false);
  d = applyChanges(d, putLineBack(d, before, later));
  expect(d.reflections[DAY]!.cameIn.map((c) => c.id)).toEqual(["mug"]);
  out({ in: "hardest", id: "drawer" });
  expect(d.sorts.drawer!.hardest).toBe("");
  // The day a pile left is read from its last change, so that stays the same day.
  expect(new Date(d.sorts.drawer!.updatedAt).getDate()).toBe(new Date(EVENING).getDate());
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

test("only what they chose to keep comes back, a different one each evening", () => {
  expect(pastThought(emptyData(), DAY)).toBeNull();
  const wrote = (id: string, reframe: string, keepThought?: boolean) =>
    put("reflections", { id, ...stamps, reframe, keepThought } as Collections["reflections"]);
  const d = data(
    wrote("2027-01-01", "I am a silly old woman"),
    wrote("2027-01-02", "I can wait a day", true),
    wrote("2027-01-03", "", true),
    wrote(DAY, "Tonight's own words", true),
    put("ownWords", {
      id: "w",
      kind: "reframe",
      text: "Enough is plenty",
      createdAt: new Date("2027-01-04T01:00:00").getTime(),
    } as Collections["ownWords"]),
  );
  const nights = ["2027-01-06", "2027-01-07", "2027-01-08"].map((date) => pastThought(d, date)!);
  expect(new Set(nights.map((n) => n.text))).toEqual(
    new Set(["I can wait a day", "Enough is plenty", "Tonight's own words"]),
  );
  expect(pastThought(d, DAY)!.text).not.toBe("Tonight's own words");
  // Written at 1 am, so it belongs to the evening before.
  expect(nights.map((n) => n.on)).toContain("2027-01-03");

  // "Don't show me this again" holds, and the words stay where they were written.
  const never = nights.reduce((x, n) => applyChanges(x, dontShowAgain(x, n, NEXT_DAY)), d);
  expect(pastThought(never, "2027-01-08")).toBeNull();
  expect(never.reflections["2027-01-02"]!.reframe).toBe("I can wait a day");
  expect(never.ownWords.w!.text).toBe("Enough is plenty");

  // And it can be taken back, at once or months later.
  const again = nights.reduce((x, n) => applyChanges(x, showAgain(x, n, NEXT_DAY)), never);
  expect(nights.map((_, i) => pastThought(again, `2027-01-0${6 + i}`)!.text)).toEqual(
    nights.map((n) => n.text),
  );
  expect(again.ownWords.w).not.toHaveProperty("notAgain");
  expect(nights.flatMap((n) => showAgain(again, n, NEXT_DAY))).toEqual([]);
});

test("a line isn't used again before every other line that fits has been", () => {
  const lines = (kind: string, n: number) => Array.from({ length: n }, (_, i) => `${kind} ${i}`);
  const pool = (kind: string) => [...lines(kind, 6), ...lines("any", 24)];
  const evenings = Array.from({ length: 90 }, (_, i) => addDays("2027-01-01", i));
  const said: string[] = [];
  let d = emptyData();
  evenings.forEach((date, i) => {
    const day = {
      ...draftReflection(emptyData(), date, EVENING),
      // Quiet, hard, and with something in, in no regular order.
      dayRating: i % 7 === 3 ? (1 as const) : null,
      cameIn: i % 5 === 1 ? [{ id: "a", what: "", route: null, pauseId: null }] : [],
    };
    said.push(lineInTurn(d, day, pool));
    d = applyChanges(d, [put("reflections", { ...day, ...stamps })]);
  });
  said.forEach((line, i) => expect(said.slice(Math.max(0, i - 29), i)).not.toContain(line));
  // Opened again, a day has the line it had.
  expect(lineInTurn(d, d.reflections[evenings[40]!]!, pool)).toBe(said[40]);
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
  // One kind thought about the day, with nothing to pick first.
  expect(followOn({ ...quiet, dayRating: 2 })).toEqual({
    kind: "reframes",
    route: "/reframes?from=reflect",
  });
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
