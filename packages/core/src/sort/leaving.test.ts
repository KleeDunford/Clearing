import { applyChanges, emptyData, patchMain, put } from "../data";
import { addDays } from "../time";
import type { Data, LeavingPlan, MaybeBox, PauseRecord, SortSession } from "../types";
import {
  answerLeaving,
  askedSince,
  asksWhichDay,
  backByDay,
  goingOutToday,
  lastDayBack,
  leavingPlanOf,
  leavingToAsk,
  leftHomeOn,
  leftOnDay,
  leftSince,
  moveLeaving,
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
