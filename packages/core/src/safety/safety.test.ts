import {
  answerSafety,
  doSafetyStep,
  notFixedYet,
  SAFETY_ITEMS,
  safetyForToday,
  safetyNotQuite,
  safetyNotToday,
  safetyOpen,
  safetyStepNow,
  safetySteps,
  safetyStepsLeft,
  saidInLesson,
  sayInLesson,
  supportNeeded,
  undoSafetyNotToday,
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
    { item: "stove", state: "unanswered" },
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

  // Yes and no again on one day is a slip.
  d = answer(answer(d, "paths", "ok", NOW + 3), "paths", "problem", NOW + 4);
  expect(safetyStepsLeft(d, "paths", steps)).toEqual([]);

  d = answer(answer(d, "paths", "ok", NOW + 5), "paths", "problem", NOW + DAY_MS);
  expect(safetyStepsLeft(d, "paths", steps)).toEqual(steps);
});

test("the step they are on says its place, also when another was done first", () => {
  const steps = ["One", "Two", "Three"];
  let d = answer(emptyData(), "paths", "problem");
  const now = () => safetyStepNow(d, "paths", steps);
  const did = (text: string) => (d = applyChanges(d, doSafetyStep(d, "paths", text, NOW)));
  expect(now()).toEqual({ text: "One", at: 1, of: 3 });
  did("Two");
  expect(now()).toEqual({ text: "One", at: 1, of: 3 });
  did("One");
  expect(now()).toEqual({ text: "Three", at: 3, of: 3 });
  did("Three");
  expect(now()).toBeNull();
});

test("a lesson, the welcome and the list share one answer, and the last one counts", () => {
  const PATHS = "safety.paths";
  const say = (d: Data, said: string, now = NOW) =>
    applyChanges(d, sayInLesson(d, PATHS, said, now));
  const state = (d: Data) => safetySteps(d).find((s) => s.item === "paths")?.state;

  expect(saidInLesson(emptyData(), PATHS, "private")).toBeNull();
  expect(sayInLesson(emptyData(), PATHS, "private", NOW)).toEqual([]);
  // Tight is worth a look.
  let d = say(emptyData(), "tight");
  expect(state(d)).toBe("unsure");
  expect(saidInLesson(d, PATHS, "tight")).toBe("tight");
  // "I'm not sure", said on the list, isn't "tight".
  expect(saidInLesson(d, PATHS)).toBe("");
  expect(saidInLesson(d, PATHS, "clear")).toBe("");
  expect(saidInLesson(d, PATHS, "private")).toBe("private");

  // Blocked, said on the list. In the lesson it is clear now: that is a fix, and at once.
  d = answer(d, "paths", "problem");
  expect(saidInLesson(d, PATHS, "tight")).toBe("blocked");
  d = say(d, "clear", NOW + 1);
  expect(state(d)).toBe("fixed");
  expect(safetyForToday(d, journalDateFor(NOW))).toBeNull();
  expect(saidInLesson(d, PATHS, "blocked")).toBe("clear");
  // The same again is no news.
  expect(sayInLesson(d, PATHS, "clear", NOW + 2)).toEqual([]);

  expect(saidInLesson(answer(d, "alarms", "problem"), "safety.alarms")).toBe("silent");
  expect(saidInLesson(d, "room.purpose")).toBeNull();
});

test("the next open thing is there for Today until everything is right", () => {
  const today = journalDateFor(NOW);
  const next = (d: Data, day = today) => safetyForToday(d, day)?.item ?? null;
  let d = answer(answer(emptyData(), "bed", "problem"), "heaters", "unsure");
  expect(safetyForToday(d, today)).toEqual({
    item: "bed",
    state: "problem",
    leads: false,
    route: "/safety?item=bed",
  });
  d = answer(answer(answer(d, "stove", "problem"), "stairs", "problem"), "paths", "problem");
  expect(safetyOpen(d, today).map((s) => [s.item, s.leads])).toEqual([
    ["paths", true],
    ["stove", false],
    ["stairs", true],
    ["bed", false],
    ["heaters", false],
  ]);
  // "Not today" is for that one thing. The next stands there, and the list keeps them all.
  d = applyChanges(d, safetyNotToday(d, "paths", NOW));
  expect(next(d)).toBe("stove");
  expect(safetyOpen(d, today).at(-1)?.item).toBe("paths");
  expect(next(d, journalDateFor(NOW + DAY_MS))).toBe("paths");
  expect(next(applyChanges(d, undoSafetyNotToday(d, "paths", NOW)))).toBe("paths");
  // Never silence: the last one is one to look at.
  for (const item of ["paths", "stove", "stairs", "bed"] as const) d = answer(d, item, "ok");
  expect(safetyForToday(d, today)).toMatchObject({ item: "heaters", state: "unsure" });
  expect(next(answer(d, "heaters", "ok"))).toBeNull();
});

test("not quite: the steps start again behind the rest, and what was done stays kept", () => {
  const steps = ["One", "Two"];
  const today = journalDateFor(NOW);
  let d = answer(answer(emptyData(), "paths", "problem"), "bed", "problem");
  for (const text of steps) d = applyChanges(d, doSafetyStep(d, "paths", text, NOW));
  expect(safetyStepNow(d, "paths", steps)).toBeNull();
  d = applyChanges(d, safetyNotQuite(d, "paths", NOW + 1));
  expect(safetyStepNow(d, "paths", steps)).toEqual({ text: "One", at: 1, of: 2 });
  expect(safetyOf(d).stepsDone?.paths).toHaveLength(2);
  expect(safetyOpen(d, today).map((s) => s.item)).toEqual(["bed", "paths"]);
  // Taking back a step takes back the one of this round.
  d = applyChanges(d, doSafetyStep(d, "paths", "One", NOW + 2));
  d = applyChanges(d, undoSafetyStep(d, "paths", "One", NOW + 3));
  expect(safetyOf(d).stepsDone?.paths?.map((s) => s.doneAt)).toEqual([NOW, NOW]);
  expect(safetyNotQuite(answer(d, "paths", "ok"), "paths", NOW + 4)).toEqual([]);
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
