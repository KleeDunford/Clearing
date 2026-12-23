import { answerSafety, SAFETY_ITEMS, safetySteps, supportNeeded } from ".";
import { saveCheckIn } from "../check-in";
import { applyChanges, emptyData, safetyOf } from "../data";
import type { Data, SafetyAnswer, SafetyItem } from "../types";

const NOW = new Date("2027-03-01T10:00:00").getTime();
const answer = (d: Data, item: SafetyItem, a: SafetyAnswer, now = NOW) =>
  applyChanges(d, answerSafety(d, item, a, now));

test("problems first, then not sure, then what hasn't been asked", () => {
  let d = answer(emptyData(), "exits", "ok");
  d = answer(d, "bed", "problem");
  d = answer(d, "paths", "problem");
  d = answer(d, "alarms", "unsure");
  const steps = safetySteps(d);
  expect(steps).toHaveLength(SAFETY_ITEMS.length);
  expect(steps.slice(0, 4)).toEqual([
    { item: "paths", state: "problem" },
    { item: "bed", state: "problem" },
    { item: "alarms", state: "unsure" },
    { item: "heaters", state: "unanswered" },
  ]);
  expect(steps.at(-1)).toEqual({ item: "exits", state: "ok" });
});

test("a fixed problem keeps its date until it comes back", () => {
  let d = answer(emptyData(), "stove", "problem");
  d = answer(d, "stove", "ok", NOW + 1);
  d = answer(d, "stove", "ok", NOW + 2);
  expect(safetyOf(d).fixedAt.stove).toBe(NOW + 1);
  expect(safetySteps(d).find((s) => s.item === "stove")?.state).toBe("fixed");
  d = answer(d, "stove", "problem");
  expect(safetyOf(d).fixedAt).toEqual({});
});

test("Help is offered for danger and for distress, and not for everything", () => {
  let d = emptyData();
  expect(supportNeeded(d)).toEqual([]);
  for (const item of ["housing", "bed", "exits", "bathroom"] as const)
    d = answer(d, item, "problem");
  d = answer(d, "alarms", "unsure");
  const answers = { space: 4, lettingGo: 4, bringingIn: 4, distress: 3, life: 1 } as const;
  d = applyChanges(d, saveCheckIn(d, { answers, note: "" }, NOW));
  expect(supportNeeded(d)).toEqual(["exits", "bathroom", "housing", "distress"]);
});
