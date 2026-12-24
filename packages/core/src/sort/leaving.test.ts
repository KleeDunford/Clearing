import { applyChanges, emptyData, patchMain, put } from "../data";
import { addDays } from "../time";
import type { Data, LeavingPlan, MaybeBox, PauseRecord, SortSession, WayOut } from "../types";
import {
  answerLeaving,
  askedSince,
  asksWhichDay,
  backByDay,
  goingOutToday,
  isAfterLastDay,
  lastDayBack,
  lastDayGone,
  leaveAnotherWay,
  leavingPlanOf,
  leavingToAsk,
  leftHomeOn,
  leftOnDay,
  leftSince,
  moveLeaving,
  sayLastDay,
  startedPlaces,
  stillLeaving,
  unanswerLeaving,
  undoLeaving,
} from ".";

const at = (time: string) => new Date(time).getTime();
const DAY = "2027-01-06";
const plan: LeavingPlan = { way: "bin", when: DAY, done: false };
const stamps = { createdAt: 1, updatedAt: 1 };
const sort = { ...stamps, id: "s", area: "Basket", letGoWhat: "Old towels", letGoPlan: plan };
const box = { ...stamps, id: "b", label: "Cables", outcome: "letGo", letGoPlan: plan };
const DATA: Data = applyChanges(emptyData(), [
  put("sorts", { ...sort, hardest: "" } as SortSession),
  put("maybeBoxes", box as MaybeBox),
]);
const asked = (data: Data, time: string) => leavingToAsk(data, at(time)).map((l) => l.id);
const out = (data: Data, time: string) => goingOutToday(data, at(time)).map((l) => l.id);
const SORT = { from: "sort", id: "s" } as const;
const BOX = { from: "maybeBox", id: "b" } as const;

test("nothing asks before the evening of the day, and then it is there until they answer", () => {
  expect(asked(DATA, `${DAY}T09:35:00`)).toEqual([]);
  expect(asked(DATA, `${DAY}T18:00:00`)).toEqual(["s", "b"]);
  // The evening begins with their reminder, and it is the same day until 4 am.
  const reminder = { on: true, time: "17:00", weekdays: [] };
  const early = applyChanges(DATA, [patchMain(DATA, "settings", { reminder }, 1)]);
  expect(asked(early, `${DAY}T17:05:00`)).toEqual(["s", "b"]);
  expect(asked(DATA, "2027-01-07T02:00:00")).toEqual(["s", "b"]);
  const days = [0, 1, 2, 3, 30].map((i) => askedSince(plan, addDays(DAY, i), false));
  expect(days).toEqual([null, DAY, DAY, DAY, DAY]);
});

test("each answer ends the question, for a pile and for a box, and can be taken back", () => {
  const evening = at(`${DAY}T19:00:00`);
  for (const ref of [SORT, BOX]) {
    const after = (answer: Parameters<typeof answerLeaving>[2]) =>
      applyChanges(DATA, answerLeaving(DATA, ref, answer, evening));
    for (const answer of ["left", "tomorrow", "kept"] as const)
      expect(asked(after(answer), `${DAY}T19:01:00`)).not.toContain(ref.id);
    // Tomorrow is a day like any other: it goes out that morning, and is asked about that evening.
    expect(out(after("tomorrow"), "2027-01-07T08:00:00")).toContain(ref.id);
    expect(asked(after("tomorrow"), "2027-01-07T08:00:00")).not.toContain(ref.id);
    expect(asked(after("tomorrow"), "2027-01-07T18:00:00")).toContain(ref.id);
    expect(stillLeaving(after("left")).map((l) => l.id)).not.toContain(ref.id);
    const undone = applyChanges(after("kept"), undoLeaving(after("kept"), ref, plan, evening));
    expect(asked(undone, `${DAY}T19:02:00`)).toContain(ref.id);
  }
  const kept = applyChanges(DATA, answerLeaving(DATA, BOX, "kept", evening));
  expect(kept.maybeBoxes.b).toMatchObject({ outcome: "keptSome", letGoPlan: null });
  const back = applyChanges(kept, undoLeaving(kept, BOX, plan, evening));
  expect(back.maybeBoxes.b).toMatchObject({ outcome: "letGo", letGoPlan: plan });
  expect(answerLeaving(DATA, { from: "sort", id: "gone" }, "left", evening)).toEqual([]);
  expect(undoLeaving(DATA, { from: "maybeBox", id: "gone" }, plan, evening)).toEqual([]);
});

