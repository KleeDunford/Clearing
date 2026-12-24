import { applyChanges, emptyData, patchMain, put } from "../data";
import { journalDays } from "../glade";
import { decidedOn } from "../pause/decided";
import { resolveWaiting, waitingList } from "../pause/waiting";
import { saveOneThing } from "../reframes/one-thing";
import { answerLeaving, stillLeaving } from "../sort/leaving";
import type { Change, Data, PauseRecord, SortSession } from "../types";
import {
  blankDay,
  closeLookBacks,
  dayBefore,
  dayToRead,
  deleteReflection,
  differOn,
  keepUnfinished,
  mayHaveArrived,
  mayHaveLeft,
  openDays,
  openLookBack,
  saveReflection,
  startOver,
  takeOutLines,
  undoChanges,
  unfinishedDay,
  waitsAgain,
} from ".";
import type { ReflectionDraft, ReflectStep } from ".";

const DAY = "2027-01-05";
const at = (local: string) => new Date(local).getTime();
const EVENING = at("2027-01-05T20:00:00");
const MORNING = at("2027-01-06T09:00:00");
const CLOSED = at("2027-01-07T09:00:00");

const apply = (data: Data, changes: Change[]) => applyChanges(data, changes);
const thing = (id: string) => ({ id, what: id, route: "free" as const, pauseId: null });
/** They open the day, write this much of it, and leave. */
function leave(
  data: Data,
  patch: Partial<ReflectionDraft>,
  { now = EVENING, date = DAY, step = "cameIn" as ReflectStep } = {},
) {
  const { base, draft, seen } = openLookBack(data, date, now);
  return apply(
    data,
    keepUnfinished(data, date, { base, draft: { ...draft, ...patch }, step, seen }, now),
  );
}
const save = (data: Data, patch: Partial<ReflectionDraft>, now = EVENING) => {
  const { base, draft } = openLookBack(data, DAY, now);
  return apply(data, [
    ...saveReflection(data, { ...draft, ...patch }, now, { base }),
    ...keepUnfinished(data, DAY, null, now),
  ]);
};

test("an unfinished look-back is saved as it is when its day closes, and pays like any other", () => {
  const left = leave(emptyData(), { cameIn: [thing("Kettle")], learned: "Carol called" });
  // The next evening is begun, and takes nothing from it.
  const both = leave(left, { learned: "Quiet" }, { now: MORNING, date: "2027-01-06" });
  expect(closeLookBacks(both, MORNING)).toEqual([]);
  expect(unfinishedDay(both, DAY)!.draft.learned).toBe("Carol called");

  const closed = apply(both, closeLookBacks(both, CLOSED));
  expect(closed.reflections[DAY]).toMatchObject({
    learned: "Carol called",
    createdAt: EVENING,
    cameIn: [{ what: "Kettle" }],
  });
  const asUsual = save(emptyData(), { learned: "x" });
  const seeds = (d: Data) => Object.values(d.ledger).map((e) => [e.id, e.amount]);
  expect(seeds(closed)).toEqual(seeds(asUsual));
  expect(Object.keys(closed.visits)).toEqual(Object.keys(asUsual.visits));
  expect(unfinishedDay(closed, "2027-01-06")!.draft.learned).toBe("Quiet");
  expect(closed.reflections["2027-01-06"]).toBeUndefined();
});

test("closing runs twice, and in two tabs, as if it ran once", () => {
  const left = leave(emptyData(), { learned: "Carol called" });
  const one = closeLookBacks(left, CLOSED);
  const closed = apply(left, one);
  expect(closeLookBacks(closed, CLOSED + 1000)).toEqual([]);
  // The other tab had read everything before, and saves on top.
  const twice = apply(closed, closeLookBacks(left, CLOSED));
  expect(twice).toEqual(closed);
  // Or it has heard of the day, and not yet that the unfinished one is gone.
  const late = apply(closed, [put("drafts", left.drafts.lookBack!)]);
  const after = apply(late, closeLookBacks(late, CLOSED + 5000));
  expect(after.reflections).toEqual(closed.reflections);
  expect(journalDays(after)).toBe(1);
});

