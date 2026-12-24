import { applyLess, declineLess, needItLess } from ".";
import { saveCheckIn } from "../check-in";
import { answerSafety, SAFETY_ITEMS, saveLetter, sayHowItWent } from "../safety";
import {
  applyChanges,
  DEFAULT_SETTINGS,
  emptyData,
  patchMain,
  profileOf,
  put,
  settingsOf,
} from "../data";
import { addDays, journalDateFor, weekdayOf } from "../time";
import type { Data, HabitKey, Reflection } from "../types";

const TODAY = "2027-03-20";
const NOW = new Date(`${TODAY}T20:00:00`).getTime();
const laterNow = (date: string) => new Date(`${date}T20:00:00`).getTime();

/** Someone with nightly reminders who looked back on `days` of the evenings up to today. */
function person(roadmap: HabitKey[], days: number, skip: (date: string) => boolean = () => false) {
  let d = emptyData();
  d = applyChanges(d, [
    patchMain(d, "profile", { roadmap }, 1),
    patchMain(d, "settings", { reminder: { ...DEFAULT_SETTINGS.reminder, on: true } }, 1),
  ]);
  const dates = Array.from({ length: days }, (_, i) => addDays(TODAY, -i)).filter((x) => !skip(x));
  return applyChanges(
    d,
    dates.map((id) => put("reflections", { id, createdAt: 1, updatedAt: 1 } as Reflection)),
  );
}
const say = (d: Data, yes: boolean, now = NOW) => {
  const offer = needItLess(d, journalDateFor(now))!;
  return applyChanges(d, (yes ? applyLess : declineLess)(d, offer, now));
};

test("nothing is offered before some weeks of practice", () => {
  expect(needItLess(emptyData(), TODAY)).toBeNull();
  expect(needItLess(person([], 19), TODAY)).toBeNull();
  // Every evening for two weeks is a good start, and not yet a habit.
  expect(needItLess(person(["reflect"], 14), TODAY)).toBeNull();
  expect(needItLess(person(["reflect"], 15), TODAY)?.kind).toBe("nextHabit");
});

test("clearing the way settles it at once, and a problem still open never does", () => {
  const start = applyChanges(person(["safe", "sort"], 0), [
    patchMain(emptyData(), "profile", { roadmap: ["safe", "sort"], roadmapAskedOn: TODAY }, 1),
  ]);
  const answer = (d: Data, item: "paths" | "exits", said: "problem" | "ok") =>
    applyChanges(d, answerSafety(d, item, said, NOW));
  expect(needItLess(start, TODAY)).toBeNull();
  const open = answer(answer(start, "paths", "problem"), "exits", "problem");
  expect(needItLess(answer(open, "paths", "ok"), TODAY)).toBeNull();
  expect(needItLess(answer(answer(open, "paths", "ok"), "exits", "ok"), TODAY)).toEqual({
    kind: "nextHabit",
    settled: "safe",
    next: "sort",
  });
});

test("nobody is asked whether something feels settled while there is a letter", () => {
  const start = person(["safe", "sort"], 0);
  const fixed = applyChanges(
    applyChanges(start, answerSafety(start, "paths", "problem", NOW)),
    answerSafety(
      applyChanges(start, answerSafety(start, "paths", "problem", NOW)),
      "paths",
      "ok",
      NOW,
    ),
  );
  expect(needItLess(fixed, TODAY)?.kind).toBe("nextHabit");
  const letter = applyChanges(
    fixed,
    saveLetter(fixed, { from: "landlord", day: addDays(TODAY, -1) }, NOW),
  );
  expect(needItLess(letter, TODAY)).toBeNull();
  const said = (how: "passed" | "back" | null) =>
    needItLess(applyChanges(letter, sayHowItWent(letter, how, NOW)), TODAY)?.kind;
  expect([said("back"), said("passed"), said(null)]).toEqual([undefined, "nextHabit", "nextHabit"]);
});

test("reminders thin out where the habit is strongest, and stay where it is weakest", () => {
  // They tend to skip Mondays and Thursdays.
  let d = person([], 28, (date) => [1, 4].includes(weekdayOf(date)));
  expect(needItLess(d, TODAY)).toEqual({ kind: "fewerReminders", lookBacks: 20, keep: [0, 1, 4] });
  d = say(d, true);
  expect(settingsOf(d).reminder).toEqual({ on: true, time: "20:00", weekdays: [0, 1, 4] });
  expect(needItLess(d, addDays(TODAY, 1))).toBeNull();
});

