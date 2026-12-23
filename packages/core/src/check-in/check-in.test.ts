import { checkInDue, checkInTrend, checkInWorry, saveCheckIn } from ".";
import type { CheckInAnswer } from ".";
import { applyChanges, emptyData, patchMain } from "../data";
import { addDays, DAY_MS, journalDateFor } from "../time";
import type { Data } from "../types";

const START = new Date("2027-01-04T10:00:00").getTime();
type Five = [CheckInAnswer, CheckInAnswer, CheckInAnswer, CheckInAnswer, CheckInAnswer];

/** Check-ins four weeks apart: space, letting go, bringing in, distress, life. */
function months(...all: Five[]): Data {
  return all.reduce((d, [space, lettingGo, bringingIn, distress, life], i) => {
    const answers = { space, lettingGo, bringingIn, distress, life };
    return applyChanges(d, saveCheckIn(d, { answers, note: "" }, START + i * 28 * DAY_MS));
  }, emptyData());
}

test("small ups and downs are no change; two steps are", () => {
  expect(checkInTrend(months([3, 3, 3, 1, 1], [1, 3, 3, 1, 1]))).toMatchObject({
    ready: false,
    have: 2,
    need: 3,
  });
  const t = checkInTrend(months([3, 3, 1, 1, 1], [2, 2, 2, 1, 1], [1, 2, 3, 2, 1]));
  expect(t.ready && t.questions.map((q) => q.change)).toEqual([
    "easier",
    "same",
    "harder",
    "same",
    "same",
  ]);
});

test("three checks in one week are not months", () => {
  const answers = { space: 4, lettingGo: 4, bringingIn: 4, distress: 4, life: 4 } as const;
  const d = [0, 1, 2].reduce(
    (d, i) => applyChanges(d, saveCheckIn(d, { answers, note: "" }, START + i * DAY_MS)),
    emptyData(),
  );
  expect(checkInTrend(d)).toEqual({ ready: false, unit: "checks", have: 1, need: 3 });
});

test("Help is pointed to when it is hard now, or clearly harder than before", () => {
  expect(checkInWorry(emptyData())).toEqual([]);
  expect(checkInWorry(months([4, 4, 4, 2, 2]))).toEqual([]);
  expect(checkInWorry(months([0, 0, 0, 3, 0]))).toEqual(["distress"]);
  expect(checkInWorry(months([0, 0, 0, 2, 0], [0, 0, 0, 2, 2]))).toEqual(["life"]);
  expect(checkInWorry(months([0, 0, 0, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 2, 0]))).toEqual([
    "distress",
  ]);
  expect(checkInWorry(months([0, 0, 0, 3, 4], [0, 0, 0, 1, 1]))).toEqual([]);
});

test("offered four weeks after the start, then every four weeks; a second go replaces the day", () => {
  const today = journalDateFor(START);
  expect(checkInDue(emptyData(), today)).toBe(false);
  let d = applyChanges(emptyData(), [
    patchMain(emptyData(), "profile", { onrampDoneAt: START }, START),
  ]);
  expect(checkInDue(d, addDays(today, 6))).toBe(false);
  expect(checkInDue(d, addDays(today, 27))).toBe(false);
  expect(checkInDue(d, addDays(today, 28))).toBe(true);

  const answers = { space: 1, lettingGo: 1, bringingIn: 1, distress: 1, life: 1 } as const;
  d = applyChanges(d, saveCheckIn(d, { answers, note: "" }, START));
  d = applyChanges(d, saveCheckIn(d, { answers, note: " better " }, START + 1000));
  expect(Object.values(d.checkIns)).toHaveLength(1);
  expect(d.checkIns[today]).toMatchObject({ note: "better", createdAt: START });
  expect(checkInDue(d, addDays(today, 27))).toBe(false);
  expect(checkInDue(d, addDays(today, 28))).toBe(true);
  const supporter = [patchMain(d, "profile", { audience: "supporter" }, START)];
  expect(checkInDue(applyChanges(d, supporter), addDays(today, 90))).toBe(false);
});