test("a day that is being written at 4 am can wait", () => {
  const left = leave(emptyData(), { learned: "Late" });
  expect(closeLookBacks(left, CLOSED, DAY)).toEqual([]);
  expect(closeLookBacks(left, CLOSED)).not.toEqual([]);
});

test("a change nobody finished adds what was written, and takes nothing off", () => {
  let d = save(emptyData(), { cameIn: [thing("Lamp"), thing("Mug")], learned: "Rain" });
  d = leave(d, { cameIn: [thing("Mug"), thing("Rug")], learned: "", reframe: "One day at a time" });
  // From another tab, or from before a saved day kept every letter. It doesn't wait for the day to close.
  d = apply(d, closeLookBacks(d, MORNING));
  expect(d.drafts).toEqual({});
  expect(d.reflections[DAY]!.cameIn.map((c) => c.what)).toEqual(["Lamp", "Mug", "Rug"]);
  expect(d.reflections[DAY]).toMatchObject({ learned: "Rain", reframe: "One day at a time" });
  expect(journalDays(d)).toBe(1);
});

test("saving over a day that was written meanwhile joins the two", () => {
  const { base, draft } = openLookBack(emptyData(), DAY, EVENING);
  const saved = save(emptyData(), {
    cameIn: [thing("Lamp")],
    learned: "Carol called",
    dayRating: 2,
  });
  // The second tab still shows an empty day, and "nothing came in or went out" is pressed there.
  const quiet = apply(saved, saveReflection(saved, draft, EVENING + 1000, { base }));
  expect(quiet.reflections[DAY]).toMatchObject({
    cameIn: [{ what: "Lamp" }],
    learned: "Carol called",
    dayRating: 2,
  });
  const more = { ...draft, cameIn: [thing("Mug")], learned: "Rain", dayRating: 4 as const };
  const both = apply(saved, saveReflection(saved, more, EVENING + 1000, { base }));
  expect(both.reflections[DAY]!.cameIn.map((c) => c.what)).toEqual(["Lamp", "Mug"]);
  expect(both.reflections[DAY]).toMatchObject({ learned: "Carol called\nRain", dayRating: 4 });
});

test("a change in one place holds when the other place changed something else", () => {
  const saved = save(emptyData(), { cameIn: [thing("Lamp"), thing("Mug")], learned: "Rain" });
  const { base, draft } = openLookBack(saved, DAY, EVENING);
  const other = save(saved, { feelings: ["calm"] }, EVENING + 1000);
  const mine = { ...draft, cameIn: [thing("Mug")], learned: "Rain, then sun" };
  const d = apply(other, saveReflection(other, mine, EVENING + 2000, { base }));
  expect(d.reflections[DAY]).toMatchObject({
    cameIn: [{ what: "Mug" }],
    learned: "Rain, then sun",
    feelings: ["calm"],
  });
});

test("opening it again has every word, and what the day has added since", () => {
  const left = leave(emptyData(), { learned: "Carol called" }, { step: "day" });
  const took = put("pauses", {
    id: "p",
    createdAt: EVENING,
    updatedAt: EVENING,
    journalDate: DAY,
    item: "Lamp",
    route: "free",
    outcome: "took",
    beliefs: [],
  } as unknown as PauseRecord);
  const again = openLookBack(apply(left, [took]), DAY, MORNING);
  expect(again).toMatchObject({ step: "day", draft: { learned: "Carol called" } });
  expect(again.draft.cameIn.map((c) => c.what)).toEqual(["Lamp"]);
});

