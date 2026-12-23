import {
  feelingsAround,
  guessVsReal,
  headline,
  practiceOverTime,
  roomsOverTime,
  whatHelped,
  whatPulls,
  whenItComesIn,
} from ".";
import { standsOut } from "./pattern";
import { applyChanges, emptyData, put } from "../data";
import { rateRoom, addRoom } from "../rooms";
import { addDays, weekdayOf } from "../time";
import type { Change, Data, DateKey, PauseRecord, Reflection, SortSession } from "../types";

const TODAY = "2027-03-20"; // a Saturday
const at = (date: DateKey, time = "10:00") => new Date(`${date}T${time}:00`).getTime();
const ago = (n: number) => addDays(TODAY, -n);
const having = (...changes: Change[]): Data => applyChanges(emptyData(), changes);

let n = 0;
function pause(date: DateKey, over: Partial<PauseRecord> = {}, time = "10:00"): Change {
  const createdAt = at(date, time) + n;
  return put("pauses", {
    id: `p${n++}`,
    createdAt,
    updatedAt: createdAt,
    journalDate: date,
    item: "Lamp",
    photoId: null,
    place: "thrift",
    route: "bought",
    price: null,
    answers: {},
    homeSpot: "",
    verdict: null,
    verdictChanged: false,
    beliefs: [],
    feeling: null,
    reframesSeen: [],
    reframeHelped: null,
    urgeBefore: null,
    urgeAfter: null,
    messageToSelf: "",
    outcome: "left",
    waitUntil: null,
    waitResult: null,
    practiceTrip: false,
    ...over,
  });
}
function sort(date: DateKey, over: Partial<SortSession> = {}): Change {
  const createdAt = at(date) + n;
  return put("sorts", {
    id: `s${n++}`,
    createdAt,
    updatedAt: createdAt,
    journalDate: date,
    area: "Hall table",
    roomId: null,
    category: "papers",
    plannedMinutes: 10,
    actualSeconds: 600,
    predicted: 7,
    peak: 4,
    end: 2,
    counts: null,
    beliefs: [],
    hardest: "",
    easier: "",
    reframeHelped: null,
    letGoPlan: null,
    maybeBoxId: null,
    stoppedEarly: false,
    firstTry: false,
    ...over,
  });
}
function lookBack(date: DateKey, over: Partial<Reflection> = {}): Change {
  return put("reflections", {
    id: date,
    createdAt: at(date, "20:00"),
    updatedAt: at(date, "20:00"),
    cameIn: [],
    wentOut: [],
    pauseIds: [],
    sortIds: [],
    urgesRidden: 0,
    feelings: [],
    beliefs: [],
    reframe: "",
    learned: "",
    dayRating: null,
    ...over,
  });
}
const thing = (pauseId: string | null = null) => ({
  id: `c${n++}`,
  what: "Mug",
  route: "free" as const,
  pauseId,
});

describe("the guess and what happened", () => {
  test("two sessions are not a pattern, and unrated ones don't count", () => {
    const d = having(sort(ago(3)), sort(ago(2)), sort(ago(1), { peak: null, end: null }));
    expect(guessVsReal(d)).toEqual({ ready: false, unit: "sessions", have: 2, need: 3 });
  });

  test("the guess is held against the hardest moment", () => {
    const d = having(
      sort(ago(3), { predicted: 8, peak: 5, end: 1 }),
      sort(ago(2), { predicted: 6, peak: 6, end: 3 }),
      sort(ago(1), { predicted: 3, peak: 5, end: null }),
    );
    expect(guessVsReal(d)).toMatchObject({
      ready: true,
      easier: 1,
      same: 1,
      harder: 1,
      averageGap: 0.3,
      averageFall: null,
    });
  });
});