test("the day it left is kept, whatever changes in the record later", () => {
  const evening = at(`${DAY}T19:00:00`);
  const left = applyChanges(DATA, answerLeaving(DATA, SORT, "left", evening)).sorts.s!.letGoPlan!;
  expect(leftHomeOn(left, at("2027-01-20T10:00:00"))).toBe(DAY);
  // A record from before: the day of its last change.
  expect(leftHomeOn({ ...plan, done: true }, evening)).toBe(DAY);
  // It hasn't left before they say so, whichever day it was planned for.
  expect(leftHomeOn(plan, evening)).toBeNull();
  expect(startedPlaces(DATA)).toEqual([]);
});

test("on its day it goes out from the morning, and in the evening it is asked about instead", () => {
  expect(out(DATA, "2027-01-05T09:00:00")).toEqual([]);
  expect(out(DATA, `${DAY}T04:00:00`)).toEqual(["s", "b"]);
  expect(out(DATA, `${DAY}T17:59:00`)).toEqual(["s", "b"]);
  expect(out(DATA, `${DAY}T18:00:00`)).toEqual([]);
  // The day after it is no longer going out: it is asked about all day.
  expect(out(DATA, "2027-01-07T09:00:00")).toEqual([]);
  expect(asked(DATA, "2027-01-07T09:00:00")).toEqual(["s", "b"]);
});

test("another day, and the day it really left", () => {
  const later = at("2027-01-09T10:00:00");
  for (const ref of [SORT, BOX]) {
    const moved = applyChanges(DATA, moveLeaving(DATA, ref, "2027-01-16", later));
    expect(asked(moved, "2027-01-09T20:00:00")).not.toContain(ref.id);
    expect(out(moved, "2027-01-16T08:00:00")).toEqual([ref.id]);
    // Never into the past, and "not today" doesn't follow it to its new day.
    const put = applyChanges(DATA, answerLeaving(DATA, ref, "tomorrow", at(`${DAY}T19:00:00`)));
    const back = applyChanges(put, moveLeaving(put, ref, "2027-01-02", at(`${DAY}T19:01:00`)));
    expect(leavingPlanOf(back, ref)).toEqual({ ...plan, when: DAY });

    const gone = applyChanges(DATA, leftOnDay(DATA, ref, "2027-01-08", later));
    expect(leavingPlanOf(gone, ref)).toMatchObject({ done: true, leftOn: "2027-01-08" });
    const ahead = applyChanges(DATA, leftOnDay(DATA, ref, "2027-02-01", later));
    expect(leavingPlanOf(ahead, ref)).toMatchObject({ leftOn: "2027-01-09" });
  }
});

test("an answer that is taken back lets the thing wait again, on the day it had", () => {
  const evening = at("2027-01-09T19:00:00");
  for (const ref of [SORT, BOX]) {
    const gone = applyChanges(DATA, answerLeaving(DATA, ref, "left", evening));
    const again = applyChanges(gone, unanswerLeaving(gone, ref, undefined, evening));
    expect(leavingPlanOf(again, ref)).toEqual(plan);
    expect(asked(again, "2027-01-09T19:01:00")).toContain(ref.id);
    // Kept: nothing is left of the plan, so it takes the one from before.
    const kept = applyChanges(DATA, answerLeaving(DATA, ref, "kept", evening));
    expect(unanswerLeaving(kept, ref, undefined, evening)).toEqual([]);
    const back = applyChanges(kept, unanswerLeaving(kept, ref, plan, evening));
    expect(leavingPlanOf(back, ref)).toEqual(plan);
    // No answer to take back.
    expect(unanswerLeaving(DATA, ref, undefined, evening)).toEqual([]);
  }
  expect(unanswerLeaving(DATA, { from: "sort", id: "gone" }, plan, evening)).toEqual([]);
});

test("which day is asked only when it can have been another one", () => {
  const d = applyChanges(DATA, [
    put("sorts", { ...DATA.sorts.s!, journalDate: "2027-01-05" }),
    put("maybeBoxes", { ...DATA.maybeBoxes.b!, revisitedAt: at(`${DAY}T10:00:00`) }),
  ]);
  expect(leftSince(d, SORT)).toBe("2027-01-05");
  expect(leftSince(d, BOX)).toBe(DAY);
  expect(asksWhichDay(d, SORT, at(`${DAY}T19:00:00`))).toBe(false);
  expect(asksWhichDay(d, SORT, at("2027-01-07T09:00:00"))).toBe(true);
  // Planned for later and gone on the day it was planned: there is only today.
  const soon = applyChanges(d, moveLeaving(d, BOX, "2027-01-20", at(`${DAY}T10:00:00`)));
  expect(asksWhichDay(soon, BOX, at(`${DAY}T19:00:00`))).toBe(false);
  expect(asksWhichDay(soon, BOX, at("2027-01-09T09:00:00"))).toBe(true);
});

