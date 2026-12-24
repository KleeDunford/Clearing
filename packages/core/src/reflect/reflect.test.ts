import { applyChanges, emptyData, put } from "../data";
import { leftOnDay, stillLeaving } from "../sort/leaving";
import { rewardReflection } from "../glade";
import { addDays } from "../time";
import type { Change, Collections, Data, MaybeBox, PauseRecord, SortSession } from "../types";
import {
  beliefsIntroduced,
  canReflectOn,
  closingFor,
  dayToRead,
  daysToRead,
  deleteReflection,
  dontShowAgain,
  draftReflection,
  isPlanned,
  isQuiet,
  lineInTurn,
  mayWantToTalk,
  pastThought,
  pileOf,
  reflectSteps,
  saveReflection,
  showAgain,
  sortFelt,
  wentOutLine,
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
  expect(sortFelt(d, draft)).toMatchObject({ predicted: 7, end: 3 });
  // Not on a hard day.
  expect(sortFelt(d, { ...draft, dayRating: 2 })).toBeNull();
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
  expect(sortFelt(d, next)).toBeNull();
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
  // The bag went: they said so themselves. The rest is only planned.
  const early = applyChanges(d, saveReflection(d, draft, EVENING, { seen: ["cameIn"] }));
  expect(early.reflections[DAY]).toMatchObject({ beliefs: [], sortIds: ["bag"], boxIds: [] });
  expect(early.reflections[DAY]!.wentOut.map((w) => w.what)).toEqual(["bag"]);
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
  // They said it left, so it is on the day even when they stop before the page that lists it.
  const unseen = applyChanges(d, saveReflection(d, day, EVENING, { seen: ["cameIn"] }));
  expect(unseen.reflections[DAY]!.wentOut).toHaveLength(1);
  expect(draftReflection(unseen, DAY, EVENING).wentOut).toHaveLength(1);
});

test("a part of a pile that went another way is on the day it left, once", () => {
  const LATER = "2027-01-20";
  const plan = { way: "donate" as const, when: LATER, done: false };
  const dress = { what: "One dress", plan: { ...plan, way: "return" as const } };
  const d = data(sort("closet", { letGoPlan: plan, alsoLeaves: [dress, { what: "", plan }] }));
  expect(draftReflection(d, DAY, EVENING).wentOut).toEqual([]);

  const saidIt = applyChanges(d, leftOnDay(d, { from: "sort", id: "closet~0" }, DAY, EVENING));
  const day = draftReflection(saidIt, DAY, EVENING);
  const line = { id: "part:closet~0", what: "One dress", way: "return", sortId: null };
  expect(day.wentOut).toEqual([line]);
  expect(isPlanned(saidIt, day.wentOut[0]!)).toBe(false);
  expect(pileOf(saidIt, { ...line, what: "closet" } as never)).toBe("sort");
  expect(pileOf(saidIt, day.wentOut[0]!)).toBeNull();
  const off = save(saidIt, { ...day, wentOut: [] });
  expect(draftReflection(off, DAY, EVENING).wentOut).toEqual([]);
  // Said after the day was saved, it is there to read.
  const early = save(d);
  const told = applyChanges(
    early,
    leftOnDay(early, { from: "sort", id: "closet~0" }, DAY, NEXT_DAY),
  );
  expect(daysToRead(told)[0]!.wentOut).toEqual([line]);
});

