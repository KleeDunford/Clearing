import { applyChanges, emptyData, list, put } from "../data";
import { addRoom } from "../rooms";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "../time";
import type { Data, SortCategory, SortSession } from "../types";
import {
  canContinueSort,
  discomfortGap,
  isCounting,
  LONGEST_STRETCH,
  NEW_TIMER,
  newSortDraft,
  saveSort,
  sortBack,
  sortedFor,
  sortNext,
  sortResume,
  sortSkip,
  sortStep,
  sortSteps,
  sortToEnd,
  startTimer,
  stopTimer,
  suggestSession,
} from ".";
import type { SortDraft } from ".";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const TODAY = "2027-01-05";

const rewarded = jest.fn();
jest.mock("../glade", () => ({
  rewardPractice: (data: Data) => {
    rewarded(Object.keys(data.sorts).length);
    return [];
  },
}));
const start = (patch: Partial<SortDraft> = {}): SortDraft => ({
  ...newSortDraft(emptyData(), NOW, "a"),
  ...patch,
});

/* ------------------------------------------------------------------- the flow */

test("the short way: where, guess, sort, how it was, done", () => {
  let d = start();
  expect(sortStep(d)).toBe("area");
  d = sortNext(d, NOW);
  expect(canContinueSort(d, TODAY)).toBe(true);
  d = sortNext({ ...d, predicted: 6 }, NOW);
  expect(sortStep(d)).toBe("sorting");
  d = sortNext(d, NOW + 3 * MINUTE_MS);
  expect(sortStep(d)).toBe("after");
  d = sortToEnd({ ...d, peak: 4, end: 2, piles: ["letGo"] }, NOW + 4 * MINUTE_MS);
  expect(sortStep(d)).toBe("done");
  const [session] = saveSort(emptyData(), d, NOW + 9 * MINUTE_MS);
  expect(session?.value).toMatchObject({ actualSeconds: 180, letGoPlan: null, peak: 4, end: 2 });
});

test("the first sort comes with their first room picked, the later ones with none", () => {
  const kitchen = { id: "k", name: "Kitchen", kind: "kitchen", purpose: "" } as const;
  const data = applyChanges(emptyData(), addRoom(emptyData(), kitchen, 1));
  const roomIn = (d: Data) => newSortDraft(d, NOW, "a").roomId;
  expect(roomIn(emptyData())).toBeNull();
  expect(roomIn(data)).toBe("k");
  const after = (firstTry: boolean) =>
    applyChanges(data, [put("sorts", { id: "s", firstTry } as SortSession)]);
  expect([roomIn(after(true)), roomIn(after(false))]).toEqual(["k", null]);
});

test("the plan and the Maybe box appear only when there is something for them", () => {
  expect(sortSteps(start({ piles: ["keep"] }))).toEqual([
    "area",
    "guess",
    "sorting",
    "after",
    "notes",
    "done",
  ]);
  expect(sortSteps(start({ piles: ["letGo", "maybe"] })).slice(4)).toEqual([
    "notes",
    "plan",
    "maybe",
    "done",
  ]);
});

test("the plan and the Maybe box come filled in, and skipping leaves them out", () => {
  let d = start({
    trail: ["area", "guess", "sorting", "after", "notes"],
    predicted: 5,
    area: "Hall shelf",
    category: "junkMail",
    piles: ["letGo", "maybe"],
  });
  d = sortNext(d, NOW);
  expect(d.plan).toEqual({ way: "recycle", when: "2027-01-05" });
  const skipped = sortNext(sortSkip(d, NOW), NOW);
  d = sortNext(sortNext(d, NOW), NOW);
  expect(d.maybe).toEqual({ label: "Hall shelf", where: "", revisitOn: "2027-02-04" });

  const data = applyChanges(emptyData(), saveSort(emptyData(), d, NOW));
  const [session] = list(data, "sorts");
  const [box] = list(data, "maybeBoxes");
  expect(session?.maybeBoxId).toBe(box?.id);
  expect(box).toMatchObject({ sortId: session?.id, label: "Hall shelf", outcome: null });
  expect(session?.letGoPlan).toEqual({ way: "recycle", when: "2027-01-05", done: false });
  expect(saveSort(emptyData(), skipped, NOW)[0]?.value).toMatchObject({ letGoPlan: null });
});

