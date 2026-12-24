import {
  answerSafety,
  doLetterStep,
  doSafetyStep,
  lastLetter,
  letterComesBack,
  letterDay,
  letterOnToday,
  letterStepNow,
  letterSteps,
  letterStepsDone,
  letterToAskAbout,
  letterWaits,
  openLetter,
  removeLetter,
  safetyForToday,
  safetyNotes,
  safetyNotToday,
  safetyOpen,
  saveLetter,
  sayHowItWent,
  settleLetter,
  toldAnotherDay,
  undoLetterStep,
  visitOn,
} from ".";
import { createMaybeBox, dayBeforeLetter } from "../maybe";
import { applyChanges, emptyData, patchMain, safetyOf } from "../data";
import { practiceDates } from "../roadmap";
import { addRoom, rateRoom } from "../rooms";
import type { Change, Data } from "../types";

const at = (day: string, hour = "10") => new Date(`${day}T${hour}:00:00`).getTime();
const NOW = at("2027-01-05");
const TODAY = "2027-01-05";
const DAY = "2027-01-29";
const run = (d: Data, ...rules: ((d: Data) => Change[])[]) =>
  rules.reduce((now, rule) => applyChanges(now, rule(now)), d);
const withLetter = (from: "landlord" | "court" | "unsure" = "landlord", day: string | null = DAY) =>
  run(emptyData(), (d) => saveLetter(d, { from, day }, NOW));

test("a letter keeps who it is from and its day, and can be changed or taken out", () => {
  let d = withLetter();
  expect(openLetter(d)).toMatchObject({ from: "landlord", day: DAY, about: "", done: [] });
  expect(letterDay(d)).toBe(DAY);
  expect(safetyOf(d).answers.housing).toBe("problem");

  d = run(
    d,
    (d) => doLetterStep(d, "note", NOW),
    (d) => saveLetter(d, { from: "landlord", day: null, about: " The hall " }, NOW + 1),
  );
  // The same letter, with what they did about it.
  expect(safetyOf(d).letters).toHaveLength(1);
  expect(openLetter(d)).toMatchObject({ day: null, about: "The hall", done: [{ step: "note" }] });

  d = run(d, (d) => removeLetter(d, NOW + 2));
  expect([lastLetter(d), safetyOf(d).answers.housing]).toEqual([null, undefined]);
  expect(removeLetter(d, NOW + 3)).toEqual([]);
});

test("its day stands on Today until it has passed, and not while names are hidden", () => {
  const d = withLetter();
  expect(letterOnToday(d, TODAY)).toEqual({ from: "landlord", day: DAY });
  expect(letterOnToday(d, DAY)).toEqual({ from: "landlord", day: DAY });
  expect(letterOnToday(d, "2027-01-30")).toBeNull();
  expect(letterOnToday(withLetter("landlord", null), TODAY)).toBeNull();
  const hidden = run(d, (d) => [patchMain(d, "settings", { discreet: true }, NOW)]);
  expect(letterOnToday(hidden, TODAY)).toBeNull();
});

test("the day after, it asks once how it went", () => {
  const d = withLetter();
  const after = "2027-01-30";
  expect(letterToAskAbout(d, DAY)).toBeNull();
  expect(letterToAskAbout(d, after)).not.toBeNull();
  // Until they say so, no step stands there: those were for the day.
  expect(letterStepNow(d, after)).toBeNull();
  const said = (how: "passed" | "back" | null) => run(d, (d) => sayHowItWent(d, how, at(after)));

  const passed = said("passed");
  expect([openLetter(passed), letterToAskAbout(passed, after)]).toEqual([null, null]);
  expect(safetyOf(passed)).toMatchObject({
    answers: { housing: "ok" },
    fixedAt: { housing: at(after) },
  });
  expect(sayHowItWent(passed, "passed", at(after))).toEqual([]);

  // They'd rather not say: it isn't asked again.
  expect(letterToAskAbout(said(null), after)).toBeNull();
  expect(openLetter(said(null))).toMatchObject({ day: null, went: [{ day: DAY, how: null }] });
});

test("on the day and after it there are no steps, whatever they say about it", () => {
  const after = "2027-01-30";
  const d = run(withLetter(), (d) => doLetterStep(d, "list", NOW));
  expect(letterStepNow(d, "2027-01-28")?.step).toBe("note");
  expect(letterStepNow(d, DAY)).toBeNull();
  for (const how of ["back", "else", null] as const) {
    const said = run(d, (d) => sayHowItWent(d, how, at(after)));
    expect(letterStepNow(said, after)).toBeNull();
    expect(safetyOpen(said, after)).toEqual([]);
    // Nobody loses a tick.
    expect(letterStepsDone(openLetter(said)!)).toEqual(["list"]);
    // Only "They're coming back" has something to come back to.
    expect(letterComesBack(said)).toEqual(how === "back" ? { from: "landlord" } : null);
    expect(letterWaits(said)).toBe(how !== null);
  }
});