test("what was still to leave can be put on a day, and saving the day says that it left then", () => {
  const plan = { way: "donate" as const, when: "2027-01-20", done: false };
  const part = { what: "Rags", plan };
  const d = data(
    sort("closet", { journalDate: "2027-01-02", letGoPlan: plan, alsoLeaves: [part, part] }),
    put("maybeBoxes", {
      id: "b",
      ...stamps,
      label: "Hall box",
      outcome: "letGo",
      revisitedAt: 1,
      letGoPlan: plan,
    } as MaybeBox),
    pause("chair", { journalDate: "2027-01-02", letGoWhat: "Stool", letGoPlan: plan }),
  );
  const lines = stillLeaving(d).map(wentOutLine);
  expect(lines.map((l) => l.what)).toEqual(["closet", "Rags", "Rags", "Hall box", "Stool"]);
  expect(new Set(lines.map((l) => l.id)).size).toBe(5);
  const saved = save(d, { ...draftReflection(d, DAY, EVENING), wentOut: lines });
  expect(stillLeaving(saved)).toEqual([]);
  expect(saved.sorts.closet!.alsoLeaves![1]!.plan).toMatchObject({ done: true, leftOn: DAY });
  // And it is on that day once, however it is read.
  expect(dayToRead(saved, DAY)!.wentOut).toHaveLength(5);
  expect(daysToRead(saved)[0]!.wentOut).toHaveLength(5);
  expect(draftReflection(saved, DAY, EVENING).wentOut).toHaveLength(5);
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

test("closing words fit the day, and a hard day offers somebody to talk to", () => {
  const quiet = draftReflection(emptyData(), DAY, EVENING);
  const slip = {
    ...quiet,
    cameIn: [{ id: "a", what: "x", route: "free" as const, pauseId: null }],
  };
  expect(closingFor(slip)).toBe("cameIn");
  expect(closingFor({ ...slip, dayRating: 1 })).toBe("hard");
  expect(closingFor({ ...quiet, urgesRidden: 1 })).toBe("practice");
  expect(mayWantToTalk(quiet)).toBe(false);
  expect(mayWantToTalk(slip)).toBe(false);
  // Both hard kinds of day, and a middling one that felt heavy.
  for (const dayRating of [1, 2] as const)
    expect(mayWantToTalk({ ...quiet, dayRating })).toBe(true);
  const heavy = { ...quiet, feelings: ["angry" as const, "ashamed" as const] };
  expect(closingFor(heavy)).toBe("hard");
  expect(mayWantToTalk(heavy)).toBe(true);
  expect(mayWantToTalk({ ...heavy, dayRating: 3 })).toBe(true);
  expect(mayWantToTalk({ ...heavy, dayRating: 4 })).toBe(false);
});

test("a hard day is asked for no kinder thought", () => {
  const hard = { ...draftReflection(emptyData(), DAY, EVENING), dayRating: 1 as const };
  expect(reflectSteps(hard)).toEqual(["cameIn", "wentOut", "day", "felt"]);
});

test("what somebody else took is on the list, and nothing they practiced", () => {
  const others = {
    ...draftReflection(emptyData(), DAY, EVENING),
    wentOut: [{ id: "a", what: "Her coats", way: "others" as const, sortId: null }],
  };
  expect(closingFor(others)).toBe("usual");
  expect(closingFor({ ...others, dayRating: 1 })).toBe("hard");
  expect(save(emptyData(), others).reflections[DAY]!.wentOut[0]!.way).toBe("others");
});

test("what they do after the look-back is on the day too, and what is planned isn't", () => {
  let d = save(data(pause("lamp", {})));
  expect(dayToRead(d, DAY)).toEqual(d.reflections[DAY]);
  d = applyChanges(d, [
    pause("rug", { outcome: "took", route: "gift" }),
    pause("vase", { outcome: "left" }),
    sort("drawer", { letGoPlan: { way: "bin", when: DAY, done: true, leftOn: DAY } }),
    sort("shelf", { letGoPlan: { way: "donate", when: DAY, done: false } }),
    sort("desk", { counts: { keep: 2, letGo: 1, maybe: 0 } }),
  ]);
  const day = dayToRead(d, DAY)!;
  expect(day.cameIn.map((c) => [c.what, c.route])).toEqual([["rug", "gift"]]);
  expect(day.wentOut.map((w) => w.what)).toEqual(["drawer"]);
  expect(day.urgesRidden).toBe(2);
  // Also when the day is long over, and in the list of days.
  d = applyChanges(d, [
    put("reflections", { ...d.reflections[DAY]!, id: "2027-01-02", pauseIds: [], sortIds: [] }),
  ]);
  expect(daysToRead(d).map((r) => [r.id, r.wentOut.length])).toEqual([
    [DAY, 1],
    ["2027-01-02", 0],
  ]);
  expect(dayToRead(d, "2026-01-01")).toBeNull();
});