describe("what waits to leave, on a day that was started and left", () => {
  const plan = { way: "bin" as const, when: DAY, done: false, notToday: "2027-01-04" };
  const towels = {
    ...{ id: "s", createdAt: 1, updatedAt: 1, journalDate: "2027-01-03", area: "closet" },
    ...{ letGoWhat: "Old towels", letGoPlan: plan, beliefs: [], counts: null, firstTry: false },
  } as unknown as SortSession;
  const start = apply(emptyData(), [put("sorts", towels)]);
  const line = mayHaveLeft(start, openLookBack(start, DAY, EVENING).draft)[0]!;
  const ref = { from: "sort", id: "s" } as const;

  test("a line on the list is the answer, at once", () => {
    const ticked = leave(start, { wentOut: [line] });
    expect(ticked.sorts.s!.letGoPlan).toMatchObject({ done: true, leftOn: DAY });
    expect(stillLeaving(ticked)).toEqual([]);
    // Off the list again, it waits as it did.
    const off = leave(ticked, { wentOut: [] });
    expect(off.sorts.s!.letGoPlan).toEqual(plan);
    expect(mayHaveLeft(off, openLookBack(off, DAY, EVENING).draft)).toEqual([line]);
    // The words that stayed go on from there, and starting over takes a line back too.
    const again = openLookBack(ticked, DAY, EVENING);
    expect([again.draft.wentOut, again.base.wentOut]).toEqual([[line], []]);
  });

  test("closed by itself, the day has what is on it, on the day it left", () => {
    const ticked = leave(start, { wentOut: [line] });
    const closed = apply(ticked, closeLookBacks(ticked, CLOSED));
    expect(closed.reflections[DAY]!.wentOut).toEqual([line]);
    expect(closed.sorts.s!.letGoPlan).toMatchObject({ leftOn: DAY });
  });

  test("a later answer counts, on the day it was given", () => {
    // The line was put on the list in a version, or on a phone, that kept the answer for later.
    const half = leave(start, { wentOut: [line], learned: "Rain" });
    const ticked = apply(half, [put("sorts", towels)]);
    const closing = (answer: "left" | "kept") => {
      const said = apply(ticked, answerLeaving(ticked, ref, answer, CLOSED));
      return apply(said, closeLookBacks(said, CLOSED));
    };
    const [kept, left, unsaid] = [
      closing("kept"),
      closing("left"),
      apply(ticked, closeLookBacks(ticked, CLOSED)),
    ];
    for (const d of [kept, left, unsaid])
      expect(d.reflections[DAY]).toMatchObject({ learned: "Rain", wentOut: [] });
    expect(kept.sorts.s!.letGoPlan).toBeNull();
    expect(left.sorts.s!.letGoPlan).toMatchObject({ leftOn: "2027-01-07" });
    expect(openLookBack(left, "2027-01-07", CLOSED).draft.wentOut).toEqual([line]);
    expect(stillLeaving(unsaid)).toHaveLength(1);
  });

  test("one thing they decided about and then kept went nowhere", () => {
    const thing = { id: "one", what: "The red coat", goes: "letGo" as const, belief: null };
    const d = apply(
      emptyData(),
      saveOneThing(emptyData(), { ...thing, plan: { way: "donate", when: DAY } }, EVENING),
    );
    const one = { from: "sort", id: "one" } as const;
    const kept = apply(d, answerLeaving(d, one, "kept", EVENING));
    expect(openLookBack(kept, DAY, EVENING).draft.wentOut).toEqual([]);
  });

  test("a saved day goes by the last answer too", () => {
    const { base, draft } = openLookBack(start, DAY, EVENING);
    const saved = apply(
      start,
      saveReflection(start, { ...draft, wentOut: [line] }, EVENING, { base }),
    );
    const later = apply(saved, [put("sorts", { ...towels, updatedAt: 2 })]);
    const day = dayToRead(later, DAY)!;
    expect(day.wentOut).toEqual([]);
    expect(mayHaveLeft(later, day)).toEqual([line]);
  });
});