test("coming back, with a new day: what was for that day is there again, and what they wrote stays done", () => {
  let d = run(
    withLetter(),
    (d) => doLetterStep(d, "note", NOW),
    (d) => doLetterStep(d, "someone", NOW),
    (d) => doLetterStep(d, "list", NOW),
    (d) => sayHowItWent(d, "back", at("2027-01-30")),
  );
  d = run(d, (d) => saveLetter(d, { from: "landlord", day: "2027-02-12" }, at("2027-01-30")));
  expect(letterComesBack(d)).toBeNull();
  expect(letterStepsDone(openLetter(d)!)).toEqual(["note"]);
  // Whoever was there the first time is asked, not told.
  expect(toldAnotherDay(openLetter(d)!)).toBeNull();
});

test("a day that moves: whoever was asked hears the new one, and the box moves too", () => {
  const box = (id: string, revisitOn: string) => (d: Data) =>
    createMaybeBox(d, { id, label: id, revisitOn }, NOW);
  let d = run(
    withLetter(),
    ...(["note", "names", "someone", "list"] as const).map(
      (step) => (d: Data) => doLetterStep(d, step, NOW),
    ),
    (d) => box("before", dayBeforeLetter(d, TODAY)!)(d),
    box("own", "2027-02-02"),
    (d) => saveLetter(d, { from: "landlord", day: DAY, about: "The hall" }, NOW),
  );
  expect(letterStepNow(d, TODAY)).toBeNull();
  const move = (day: string | null, now = at("2027-01-14")) =>
    (d = run(d, (d) => saveLetter(d, { from: "landlord", day }, now)));
  move("2027-02-05");
  expect(letterStepNow(d, "2027-01-14")).toEqual({ step: "someone", at: 3, of: 4 });
  expect(toldAnotherDay(openLetter(d)!)).toBe(DAY);
  expect([d.maybeBoxes.before!.revisitOn, d.maybeBoxes.own!.revisitOn]).toEqual([
    "2027-02-04",
    "2027-02-02",
  ]);
  // It is a minute, and somebody may come on the wrong day: before the paths.
  const unsafe = run(d, (d) => answerSafety(d, "paths", "problem", NOW));
  expect(safetyForToday(unsafe, "2027-01-14")?.item).toBe("housing");
  // Moved back to the day they know, there is nothing to tell. Told, it is done.
  expect(letterStepNow(move(DAY), "2027-01-14")).toBeNull();
  move("2027-02-06");
  d = run(d, (d) => doLetterStep(d, "someone", at("2027-01-14")));
  expect([letterStepNow(d, "2027-01-14"), toldAnotherDay(openLetter(d)!)]).toEqual([null, null]);
  // A day before today is no day for a box: it comes up today.
  move("2027-01-15");
  expect(d.maybeBoxes.before!.revisitOn).toBe("2027-01-14");
});

test("a new day put in before they said how the last one went: that visit has been", () => {
  const d = run(
    withLetter(),
    (d) => doLetterStep(d, "someone", NOW),
    (d) => saveLetter(d, { from: "landlord", day: "2027-02-12" }, at("2027-01-31")),
  );
  expect(openLetter(d)).toMatchObject({ day: "2027-02-12", went: [{ day: DAY, how: null }] });
  expect([toldAnotherDay(openLetter(d)!), letterStepsDone(openLetter(d)!)]).toEqual([null, []]);
});

test("the day itself holds what they wrote about it, and not while names are hidden", () => {
  const d = run(withLetter(), (d) =>
    saveLetter(d, { from: "landlord", day: DAY, about: "10 in the morning" }, NOW),
  );
  expect(visitOn(d, DAY)).toEqual({ from: "landlord", about: "10 in the morning" });
  expect(visitOn(d, "2027-01-28")).toBeNull();
  expect(
    visitOn(
      run(d, (d) => settleLetter(d, NOW)),
      DAY,
    ),
  ).toBeNull();
  const hidden = run(d, (d) => [patchMain(d, "settings", { discreet: true }, NOW)]);
  expect(visitOn(hidden, DAY)).toBeNull();
});

