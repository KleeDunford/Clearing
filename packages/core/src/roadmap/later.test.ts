import { applyChanges, emptyData, patchMain, profileOf, safetyOf } from "../data";
import { answerSafety } from "../safety";
import { addDays, DAY_MS } from "../time";
import type { Change, Data } from "../types";
import {
  answerComesIn,
  answerLaterSafety,
  answerSticking,
  closeLater,
  finishOnramp,
  habitInFocus,
  HABITS,
  homeQuestions,
  laterPages,
  laterQuestions,
  newOnramp,
  settleHabit,
} from ".";

const NOW = new Date("2027-01-05T19:00:00").getTime();
const TODAY = "2027-01-05";
const with_ = (d: Data, changes: Change[]) => applyChanges(d, changes);
const started = (safety: "ok" | null = "ok") =>
  with_(emptyData(), finishOnramp(emptyData(), { ...newOnramp(), audience: "me", safety }, NOW));
const asked = (d: Data, days: number) => laterQuestions(d, addDays(TODAY, days));

test("six questions on the second day, the home on the third, and never two on one day", () => {
  let d = started();
  expect([0, 1].map((n) => asked(d, n))).toEqual([null, "habits"]);
  // Left lying, it makes room for the one about safety.
  expect(asked(d, 2)).toBe("home");
  d = with_(d, closeLater(d, "home", true, NOW + 2 * DAY_MS));
  expect([2, 3].map((n) => asked(d, n))).toEqual([null, "habits"]);
  d = with_(d, closeLater(d, "habits", false, NOW + 3 * DAY_MS));
  expect([3, 4, 40].map((n) => asked(d, n))).toEqual([null, null, null]);
});

test("nothing is asked again that has an answer, wherever it was given", () => {
  let d = started();
  expect(homeQuestions(d)).toEqual(["comesIn", "exits", "stove", "heaters", "alarms"]);
  expect(homeQuestions(started(null))).toContain("paths");
  d = with_(d, answerComesIn(d, ["gift"], NOW));
  for (const item of ["exits", "stove", "heaters", "alarms"] as const)
    d = with_(d, answerSafety(d, item, "ok", NOW));
  expect(homeQuestions(d)).toEqual([]);
  expect(asked(d, 2)).toBe("habits");
});

test("the six come on two pages of three, and those about the home on two pages", () => {
  const sizes = (d: Data, which: "habits" | "home") => laterPages(d, which).map((p) => p.length);
  expect(sizes(started(), "habits")).toEqual([3, 3]);
  expect(laterPages(started(), "home")).toEqual([
    ["comesIn"],
    ["exits", "stove", "heaters", "alarms"],
  ]);
  expect(sizes(started(null), "home")).toEqual([1, 3, 2]);
  const said = with_(started(), answerComesIn(started(), ["gift"], NOW));
  expect(sizes(said, "home")).toEqual([4]);
});

test("their answers decide the order, and putting it away changes nothing", () => {
  let d = started();
  d = with_(d, answerSticking(d, "deciding", "often", NOW));
  d = with_(d, answerSticking(d, "gettingAround", "often", NOW));
  expect(profileOf(with_(d, closeLater(d, "habits", false, NOW))).roadmap).toEqual([...HABITS]);
  d = with_(d, closeLater(d, "habits", true, NOW));
  expect(profileOf(d).roadmap.slice(0, 2)).toEqual(["sort", "safe"]);
});

test("a no about safety puts it first at once, also when it was settled", () => {
  let d = started();
  d = with_(d, settleHabit(d, "safe", true, NOW));
  d = with_(d, answerLaterSafety(d, "stove", "ok", NOW));
  expect(habitInFocus(d)).toBe("reflect");
  d = with_(d, answerLaterSafety(d, "alarms", "problem", NOW));
  expect(profileOf(d).roadmap).toEqual(["safe", "reflect", "pause", "sort", "place"]);
  expect(habitInFocus(d)).toBe("safe");
  expect(safetyOf(d).answers).toMatchObject({ paths: "ok", stove: "ok", alarms: "problem" });
});

test("settled is theirs to say, and to take back", () => {
  let d = started();
  d = with_(d, settleHabit(d, "reflect", true, NOW));
  expect(habitInFocus(d)).toBe("pause");
  d = with_(d, settleHabit(d, "reflect", true, NOW));
  expect(profileOf(d).settled).toEqual(["reflect"]);
  d = with_(d, settleHabit(d, "reflect", false, NOW));
  expect(habitInFocus(d)).toBe("reflect");
  for (const habit of HABITS) d = with_(d, settleHabit(d, habit, true, NOW));
  expect(habitInFocus(d)).toBeNull();
});

test("a supporter is never asked", () => {
  const d = with_(emptyData(), [
    patchMain(emptyData(), "profile", { audience: "supporter", onrampDoneAt: NOW }, NOW),
  ]);
  expect(asked(d, 5)).toBeNull();
});