describe("the same evening on both sides of the app", () => {
  const side = (d: Data, audience: "me" | "supporter") =>
    apply(d, [patchMain(d, "profile", { audience, onrampDoneAt: 1 }, 1)]);
  const plan = { way: "bin" as const, when: DAY, done: true, leftOn: DAY };
  const coat = {
    ...{ id: "s", createdAt: 1, updatedAt: 1, journalDate: DAY, area: "closet", counts: null },
    ...{ letGoWhat: "The red coat", letGoPlan: plan, beliefs: [], firstTry: false },
  } as unknown as SortSession;
  const own = side(apply(emptyData(), [put("sorts", coat)]), "me");

  test("one's own, begun, is not announced on the page for a helper, and waits behind it", () => {
    const begun = side(leave(own, { cameIn: [thing("Kettle")] }), "supporter");
    const open = openLookBack(begun, DAY, EVENING);
    expect(open.step).toBe("family");
    expect([open.draft.learned, differOn(["family"], open.base, open.draft)]).toEqual(["", false]);
    expect(openDays(begun, EVENING).map((d) => d.state)).toEqual(["blank", "blank"]);

    const written = leave(begun, { learned: "We laughed" }, { step: "family" });
    expect(openDays(written, EVENING)[0]).toEqual({ date: DAY, state: "unfinished" });
    // Starting over takes away what is on this page, and nothing else.
    const again = openLookBack(written, DAY, EVENING);
    expect(startOver(written, again, EVENING)).toMatchObject({
      ...{ learned: "", cameIn: [{ what: "Kettle" }], wentOut: [{ what: "The red coat" }] },
    });
    // The coat that left is still gone, and the day has it however it is read.
    expect(stillLeaving(written)).toEqual([]);
    const { base, draft } = again;
    const saved = apply(written, saveReflection(written, draft, EVENING, { base }));
    expect(saved.reflections[DAY]!.wentOut.map((w) => w.what)).toEqual(["The red coat"]);
    expect(dayToRead(saved, DAY)).toEqual(saved.reflections[DAY]);
  });

  test("a helper's words open on the page of one's own look-back that has them", () => {
    const words = (patch: Partial<ReflectionDraft>) =>
      openLookBack(
        side(leave(side(own, "supporter"), patch, { step: "family" }), "me"),
        DAY,
        EVENING,
      );
    expect(words({ learned: "We laughed" }).step).toBe("day");
    expect(words({ feelings: ["calm"] }).step).toBe("felt");
  });
});

test("something they took home and then left there after all is on the day as it ended", () => {
  const lamp = (outcome: "took" | "left") =>
    put("pauses", {
      ...{ id: "p", createdAt: EVENING, updatedAt: EVENING, journalDate: DAY, item: "Lamp" },
      ...{ route: "free", outcome, beliefs: [] },
    } as unknown as PauseRecord);
  const left = leave(apply(emptyData(), [lamp("took")]), { learned: "Rain" });
  expect(unfinishedDay(left, DAY)!.draft.cameIn).toHaveLength(1);
  const d = apply(left, [lamp("left")]);
  const closed = apply(d, closeLookBacks(d, CLOSED));
  expect(dayToRead(closed, DAY)).toMatchObject({ cameIn: [], urgesRidden: 1, learned: "Rain" });
});