test("its steps are the ones for who it is from", () => {
  const steps = (from: "landlord" | "city" | "court" | "unsure", day: string | null = DAY) =>
    letterSteps({ from, day });
  expect(steps("landlord")).toEqual(["note", "names", "someone", "list"]);
  expect(steps("landlord", null)).toEqual(["note", "names", "list"]);
  for (const from of ["landlord", "city", "unsure"] as const)
    expect(steps(from)).not.toContain("clerk");
  expect(steps("court")[0]).toBe("clerk");

  let d = withLetter();
  expect(letterStepNow(d, TODAY)).toEqual({ step: "note", at: 1, of: 4 });
  d = run(d, (d) => doLetterStep(d, "note", NOW));
  expect(letterStepNow(d, TODAY)).toEqual({ step: "names", at: 2, of: 4 });
  expect(doLetterStep(d, "note", NOW)).toEqual([]);
  // It counts as having been there.
  expect([...practiceDates(d, "safe")]).toEqual([TODAY]);
  d = run(d, (d) => undoLetterStep(d, "note", NOW));
  expect(letterStepNow(d, TODAY)?.step).toBe("note");
});

test("with a letter: the way out, its first step, the paths and the stove, and then the rest of it", () => {
  let d = withLetter();
  for (const item of ["alarms", "stove", "paths", "exits"] as const)
    d = run(d, (d) => answerSafety(d, item, "problem", NOW));
  d = run(d, (d) => answerSafety(d, "heaters", "unsure", NOW));
  const order = () => safetyOpen(d, TODAY).map((s) => s.item);
  expect(order()).toEqual(["exits", "housing", "paths", "stove", "alarms", "heaters"]);
  expect(safetyOpen(d, TODAY).filter((s) => s.leads)).toHaveLength(4);
  d = run(d, (d) => doLetterStep(d, "note", NOW));
  expect(order()).toEqual(["exits", "paths", "stove", "housing", "alarms", "heaters"]);
  expect(safetyOpen(d, TODAY)[3]).toMatchObject({ leads: true, route: "/safety/letter" });

  // "Not today" on the letter leaves the way out where it is.
  d = run(d, (d) => safetyNotToday(d, "housing", NOW));
  expect(safetyForToday(d, TODAY)?.item).toBe("exits");

  // With nothing left to do for it, the others come up, and its day still stands there.
  for (const step of letterSteps(openLetter(d)!)) d = run(d, (d) => doLetterStep(d, step, NOW));
  expect(order()).toEqual(["exits", "paths", "stove", "alarms", "heaters"]);
  expect(letterOnToday(d, TODAY)).not.toBeNull();
});

test("somebody who said on the list that there is a letter is asked about it", () => {
  // What "Not right now" meant for this one before there was a page for it.
  let d = run(emptyData(), (d) => answerSafety(d, "housing", "problem", NOW));
  expect(openLetter(d)).toBeNull();
  expect(safetyForToday(d, TODAY)).toMatchObject({ item: "housing", leads: true });
  // No letter, said on the list, puts the open one behind them. A new one is another letter.
  d = run(
    d,
    (d) => saveLetter(d, { from: "court", day: null }, NOW),
    (d) => answerSafety(d, "housing", "ok", NOW + 1),
  );
  expect([openLetter(d), lastLetter(d)?.settledAt]).toEqual([null, NOW + 1]);
  d = run(d, (d) => saveLetter(d, { from: "landlord", day: null }, NOW + 2));
  expect(safetyOf(d).letters).toHaveLength(2);
  expect(safetyOf(d).fixedAt.housing).toBeUndefined();
  d = run(d, (d) => settleLetter(d, NOW + 3));
  expect(safetyOf(d).answers.housing).toBe("ok");
});

test("what got better at home, by day, for the notebook", () => {
  const room = { id: "k", name: "Kitchen", kind: "kitchen" as const, purpose: "" };
  const d = run(
    withLetter(),
    (d) => addRoom(d, room, NOW),
    (d) => rateRoom(d, "k", 2, "", at("2027-01-06")),
    (d) => rateRoom(d, "k", 2, "", at("2027-01-07")),
    (d) => rateRoom(d, "k", 4, "", at("2027-01-08")),
    (d) => answerSafety(d, "stove", "problem", NOW),
    (d) => doSafetyStep(d, "stove", "One", at("2027-01-06", "11")),
    (d) => doSafetyStep(d, "stove", "Two", at("2027-01-06", "12")),
    (d) => answerSafety(d, "stove", "ok", at("2027-01-07", "11")),
    (d) => doLetterStep(d, "note", at("2027-01-06", "13")),
    (d) => sayHowItWent(d, "passed", at("2027-01-30")),
  );
  expect(safetyNotes(d).map(({ at: _at, ...note }) => note)).toEqual([
    { on: "2027-01-06", kind: "steps", item: "stove", steps: ["One", "Two"] },
    { on: "2027-01-06", kind: "letter", from: "landlord", steps: ["note"] },
    { on: "2027-01-07", kind: "right", item: "stove" },
    { on: "2027-01-08", kind: "roomBetter", roomId: "k", use: 4 },
    { on: "2027-01-30", kind: "letterSettled", from: "landlord", passed: true },
  ]);
});
