import { applyChanges, emptyData, patchMain, put } from "../data";
import { addDays } from "../time";
import type { Data, LeavingPlan, MaybeBox, SortSession } from "../types";
import {
  answerLeaving,
  askedSince,
  leavingToAsk,
  leftHomeOn,
  startedPlaces,
  stillLeaving,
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
const SORT = { from: "sort", id: "s" } as const;
const BOX = { from: "maybeBox", id: "b" } as const;

test("nothing asks before the evening of the day, then the next day, then every third", () => {
  expect(asked(DATA, `${DAY}T09:35:00`)).toEqual([]);
  expect(asked(DATA, `${DAY}T18:00:00`)).toEqual(["s", "b"]);
  // The evening begins with their reminder, and it is the same day until 4 am.
  const reminder = { on: true, time: "17:00", weekdays: [] };
  const early = applyChanges(DATA, [patchMain(DATA, "settings", { reminder }, 1)]);
  expect(asked(early, `${DAY}T17:05:00`)).toEqual(["s", "b"]);
  expect(asked(DATA, "2027-01-07T02:00:00")).toEqual(["s", "b"]);
  const days = Array.from({ length: 30 }, (_, i) => i).filter((i) =>
    askedSince(plan, addDays(DAY, i), false),
  );
  expect(days).toEqual([1, 4, 7, 10, 13, 16, 19, 22, 25, 28]);
  // Asked afresh each time, so it isn't pushed out by newer things.
  expect(askedSince(plan, "2027-01-07", false)).toBe(DAY);
  expect(askedSince(plan, "2027-01-10", false)).toBe("2027-01-10");
});

test("each answer ends the question, for a pile and for a box, and can be taken back", () => {
  const evening = at(`${DAY}T19:00:00`);
  for (const ref of [SORT, BOX]) {
    const after = (answer: Parameters<typeof answerLeaving>[2]) =>
      applyChanges(DATA, answerLeaving(DATA, ref, answer, evening));
    for (const answer of ["left", "tomorrow", "kept"] as const)
      expect(asked(after(answer), `${DAY}T19:01:00`)).not.toContain(ref.id);
    // Tomorrow is all of tomorrow.
    expect(asked(after("tomorrow"), "2027-01-07T08:00:00")).toContain(ref.id);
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
  expect(leftHomeOn(left, "2027-01-05", at("2027-01-20T10:00:00"))).toBe(DAY);
  // A record from before: the day of its last change.
  expect(leftHomeOn({ ...plan, done: true }, "2027-01-05", evening)).toBe(DAY);
  // Planned for the day itself it counts as gone that evening. For another day it waits.
  expect(leftHomeOn(plan, DAY, 1)).toBe(DAY);
  expect(leftHomeOn(plan, "2027-01-05", 1)).toBeNull();
  expect(startedPlaces(DATA)).toEqual([]);
});
