import {
  checkInAlso,
  checkInChanges,
  checkInDue,
  checkInTrend,
  checkInSays,
  checkInWorry,
  saveCheckIn,
  settledButHarder,
} from ".";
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

test("from the second check on, it shows what they said then and now", () => {
  expect(checkInChanges(months([3, 3, 3, 1, 1]))).toBeNull();
  const change = checkInChanges(months([0, 0, 0, 0, 0], [3, 3, 3, 1, 1], [2, 3, 4, 1, 1]))!;
  expect(change).toMatchObject({ since: "2027-02-01", latest: "2027-03-01" });
  expect(change.questions.map((q) => [q.from, q.to, q.change])).toEqual([
    [3, 2, "easier"],
    [3, 3, "same"],
    [3, 4, "harder"],
    [1, 1, "same"],
    [1, 1, "same"],
  ]);
});

test("two checks in one week aren't set side by side", () => {
  const save = (d: Data, day: number, space: CheckInAnswer) => {
    const answers = { space, lettingGo: 1, bringingIn: 1, distress: 1, life: 1 } as const;
    return applyChanges(d, saveCheckIn(d, { answers, note: "" }, START + day * DAY_MS));
  };
  let d = save(save(emptyData(), 0, 4), 3, 2);
  expect(checkInChanges(d)).toBeNull();
  // A month on, the later of the two is the one to look back at.
  d = save(d, 31, 1);
  expect(checkInChanges(d)!.questions[0]).toMatchObject({ from: 2, to: 1 });
});

test("beside that, what moved since the last time and since the first", () => {
  expect(checkInAlso(months([3, 3, 3, 1, 1], [2, 3, 3, 1, 1]))).toEqual([]);
  // Four months: next to the third, and to the first.
  const long = months([3, 3, 3, 1, 1], [2, 3, 3, 1, 1], [1, 3, 3, 1, 1], [1, 3, 3, 2, 1]);
  expect(checkInAlso(long)).toMatchObject([
    {
      since: "2027-01-04",
      questions: [
        { id: "space", from: 3, to: 1, change: "easier" },
        { id: "distress", from: 1, to: 2, change: "harder" },
      ],
    },
  ]);
  // One of her own accord, 13 days after the last. That month was heavy, and this one isn't.
  const save = (d: Data, day: number, distress: CheckInAnswer) => {
    const answers = { space: 1, lettingGo: 1, bringingIn: 1, distress, life: 1 } as const;
    return applyChanges(d, saveCheckIn(d, { answers, note: "" }, START + day * DAY_MS));
  };
  const soon = save(save(save(emptyData(), 0, 1), 28, 2), 41, 1);
  expect(checkInChanges(soon)).toMatchObject({ since: "2027-01-04" });
  expect(checkInAlso(soon)).toMatchObject([
    { since: "2027-02-01", questions: [{ id: "distress", from: 2, to: 1, change: "easier" }] },
  ]);
});

test("a habit they called settled is named when the check says it got harder", () => {
  const settled = (d: Data) =>
    applyChanges(d, [patchMain(d, "profile", { settled: ["reflect", "pause"] }, START)]);
  const more = months([2, 2, 1, 1, 1], [2, 3, 2, 1, 1]);
  expect(settledButHarder(more)).toBeNull();
  // Letting go got harder too, and that one was never called settled.
  expect(settledButHarder(settled(more))).toBe("pause");
  expect(settledButHarder(settled(months([2, 2, 2, 1, 1], [2, 2, 1, 3, 1])))).toBeNull();
  expect(settledButHarder(settled(months([2, 2, 2, 1, 1])))).toBeNull();
});

test("a check that is changed another day stays the check of its own day", () => {
  const d = months([3, 3, 3, 1, 1]);
  const answers = { ...d.checkIns["2027-01-04"]!.answers, space: 2 } as const;
  const later = START + DAY_MS;
  const after = applyChanges(d, saveCheckIn(d, { answers, note: "" }, later, "2027-01-04"));
  expect(Object.values(after.checkIns)).toEqual([
    expect.objectContaining({ id: "2027-01-04", answers, createdAt: START, updatedAt: later }),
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
  // One step up to "heavy on some days" is enough. One to "a little heavy now and then" isn't.
  expect(checkInWorry(months([0, 0, 0, 1, 0], [0, 0, 0, 2, 0]))).toEqual(["distress"]);
  expect(checkInWorry(months([0, 0, 0, 0, 0], [0, 0, 0, 1, 1]))).toEqual([]);
});

test("in a heavier month, what is better since the start comes first, and nothing is said twice", () => {
  const ids = (part: { questions: { id: string }[] } | null) => part?.questions.map((q) => q.id);
  expect(checkInSays(months([3, 3, 2, 1, 2]))).toBeNull();
  // June: better since December, and letting go and her mind are heavier than in January.
  const june = checkInSays(months([3, 3, 2, 1, 2], [1, 2, 1, 1, 2], [1, 3, 1, 2, 2]))!;
  expect(ids(june.better)).toEqual(["space", "bringingIn"]);
  expect(june.also).toEqual([]);
  // A month when nothing got harder stays in its own order.
  const good = checkInSays(months([3, 3, 2, 1, 2], [2, 2, 1, 1, 2], [1, 2, 1, 1, 2]))!;
  expect(good.better).toBeNull();
  expect(good.also.map(ids)).toEqual([["space", "lettingGo", "bringingIn"]]);
  // Harder since the start, and not since the last time: that is said too.
  const mixed = checkInSays(months([3, 1, 2, 1, 2], [1, 3, 1, 1, 2], [1, 3, 1, 2, 2]))!;
  expect(ids(mixed.better)).toEqual(["space", "bringingIn"]);
  expect(mixed.also.map(ids)).toEqual([["lettingGo"]]);
});

test("offered four weeks after the start and every four weeks; a second go replaces the day", () => {
  const today = journalDateFor(START);
  expect(checkInDue(emptyData(), today)).toBe(false);
  let d = applyChanges(emptyData(), [
    patchMain(emptyData(), "profile", { onrampDoneAt: START }, START),
  ]);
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