describe("when things come in", () => {
  test("ten things in one afternoon are one day, not a pattern", () => {
    const busy = Array.from({ length: 10 }, () => pause(ago(0)));
    const one = whenItComesIn(having(...busy), TODAY);
    expect(one.place).toEqual({ ready: false, unit: "placeDays", have: 1, need: 8 });
    const spread = [1, 2, 3, 4, 5, 6, 8].map((i) => pause(ago(i)));
    const { weekday, route } = whenItComesIn(having(...busy, ...spread), TODAY);
    expect(weekday).toMatchObject({ ready: true, known: 8, top: null });
    expect(route).toMatchObject({ counts: [{ key: "bought", count: 8 }] });
  });

  test("place and time come from Pauses, and days without them are counted as missing", () => {
    const pauses = Array.from({ length: 8 }, (_, i) =>
      pause(ago(i * 7), i < 6 ? {} : { place: "online" }, i < 6 ? "10:00" : "20:00"),
    );
    const d = having(
      ...pauses,
      pause(ago(4), { placeSkipped: true }),
      lookBack(ago(3), { cameIn: [thing(), thing()] }),
      lookBack(ago(2), { urgesRidden: 1 }),
    );
    const { place, dayPart, weekday, route } = whenItComesIn(d, TODAY);
    expect(place).toMatchObject({ ready: true, known: 8, missing: 3, top: "thrift" });
    expect(dayPart).toMatchObject({ ready: true, known: 9, missing: 2, top: "morning" });
    expect(weekday).toMatchObject({ ready: true, known: 11, missing: 0, top: 6 });
    // No place means the route was never asked, so it isn't called "bought".
    expect(route).toMatchObject({
      known: 9,
      missing: 2,
      counts: [
        { key: "bought", count: 8 },
        { key: "free", count: 1 },
      ],
    });
  });

  test("a pause at 1 am belongs to the evening before, and to the night", () => {
    const late = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      pause(ago(i), { createdAt: at(ago(i - 1), "01:00") }),
    );
    const { dayPart, weekday } = whenItComesIn(having(...late), TODAY);
    expect(dayPart).toMatchObject({ top: "night" });
    expect(weekday).toMatchObject({ counts: { 6: { key: 6, count: 2 } } });
  });

  test("somewhere else is not a place that stands out", () => {
    const d = having(...Array.from({ length: 9 }, (_, i) => pause(ago(i), { place: "other" })));
    expect(whenItComesIn(d, TODAY).place).toMatchObject({ ready: true, top: null });
  });

  test("practice trips and old notes are left out", () => {
    const trip = pause(ago(1), { practiceTrip: true });
    const d = having(
      trip,
      // The look-back counts the trip as something left behind.
      lookBack(ago(1), { pauseIds: [trip.id], urgesRidden: 1 }),
      pause(ago(200)),
    );
    expect(whenItComesIn(d, TODAY).weekday).toMatchObject({ ready: false, have: 0 });
  });

  test("a near tie has no leader", () => {
    const of = (...counts: number[]) => standsOut(counts.map((count, key) => ({ key, count })));
    expect(of(4, 3)).toBeNull();
    expect(of(2)).toBeNull();
    expect(of(1, 5, 2)).toBe(1);
    expect(of()).toBeNull();
  });
});

test("beliefs are counted once a day, however often they are stored", () => {
  const days = [1, 2, 3, 4, 5].flatMap((i) => [
    pause(ago(i), { beliefs: ["responsibility"] }),
    lookBack(ago(i), { beliefs: i === 1 ? ["responsibility", "memory"] : ["responsibility"] }),
  ]);
  const d = having(...days, sort(ago(60), { beliefs: ["control"] }));
  expect(whatPulls(d, TODAY, 30)).toMatchObject({
    ready: true,
    days: 5,
    top: "responsibility",
    counts: [
      { key: "responsibility", count: 5 },
      { key: "memory", count: 1 },
      { count: 0 },
      { count: 0 },
    ],
  });
  expect(whatPulls(d, TODAY, 90)).toMatchObject({ days: 6 });
});