test("a plan and a box need a real date, or none at all", () => {
  const plan = (when: string) => start({ plan: { way: "donate", when } });
  expect(canContinueSort(plan(TODAY), TODAY, "plan")).toBe(true);
  expect(canContinueSort(plan(""), TODAY, "plan")).toBe(false);
  const box = (revisitOn: string) => start({ maybe: { label: "", where: "", revisitOn } });
  expect(canContinueSort(box("2027-01-06"), TODAY, "maybe")).toBe(true);
  expect(canContinueSort(box(TODAY), TODAY, "maybe")).toBe(false);
  expect(canContinueSort(start(), TODAY, "maybe")).toBe(true);
});

test("everything can be skipped, the guess too, and an unnamed box is still a box", () => {
  expect(saveSort(emptyData(), start(), NOW)).toEqual([]);
  const sorting = start({ trail: ["area", "guess", "sorting"] });
  const bare = saveSort(emptyData(), sorting, NOW);
  expect(bare).toHaveLength(1);
  expect(bare[0]?.value).toMatchObject({ predicted: null });
  expect(discomfortGap({ predicted: null, peak: 4, end: 1 })).toBeNull();
  expect(bare[0]?.value).toMatchObject({ area: "", peak: null, end: null, actualSeconds: 0 });
  const maybe = { label: " ", where: "", revisitOn: "2027-02-04" };
  const boxed = saveSort(emptyData(), start({ predicted: 0, piles: ["maybe"], maybe }), NOW);
  expect(boxed[1]?.value).toMatchObject({ label: "", revisitOn: "2027-02-04" });
});

test("saving again corrects the same records, even after the pile has gone", () => {
  const d = start({
    predicted: 5,
    piles: ["letGo", "maybe"],
    plan: { way: "donate", when: "2027-01-06" },
    maybe: { label: "Mugs", where: "", revisitOn: "2027-02-04" },
  });
  let data = applyChanges(emptyData(), saveSort(emptyData(), d, NOW));
  const saved = data.sorts[d.id]!;
  const gone = { ...saved, letGoPlan: { ...saved.letGoPlan!, done: true } };
  data = applyChanges(data, [put("sorts", gone)]);
  data = applyChanges(data, saveSort(data, { ...d, hardest: "The blue one" }, NOW + 1));
  expect(list(data, "sorts")).toMatchObject([
    { hardest: "The blue one", letGoPlan: { done: true } },
  ]);
  expect(list(data, "maybeBoxes")).toHaveLength(1);
  data = applyChanges(data, saveSort(data, { ...d, piles: [] }, NOW + 2));
  expect(list(data, "maybeBoxes")).toEqual([]);
});

test("stopping early, keeping everything and letting go are rewarded alike", () => {
  rewarded.mockClear();
  const ran = { startedAt: null, counted: 30 * MINUTE_MS };
  saveSort(emptyData(), start({ predicted: 5 }), NOW);
  saveSort(emptyData(), start({ predicted: 5, piles: ["keep"], timer: ran }), NOW);
  saveSort(emptyData(), start({ predicted: 5, piles: ["letGo"], timer: ran }), NOW);
  expect(rewarded.mock.calls).toEqual([[1], [1], [1]]);
  expect(saveSort(emptyData(), start(), NOW)).toEqual([]);
});

test("the hardest moment is never below the end", () => {
  const [change] = saveSort(emptyData(), start({ predicted: 5, peak: 3, end: 6 }), NOW);
  expect(change?.value).toMatchObject({ peak: 6, end: 6 });
});