describe("a thing they waited with and got, whose line they take off", () => {
  const lamp = {
    ...{ id: "p", createdAt: 1, updatedAt: 1, journalDate: "2027-01-02", item: "Lamp" },
    ...{ route: "bought", place: "online", beliefs: [] },
    ...{ outcome: "waiting", waitUntil: DAY, waitResult: null },
  } as unknown as PauseRecord;
  const buy = (d: Data, now = EVENING) => apply(d, resolveWaiting(d, "p", "took", now));
  const start = buy(apply(emptyData(), [put("pauses", lamp)]));
  const result = (d: Data) => d.pauses.p!.waitResult;
  const cameIn = (d: Data) => dayToRead(d, DAY)!.cameIn.map((c) => c.what);

  test("waits for an answer again, and a new one brings the line back", () => {
    const off = save(start, { cameIn: [], learned: "Rain" });
    expect([result(off), cameIn(off)]).toEqual([null, []]);
    expect(waitingList(off, EVENING).map((w) => w.due)).toEqual([true]);
    expect(mayHaveArrived(off, blankDay("2027-01-06"))).toEqual([]);
    const again = buy(off, EVENING + 1);
    expect(cameIn(again)).toEqual(["Lamp"]);
    expect(mayHaveArrived(again, blankDay("2027-01-06"))).toHaveLength(1);
  });

  test("the moment it is off, and back with its line, in a look-back that is still open", () => {
    const { base, draft, seen, step } = openLookBack(start, DAY, EVENING);
    const keep = (d: Data, draft: ReflectionDraft) =>
      apply(d, keepUnfinished(d, DAY, { base, draft, step, seen }, EVENING));
    const off = keep(start, { ...draft, cameIn: [] });
    expect(result(off)).toBeNull();
    // They write on, and answer it on Today: it is on the day again.
    const on = keep(off, { ...draft, cameIn: [], learned: "Rain" });
    expect(openLookBack(buy(on), DAY, EVENING).draft).toMatchObject({
      ...{ learned: "Rain", cameIn: [{ what: "Lamp" }] },
    });
    const back = keep(on, { ...draft, learned: "Rain" });
    expect([result(back), decidedOn(back.pauses.p!)]).toEqual(["took", DAY]);
    expect(openLookBack(back, DAY, EVENING).draft.cameIn).toHaveLength(1);
  });

  test("on a day they read back too, and undoing a change puts it back", () => {
    const saved = save(start, { learned: "Rain" });
    const before = dayBefore(saved, DAY)!;
    const line = { in: "cameIn", id: before.day.cameIn[0]!.id } as const;
    const out = apply(saved, takeOutLines(saved, before, [line], CLOSED));
    expect([result(out), cameIn(out), waitsAgain(out, line.id)]).toEqual([null, [], true]);
    const back = apply(out, takeOutLines(out, before, [], CLOSED));
    expect([decidedOn(back.pauses.p!), cameIn(back)]).toEqual([DAY, ["Lamp"]]);
    const undone = apply(out, undoChanges(out, DAY, saved, CLOSED));
    expect([decidedOn(undone.pauses.p!), cameIn(undone)]).toEqual([DAY, ["Lamp"]]);
  });

  test("nothing is asked again about what they bought there and then, or that has come", () => {
    const { waitUntil: _, ...rest } = lamp;
    const now = { ...rest, journalDate: DAY, outcome: "took" } as PauseRecord;
    const off = save(apply(emptyData(), [put("pauses", now)]), { cameIn: [] });
    expect([off.pauses.p, cameIn(off)]).toEqual([now, []]);
    // They took it off the list, so nothing asks whether it came.
    expect(mayHaveArrived(off, blankDay("2027-01-06"))).toEqual([]);

    const saved = save(start, {});
    const came = put("reflections", {
      ...{ ...blankDay("2027-01-06"), createdAt: 1, updatedAt: 1 },
      arrived: [{ id: "p", what: "Lamp" }],
    });
    expect(result(save(apply(saved, [came]), { cameIn: [] }))).toBe("took");
  });
});

test("deleting a day takes an unfinished change to it along", () => {
  const d = leave(save(emptyData(), { learned: "Rain" }), { learned: "Rain and sun" });
  const gone = apply(d, deleteReflection(d, DAY, MORNING));
  expect(gone.reflections).toEqual({});
  expect(closeLookBacks(gone, CLOSED)).toEqual([]);
});

test("the days that can still be written are today, from evening, and yesterday", () => {
  const began = patchMain(emptyData(), "profile", { onrampDoneAt: at("2027-01-01T10:00:00") }, 1);
  const d = apply(emptyData(), [began]);
  const days = (x: Data, now: number) => openDays(x, now).map((o) => [o.date, o.state]);
  expect(days(d, MORNING)).toEqual([[DAY, "blank"]]);
  expect(days(d, at("2027-01-06T20:00:00"))).toEqual([
    ["2027-01-06", "blank"],
    [DAY, "blank"],
  ]);
  expect(days(leave(d, { learned: "x" }), MORNING)).toEqual([[DAY, "unfinished"]]);
  const saved = save(d, { learned: "x" });
  expect(days(saved, MORNING)).toEqual([]);
  // A day that is saved is never half-way again (E22).
  expect(days(leave(saved, { learned: "xy" }), MORNING)).toEqual([]);
  // Nobody is shown a day from before they came.
  const today = patchMain(emptyData(), "profile", { onrampDoneAt: MORNING }, 1);
  expect(days(apply(emptyData(), [today]), MORNING)).toEqual([]);
});