test("reframes that helped are listed most often first", () => {
  const d = having(
    pause(ago(9), { reframeHelped: "a" }),
    sort(ago(5), { reframeHelped: "b" }),
    pause(ago(2), { reframeHelped: "b" }),
  );
  expect(whatHelped(d)).toEqual([
    { id: "b", times: 2, lastOn: ago(2) },
    { id: "a", times: 1, lastOn: ago(9) },
  ]);
});

test("a feeling stands out only against the other days", () => {
  const tempted = [1, 2, 3, 4, 5].map((i) =>
    lookBack(ago(i), { cameIn: [thing()], feelings: i < 5 ? ["tired", "lonely"] : ["tired"] }),
  );
  const quiet = [11, 12, 13, 14, 15].map((i) => lookBack(ago(i), { feelings: ["tired"] }));
  expect(feelingsAround(having(...tempted, ...quiet), TODAY)).toMatchObject({
    days: 5,
    otherDays: 5,
    top: "lonely",
    counts: [
      { key: "tired", count: 5, other: 5 },
      { key: "lonely", count: 4, other: 0 },
    ],
  });
  expect(feelingsAround(having(...tempted), TODAY)).toMatchObject({ ready: true, top: null });
});

test("a day they left something behind is a day something tempted them", () => {
  const d = having(
    ...[1, 2, 3, 4, 5].map((i) => lookBack(ago(i), { urgesRidden: 1, feelings: ["proud"] })),
    lookBack(ago(9), { feelings: ["calm"] }),
  );
  expect(feelingsAround(d, TODAY)).toMatchObject({ ready: true, days: 5, otherDays: 1 });
});

test("weeks without practice are not in the answer at all", () => {
  const d = having(lookBack(ago(0)), pause(ago(1)), sort(ago(30)), lookBack(ago(90)));
  const p = practiceOverTime(d);
  expect(p).toMatchObject({ ready: true, total: 3 });
  expect(p.ready && p.weeks.map((w) => [w.lookBacks, w.practice])).toEqual([
    [1, 0],
    [0, 1],
    [1, 1],
  ]);
  expect(p.ready && p.weeks.every((w) => weekdayOf(w.start) === 0)).toBe(true);
});

test("a room's line needs three ratings; its latest is there from the first", () => {
  let d = having(
    ...addRoom(
      emptyData(),
      { id: "r", name: "Kitchen", kind: "kitchen", purpose: "" },
      at(ago(30)),
    ),
  );
  d = applyChanges(d, rateRoom(d, "r", 2, "", at(ago(20))));
  d = applyChanges(d, rateRoom(d, "r", 2, "", at(ago(13))));
  expect(roomsOverTime(d)[0]).toMatchObject({ latest: 2, line: { ready: false, have: 2 } });
  d = applyChanges(d, rateRoom(d, "r", 3, "", at(ago(6))));
  expect(roomsOverTime(d)[0]!.line).toMatchObject({ ready: true, from: 2, to: 3 });
  expect(headline(d, TODAY)).toEqual([{ code: "roomBetter", roomId: "r", from: 2, to: 3 }]);
});

describe("the headline", () => {
  test("says nothing until something is ready", () => {
    expect(headline(emptyData(), TODAY)).toEqual([]);
    expect(headline(having(sort(ago(1)), pause(ago(1))), TODAY)).toEqual([]);
  });

  test("one thing they can do, one thing to notice, and today's weekday comes first", () => {
    const d = having(
      ...[1, 2, 3].map((i) => sort(ago(i))),
      ...Array.from({ length: 8 }, (_, i) => pause(ago(i * 7))),
    );
    expect(headline(d, TODAY)).toEqual([
      { code: "easier", easier: 3, of: 3 },
      { code: "weekday", weekday: 6, isToday: true },
    ]);
    expect(headline(d, addDays(TODAY, 1))[1]).toEqual({ code: "place", place: "thrift" });
  });

  test("when guesses were too hopeful, it says nothing false", () => {
    const d = having(...[1, 2, 3].map((i) => sort(ago(i), { predicted: 2, peak: 6, end: 2 })));
    expect(headline(d, TODAY)[0]).toEqual({ code: "falls", by: 4 });
  });
});
