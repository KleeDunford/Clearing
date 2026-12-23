import {
  answerSafety,
  doSafetyStep,
  notFixedYet,
  SAFETY_ITEMS,
  safetyForToday,
  safetyNotToday,
  safetySteps,
  safetyStepsLeft,
  supportNeeded,
  undoSafetyStep,
} from ".";
import { saveCheckIn } from "../check-in";
import { applyChanges, emptyData, safetyOf } from "../data";
import { practiceDates } from "../roadmap";
import { addRoom } from "../rooms";
import { DAY_MS, journalDateFor } from "../time";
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

test("a first step is done once, here and on a room's list, and can be taken back", () => {
  const steps = ["Clear the floor.", "Tuck the cord away."];
  let d = answer(emptyData(), "paths", "problem");
  const room = { id: "b", name: "Bedroom", kind: "bedroom" as const, purpose: "" };
  d = applyChanges(
    d,
    addRoom(d, { ...room, steps: steps.map((text) => ({ text, safety: true })) }, NOW),
  );
  const ticks = () => d.rooms.b!.steps.map((s) => s.doneAt);
  d = applyChanges(d, doSafetyStep(d, "paths", steps[0]!, NOW + 5));
  expect(doSafetyStep(d, "paths", steps[0]!, NOW + 6)).toEqual([]);
  expect(safetyStepsLeft(d, "paths", steps)).toEqual([steps[1]]);
  expect(ticks()).toEqual([NOW + 5, null]);
  // It counts as practice, whether the thing is fixed or not.
  expect([...practiceDates(d, "safe")]).toEqual([journalDateFor(NOW)]);

  d = applyChanges(d, undoSafetyStep(d, "paths", steps[0]!, NOW + 7));
  expect(safetyStepsLeft(d, "paths", steps)).toEqual(steps);
  expect(ticks()).toEqual([null, null]);
});

test("a fix taken back keeps the steps they did; a new problem starts them again", () => {
  const steps = ["Clear the floor."];
  let d = answer(emptyData(), "paths", "problem");
  d = applyChanges(d, doSafetyStep(d, "paths", steps[0]!, NOW));
  d = answer(d, "paths", "ok", NOW + 1);
  d = applyChanges(d, notFixedYet(d, "paths", NOW + 2));
  expect(safetySteps(d)[0]).toEqual({ item: "paths", state: "problem" });
  expect(safetyOf(d).fixedAt).toEqual({});
  expect(safetyStepsLeft(d, "paths", steps)).toEqual([]);

  d = answer(answer(d, "paths", "ok", NOW + 3), "paths", "problem", NOW + DAY_MS);
  expect(safetyStepsLeft(d, "paths", steps)).toEqual(steps);
});

test("what blocks the way stays on Today until it is fixed, except on a day they said no", () => {
  const today = journalDateFor(NOW);
  let d = answer(emptyData(), "bed", "problem");
  // Not everything on the list is urgent.
  expect(safetyForToday(d, today)).toBeNull();
  d = answer(answer(d, "stairs", "problem"), "paths", "problem");
  expect(safetyForToday(d, today)).toBe("paths");
  d = applyChanges(d, safetyNotToday(d, NOW));
  expect(safetyForToday(d, today)).toBeNull();
  expect(safetyForToday(d, journalDateFor(NOW + DAY_MS))).toBe("paths");
  d = answer(d, "paths", "ok", NOW + DAY_MS);
  expect(safetyForToday(d, journalDateFor(NOW + DAY_MS))).toBe("stairs");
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