test("the gap between the guess and what happened", () => {
  expect(discomfortGap({ predicted: 7, peak: 4, end: 1 })).toMatchObject({
    easierBy: 3,
    fellBy: 3,
  });
  expect(discomfortGap({ predicted: 3, peak: 6, end: null })).toMatchObject({
    easierBy: -3,
    fellBy: null,
  });
  expect(discomfortGap({ predicted: 3, peak: null, end: null })).toBeNull();
});

/* ------------------------------------------------------------------- the timer */

test("time counts through a closed app, stops when they stop, and never runs all night", () => {
  let t = startTimer(NEW_TIMER, NOW);
  const reopened = JSON.parse(JSON.stringify(t)) as typeof t;
  expect(sortedFor(reopened, NOW + 5 * MINUTE_MS)).toBe(5 * MINUTE_MS);
  t = stopTimer(t, NOW + 5 * MINUTE_MS);
  expect(sortedFor(t, NOW + HOUR_MS)).toBe(5 * MINUTE_MS);
  t = startTimer(t, NOW + HOUR_MS);
  expect(sortedFor(t, NOW + HOUR_MS + MINUTE_MS)).toBe(6 * MINUTE_MS);
  expect(sortedFor(startTimer(NEW_TIMER, NOW), NOW + DAY_MS)).toBe(LONGEST_STRETCH);
  expect(sortedFor(startTimer(NEW_TIMER, NOW), NOW - MINUTE_MS)).toBe(0);
  expect(isCounting(reopened, NOW + HOUR_MS)).toBe(true);
  expect(isCounting(reopened, NOW + DAY_MS)).toBe(false);
  expect(isCounting(NEW_TIMER, NOW)).toBe(false);
});

test("going back from the sorting stops the clock, and coming again carries on", () => {
  let d = sortNext(start({ trail: ["area", "guess"], predicted: 4 }), NOW);
  d = sortBack(d, NOW + MINUTE_MS);
  expect(sortStep(d)).toBe("guess");
  d = sortNext(d, NOW + HOUR_MS);
  expect(sortedFor(d.timer, NOW + HOUR_MS + MINUTE_MS)).toBe(2 * MINUTE_MS);
});

test("a session put down for days goes on from there, with no day that has already gone", () => {
  const later = NOW + 40 * DAY_MS;
  const sorting = start({
    trail: ["area", "guess", "sorting"],
    timer: { startedAt: null, counted: 9 },
  });
  expect(sortResume(sorting, later).timer).toEqual({ startedAt: later, counted: 9 });
  const plan = { way: "sell", when: TODAY } as const;
  expect(sortResume(start({ trail: ["area", "plan"], plan }), later)).toMatchObject({
    plan: { way: "sell", when: "2027-02-14" },
    timer: NEW_TIMER,
  });
  const maybe = { label: "Mugs", where: "Hall", revisitOn: "2027-02-04" };
  expect(sortResume(start({ trail: ["area", "maybe"], maybe }), later).maybe).toEqual({
    ...maybe,
    revisitOn: "2027-03-16",
  });
  expect(sortResume(start({ trail: ["area", "maybe"], maybe }), NOW + DAY_MS).maybe).toEqual(maybe);
});

/* -------------------------------------------------------------- what comes next */

/** Every one of these had a peak of 7: high, and not what decides. */
function history(...sessions: [SortCategory, number, number | null, boolean?][]): Data {
  return applyChanges(
    emptyData(),
    sessions.map(([category, plannedMinutes, end, stoppedEarly = false], i) => {
      const at = NOW - (sessions.length - i) * DAY_MS;
      return put("sorts", {
        id: `s${i}`,
        createdAt: at,
        updatedAt: at,
        category,
        plannedMinutes,
        stoppedEarly,
        peak: end === null ? null : 7,
        end,
      } as SortSession);
    }),
  );
}
const next = (data: Data, now = NOW) => {
  const { category, minutes, reason } = suggestSession(data, now);
  return [category, minutes, reason];
};