test("something that goes back to the store is brought up a day before its last day", () => {
  const back = backByDay({ way: "return" as const, when: "2027-01-30", done: false }, "2027-01-20");
  expect(back).toMatchObject({ when: "2027-01-20", backBy: "2027-01-20" });
  expect(backByDay(back, null)).toEqual({ way: "return", when: "2027-01-20", done: false });
  const dress = { ...back, when: "2027-01-12" };
  const d = applyChanges(emptyData(), [
    put("sorts", { ...sort, letGoPlan: { ...dress, when: "2027-01-25" } } as SortSession),
  ]);
  expect(out(d, "2027-01-18T09:00:00")).toEqual([]);
  // All of the day before, evening too, and on the last day.
  expect(out(d, "2027-01-19T09:00:00")).toEqual(["s"]);
  expect(out(d, "2027-01-19T20:00:00")).toEqual(["s"]);
  expect(out(d, "2027-01-20T09:00:00")).toEqual(["s"]);
  expect(out(d, "2027-01-21T09:00:00")).toEqual([]);
  expect(lastDayBack({ ...dress, way: "donate" }, "2027-01-19")).toBeNull();
  expect(lastDayBack({ ...dress, done: true }, "2027-01-19")).toBeNull();
});

const boots = (last: Partial<LeavingPlan>) =>
  applyChanges(emptyData(), [
    put("sorts", {
      ...sort,
      letGoPlan: { way: "return", when: "2027-01-14", backBy: "2027-01-14", done: false, ...last },
    } as SortSession),
  ]);
const bootsPlan = (data: Data) => leavingPlanOf(data, SORT)!;

test("once they have picked another day, the last day isn't said again on that day", () => {
  const noon = at("2027-01-13T12:42:00");
  const d = boots({ when: "2027-01-13" });
  expect(out(d, "2027-01-13T12:41:00")).toEqual(["s"]);
  const moved = applyChanges(d, moveLeaving(d, SORT, "2027-01-14", noon));
  expect(out(moved, "2027-01-13T12:43:00")).toEqual([]);
  expect(asked(moved, "2027-01-13T22:00:00")).toEqual([]);
  // One that was planned for its last day long before comes up on the day before, as promised.
  expect(out(boots({}), "2027-01-13T09:00:00")).toEqual(["s"]);
  // Picked for after the last day, it still comes up on the last one.
  const after = applyChanges(d, moveLeaving(d, SORT, "2027-01-17", noon));
  expect(isAfterLastDay(bootsPlan(after), "2027-01-17")).toBe(true);
  expect(isAfterLastDay(bootsPlan(after), "2027-01-14")).toBe(false);
  expect(out(after, "2027-01-14T09:00:00")).toEqual(["s"]);
  expect(out(after, "2027-01-15T09:00:00")).toEqual([]);
});

test("a last day that has passed is news once, until they answer", () => {
  const d = boots({});
  const [late, today] = ["2027-01-15T09:00:00", "2027-01-15"];
  expect(lastDayGone(bootsPlan(d), "2027-01-14")).toBeNull();
  expect(lastDayGone(bootsPlan(d), today)).toBe("2027-01-14");
  // It is as fresh as the day it passed, however long ago it was to leave.
  const old = boots({ when: "2027-01-08" });
  const since = (time: string) => leavingToAsk(old, at(time)).map((l) => l.since);
  expect(since("2027-01-10T09:00:00")).toEqual(["2027-01-08"]);
  expect(since("2027-01-13T09:00:00")).toEqual(["2027-01-13"]);
  expect(since("2027-01-20T09:00:00")).toEqual(["2027-01-15"]);
  for (const answer of [
    (data: Data) => answerLeaving(data, SORT, "tomorrow", at(late)),
    (data: Data) => moveLeaving(data, SORT, "2027-01-18", at(late)),
  ])
    expect(bootsPlan(applyChanges(d, answer(d)))).toMatchObject({ lateSaid: true });
  // "Not today" on the last day itself is no answer to that.
  const night = answerLeaving(d, SORT, "tomorrow", at("2027-01-14T23:00:00"));
  expect(bootsPlan(applyChanges(d, night)).lateSaid).toBeUndefined();
});