test("the last step turns the reminder off and remembers the evening", () => {
  let d = person([], 28);
  const reminder = { on: true, time: "19:00", weekdays: [3] };
  d = applyChanges(d, [patchMain(d, "settings", { reminder }, 2)]);
  expect(needItLess(d, TODAY)).toMatchObject({ kind: "fewerReminders", keep: [] });
  expect(settingsOf(say(d, true)).reminder).toEqual({ ...reminder, on: false });
});

test("a no is remembered, and other offers wait their turn", () => {
  const all = person(["reflect", "pause"], 150);
  const d = say(all, false);
  expect(settingsOf(d).reminder.weekdays).toHaveLength(7);
  expect(needItLess(d, addDays(TODAY, 5))).toBeNull();
  // Two weeks on (the evenings carry on in between), the next kind may be offered.
  const twoWeeks = addDays(TODAY, 14);
  const more = Array.from({ length: 100 }, (_, i) =>
    put("reflections", { id: addDays(TODAY, i), createdAt: 1, updatedAt: 1 } as Reflection),
  );
  const later = applyChanges(d, more);
  expect(needItLess(later, twoWeeks)).toEqual({
    kind: "nextHabit",
    settled: "reflect",
    next: "pause",
  });
  const moved = say(later, true, laterNow(twoWeeks));
  expect(profileOf(moved)).toMatchObject({
    roadmap: ["reflect", "pause"],
    settled: ["reflect"],
    roadmapAskedOn: twoWeeks,
  });
  expect(needItLess(moved, addDays(TODAY, 28))?.kind).toBe("shorterLookBack");
  expect(needItLess(moved, addDays(TODAY, 84))?.kind).toBe("fewerReminders");
});

test("pausing settles on regular practice that has eased, whatever was decided", () => {
  const start = person(["pause", "sort"], 0);
  const paused = (urgeAfter: number, spread: number) =>
    applyChanges(
      start,
      Array.from({ length: 8 }, (_, i) => ({
        collection: "pauses" as const,
        id: `p${i}`,
        value: {
          id: `p${i}`,
          createdAt: i,
          updatedAt: i,
          journalDate: addDays(TODAY, -i * spread),
          outcome: "took",
          urgeAfter,
        } as never,
      })),
    );
  expect(needItLess(paused(3, 3), TODAY)).toMatchObject({ settled: "pause", next: "sort" });
  expect(needItLess(paused(8, 3), TODAY)).toBeNull();
  expect(needItLess(paused(3, 1), TODAY)).toBeNull();
});

test("when every habit has settled, the offer is to need Clearing less, and nothing moves", () => {
  const d = SAFETY_ITEMS.reduce(
    (d, item) => applyChanges(d, answerSafety(d, item, item === "stairs" ? "na" : "ok", NOW)),
    person(["safe"], 0),
  );
  expect(needItLess(d, TODAY)).toEqual({ kind: "nextHabit", settled: "safe", next: null });
  const done = say(d, true);
  expect(profileOf(done).settled).toEqual(["safe"]);
  expect(needItLess(done, addDays(TODAY, 200))).toBeNull();
});

test("a second tap changes nothing more", () => {
  const d = person(["reflect", "pause"], 28);
  const offer = { kind: "nextHabit", settled: "reflect", next: "pause" } as const;
  const once = applyChanges(d, applyLess(d, offer, NOW));
  expect(applyChanges(once, applyLess(once, offer, NOW))).toEqual(once);
});

test("moving on waits a month after any other change to the roadmap", () => {
  const d = person(["reflect", "pause"], 28);
  const quiet = applyChanges(d, [
    patchMain(d, "settings", { reminder: DEFAULT_SETTINGS.reminder }, 2),
    patchMain(d, "profile", { roadmapAskedOn: addDays(TODAY, -10) }, 2),
  ]);
  expect(needItLess(quiet, TODAY)).toBeNull();
  const longAgo = patchMain(quiet, "profile", { roadmapAskedOn: addDays(TODAY, -28) }, 3);
  expect(needItLess(applyChanges(quiet, [longAgo]), TODAY)?.kind).toBe("nextHabit");
});

test("nobody is told they need less in a month that weighs on them", () => {
  const d = person(["reflect"], 28);
  const answers = { space: 1, lettingGo: 1, bringingIn: 1, distress: 4, life: 1 } as const;
  const heavy = (daysAgo: number) =>
    applyChanges(d, saveCheckIn(d, { answers, note: "" }, laterNow(addDays(TODAY, -daysAgo))));
  expect(needItLess(heavy(3), TODAY)).toBeNull();
  expect(needItLess(heavy(40), TODAY)).not.toBeNull();
});