test("the first session is two minutes of rubbish, and the next is ten", () => {
  expect(next(emptyData())).toEqual(["rubbish", 2, "first"]);
  expect(next(history(["kitchen", 2, 4]))).toEqual(["kitchen", 10, "afterShort"]);
  // Nothing said about how it was: perhaps it was too much, whether or not the time was up.
  expect(next(history(["kitchen", 2, null]))).toEqual(["kitchen", 2, "again"]);
  expect(next(history(["kitchen", 2, null, true]))).toEqual(["kitchen", 2, "again"]);
  expect(next(history(["mixed", 2, null]))).toEqual(["rubbish", 2, "first"]);
  // The welcome's try is with one thing of any kind. After it, the easiest kind.
  expect(next(history(["mixed", 2, 2]))).toEqual(["rubbish", 10, "afterShort"]);
  // It didn't settle, so nothing gets longer yet.
  expect(next(history(["kitchen", 2, 6]))).toEqual(["kitchen", 2, "again"]);
});

test("one step at a time, after two bearable endings at the same step", () => {
  expect(next(history(["rubbish", 10, 3]))).toEqual(["rubbish", 10, "again"]);
  expect(next(history(["rubbish", 10, 3], ["rubbish", 10, 4]))).toEqual([
    "packaging",
    10,
    "harder",
  ]);
  expect(next(history(["packaging", 10, 3], ["packaging", 10, 4]))).toEqual([
    "packaging",
    15,
    "longer",
  ]);
  expect(next(history(["packaging", 10, 3], ["packaging", 10, 5]))).toEqual([
    "packaging",
    10,
    "again",
  ]);
  expect(next(history(["packaging", 10, 3], ["packaging", 10, null]))).toEqual([
    "packaging",
    10,
    "again",
  ]);
  expect(next(history(["keepsakes", 25, 1], ["keepsakes", 25, 1]))).toEqual([
    "keepsakes",
    25,
    "again",
  ]);
  expect(next(history(["mixed", 10, 1], ["mixed", 10, 1]))).toEqual(["mixed", 15, "longer"]);
  expect(next(history(["mixed", 25, 1], ["mixed", 25, 1]))).toEqual(["mixed", 25, "again"]);
});

test("someone who finishes before the time is not offered more of it", () => {
  const data = history(["packaging", 10, 3, true], ["packaging", 10, 2, true]);
  expect(next(data)).toEqual(["junkMail", 10, "harder"]);
});

test("a very hard one is followed by a kinder one, shorter first, and never by a longer one", () => {
  expect(next(history(["papers", 25, 9]))).toEqual(["papers", 15, "gentler"]);
  expect(next(history(["papers", 10, 8]))).toEqual(["craft", 10, "gentler"]);
  expect(next(history(["rubbish", 10, 8]))).toEqual(["rubbish", 2, "gentler"]);
  expect(next(history(["rubbish", 2, 10]))).toEqual(["rubbish", 2, "gentler"]);
  expect(next(history(["gifts", 2, 10]))).toEqual(["papers", 2, "gentler"]);
  expect(next(history(["mixed", 10, 9]))).toEqual(["rubbish", 10, "gentler"]);
  // They gave the hardest moment and no ending: go by that.
  const [peakOnly] = saveSort(
    emptyData(),
    start({ category: "papers", minutes: 25, predicted: 5, peak: 9 }),
    NOW,
  );
  expect(next(applyChanges(emptyData(), [peakOnly!]))).toEqual(["papers", 15, "gentler"]);
});

test("after a long time away the next one is short", () => {
  const data = history(["books", 25, 2], ["books", 25, 2]);
  expect(next(data, NOW + 60 * DAY_MS)).toEqual(["books", 10, "easeIn"]);
});