test("it can leave another way, on the day it had or from tomorrow, and today is over with that", () => {
  const way = (d: Data, time: string, how: { way: WayOut } = { way: "donate" }) =>
    bootsPlan(applyChanges(d, leaveAnotherWay(d, SORT, how, at(time))));
  const late = boots({ notToday: "2027-01-14", lateSaid: true });
  const donate = { way: "donate", done: false };
  // What was said about the store is over with it.
  const said = { notToday: "2027-01-15" };
  expect(way(late, "2027-01-15T09:00:00")).toEqual({ ...donate, ...said, when: "2027-01-16" });
  // Nothing is sold by tonight.
  expect(way(late, "2027-01-15T19:00:00", { way: "sell" })).toMatchObject({ when: "2027-01-22" });
  const later = boots({ when: "2027-01-20" });
  expect(way(later, "2027-01-15T09:00:00")).toEqual({ ...donate, ...said, when: "2027-01-20" });
  const sold = applyChanges(DATA, leaveAnotherWay(DATA, BOX, { way: "sell" }, at(`${DAY}T09:00`)));
  expect(sold.maybeBoxes.b).toMatchObject({ outcome: "letGo", letGoPlan: { way: "sell" } });
  const store = { way: "return", backBy: "2027-01-10" } as const;
  const back = applyChanges(sold, leaveAnotherWay(sold, BOX, store, at(`${DAY}T09:00`)));
  expect(leavingPlanOf(back, BOX)).toMatchObject({ ...store, when: "2027-01-10" });
  // The last day is today, and today says so.
  const last = { way: "return", backBy: DAY } as const;
  const now = applyChanges(sold, leaveAnotherWay(sold, BOX, last, at(`${DAY}T09:00`)));
  expect(leavingPlanOf(now, BOX)).toEqual({ ...last, when: DAY, done: false });
});

test("“Not today” about the last day doesn’t change a later day they picked", () => {
  const later = boots({ when: "2027-01-20" });
  const said = applyChanges(later, answerLeaving(later, SORT, "tomorrow", at("2027-01-13T09:00")));
  expect(bootsPlan(said)).toMatchObject({ when: "2027-01-20", notToday: "2027-01-13" });
  expect(out(said, "2027-01-13T10:00")).toEqual([]);
  expect(out(said, "2027-01-14T10:00")).toEqual(["s"]);
});

test("the last day can be said later, or put right", () => {
  const morning = at("2027-01-10T09:00:00");
  const plain = { way: "return", when: "2027-01-17", done: false };
  const d = boots({ when: "2027-01-17", backBy: undefined });
  const known = applyChanges(d, sayLastDay(d, SORT, "2027-01-14", morning));
  expect(bootsPlan(known)).toMatchObject({ when: "2027-01-14", backBy: "2027-01-14" });
  const off = applyChanges(known, sayLastDay(known, SORT, null, morning));
  expect(bootsPlan(off)).toEqual({ ...plain, when: "2027-01-14" });
  // Only for what goes to a store.
  expect(sayLastDay(DATA, SORT, "2027-01-14", morning)).toEqual([]);
});

test("a part of a pile leaves its own way, on its own day, and is answered by itself", () => {
  const dress = {
    what: "One dress",
    plan: { ...plan, way: "return" as const, when: "2027-01-05" },
  };
  const rags = { what: "Rags", plan };
  const d = applyChanges(DATA, [put("sorts", { ...DATA.sorts.s!, alsoLeaves: [dress, rags] })]);
  expect(stillLeaving(d).map((l) => l.what)).toEqual(["One dress", "Old towels", "Rags", ""]);
  const [first] = stillLeaving(d);
  expect(first).toMatchObject({ from: "sort", name: "Basket", plan: { way: "return" } });
  const gone = applyChanges(d, answerLeaving(d, first!, "left", at("2027-01-05T19:00:00")));
  expect(stillLeaving(gone).map((l) => l.what)).toEqual(["Old towels", "Rags", ""]);
  expect(gone.sorts.s!.letGoPlan!.done).toBe(false);
  const kept = applyChanges(d, answerLeaving(d, first!, "kept", 1));
  expect(kept.sorts.s!.alsoLeaves).toEqual([{ ...dress, plan: null }, rags]);
  expect(applyChanges(kept, undoLeaving(kept, first!, dress.plan, 1)).sorts.s!.alsoLeaves).toEqual([
    dress,
    rags,
  ]);
  expect(answerLeaving(d, { from: "sort", id: "s~7" }, "left", 1)).toEqual([]);
});

test("what makes room says what for", () => {
  const leaves = (letGoWhat: string, letGoPlan: LeavingPlan) => {
    const chair = { ...stamps, id: "p", item: "Chair", letGoWhat, letGoPlan };
    return stillLeaving(
      applyChanges(emptyData(), [put("pauses", chair as unknown as PauseRecord)]),
    );
  };
  const room = { ...plan, way: null };
  expect(leaves("Stool", room)).toEqual([
    { from: "pause", id: "p", what: "Stool", name: "", makesRoomFor: "Chair", plan: room },
  ]);
  // The thing itself goes back to the store: it makes room for nothing.
  const back = { ...plan, way: "return" as const };
  expect(leaves("Chair", back)).toEqual([
    { from: "pause", id: "p", what: "Chair", name: "", plan: back },
  ]);
});
