import { applyChanges, emptyData, patchMain, put } from "../data";
import { answerLeaving } from "../sort/leaving";
import type { Data, LeavingPlan, SortSession } from "../types";
import { deleteReflection, draftReflection, leftDay, leftDays, saveReflection } from ".";

const at = (time: string) => new Date(time).getTime();
const NIGHT = at("2027-01-22T23:22:00");
const plan: LeavingPlan = { way: "return", when: "2027-01-22", done: false };
const coat = {
  ...{ id: "c", createdAt: 1, updatedAt: 1, journalDate: "2027-01-18", area: "Puffer coat" },
  ...{ letGoWhat: "Puffer coat", letGoPlan: plan, firstTry: true, hardest: "", easier: "" },
  ...{ beliefs: [], counts: null },
} as unknown as SortSession;
const REF = { from: "sort", id: "c" } as const;
const planned = applyChanges(emptyData(), [put("sorts", coat)]);
const gone = applyChanges(planned, answerLeaving(planned, REF, "left", NIGHT));

const lines = (data: Data) =>
  leftDays(data).map(({ date, wentOut }) => [date, ...wentOut.map((w) => w.what)]);

test("what they said is gone stands on its day, also when nobody looked back on it", () => {
  expect(leftDays(planned)).toEqual([]);
  expect(lines(gone)).toEqual([["2027-01-22", "Puffer coat"]]);
  expect(leftDay(gone, "2027-01-22")!.wentOut).toMatchObject([{ way: "return", ref: REF }]);
  expect(leftDay(gone, "2027-01-21")).toBeNull();
  // Not in the list of somebody who is here for another person.
  const other = applyChanges(gone, [patchMain(gone, "profile", { audience: "supporter" }, 1)]);
  expect(leftDays(other)).toEqual([]);
});

test("a day that is written has it already, and one that is deleted stays gone", () => {
  const written = applyChanges(
    gone,
    saveReflection(gone, draftReflection(gone, "2027-01-22", NIGHT), NIGHT),
  );
  expect(written.reflections["2027-01-22"]!.wentOut).toMatchObject([{ what: "Puffer coat" }]);
  expect(leftDays(written)).toEqual([]);
  const removed = applyChanges(written, deleteReflection(written, "2027-01-22", NIGHT));
  expect(leftDays(removed)).toEqual([]);
  expect(removed.sorts.c!.letGoPlan).toMatchObject({ done: true, leftOn: "2027-01-22" });
  // Written again that night, it is on the list again.
  expect(draftReflection(removed, "2027-01-22", NIGHT).wentOut).toMatchObject([
    { what: "Puffer coat" },
  ]);
});
