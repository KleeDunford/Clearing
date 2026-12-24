import {
  feelingsAround,
  findings,
  guessVsReal,
  headline,
  howItEased,
  roomsOverTime,
  whatHelped,
  whatPulls,
  whenItComesIn,
} from ".";
import { standsOut } from "./pattern";
import { applyChanges, emptyData, put } from "../data";
import { rateRoom, addRoom } from "../rooms";
import { addDays } from "../time";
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
      harder: 1,
      averageGap: 0.3,
    });
  });

  test("how it eased needs no guess, and everything is about the last six", () => {
    const d = having(
      ...Array.from({ length: 9 }, (_, i) =>
        sort(ago(20 - i), { predicted: null, peak: i < 3 ? 9 : 5, end: i % 2 ? 5 : 3 }),
      ),
    );
    expect(guessVsReal(d)).toMatchObject({ ready: false, have: 0 });
    expect(howItEased(d)).toMatchObject({ ready: true, eased: 3, averageFall: 1 });
    expect(howItEased(having(sort(ago(1), { end: null })))).toMatchObject({ have: 0 });
  });
});

describe("when things come in", () => {
  test("ten things in one afternoon are one day, not a pattern", () => {
    const busy = Array.from({ length: 10 }, () => pause(ago(0)));
    const one = whenItComesIn(having(...busy), TODAY);
    expect(one.place).toEqual({ ready: false, unit: "placeDays", have: 1, need: 8 });
    const spread = [1, 2, 3, 4, 5, 8, 15].map((i) => pause(ago(i)));
    const { weekday } = whenItComesIn(having(...busy, ...spread), TODAY);
    expect(weekday).toMatchObject({ ready: true, known: 8, top: null });
  });

  test("place and time come from Pauses, and a day that doesn't say isn't guessed at", () => {
    const pauses = Array.from({ length: 8 }, (_, i) =>
      pause(ago(i * 7), i < 7 ? {} : { place: "online" }, i < 7 ? "10:00" : "20:00"),
    );
    const d = having(
      ...pauses,
      pause(ago(4), { placeSkipped: true }),
      lookBack(ago(3), { cameIn: [thing(), thing()] }),
      lookBack(ago(2), { urgesRidden: 1 }),
      lookBack(ago(1)),
    );
    const { place, dayPart, weekday } = whenItComesIn(d, TODAY);
    expect(place).toMatchObject({ ready: true, known: 8, top: "thrift" });
    expect(dayPart).toMatchObject({ ready: true, known: 9, top: "morning" });
    expect(weekday).toMatchObject({ ready: true, known: 11, top: 6 });
  });

  test("a weekday waits for three weeks of notes", () => {
    const d = having(...Array.from({ length: 12 }, (_, i) => pause(ago(i + 1))));
    expect(whenItComesIn(d, TODAY).weekday).toEqual({
      ready: false,
      unit: "weeks",
      have: 2,
      need: 3,
    });
  });

  test("someone who mostly writes on Saturdays isn't told it is Saturdays", () => {
    // Tempted on four of eight Saturdays, and on half of the few other days they wrote about.
    const d = having(
      ...Array.from({ length: 12 }, (_, i) => (i % 2 ? lookBack(ago(i * 7)) : pause(ago(i * 7)))),
      pause(ago(3)),
      lookBack(ago(10)),
      pause(ago(19)),
      lookBack(ago(26)),
    );
    expect(whenItComesIn(d, TODAY).weekday).toMatchObject({ ready: true, known: 8, top: null });
  });

  test("a pause at 1 am belongs to the evening before, and to the night", () => {
    const late = [0, 1, 2, 3, 4, 5, 7, 14].map((i) =>
      pause(ago(i), { createdAt: at(ago(i - 1), "01:00") }),
    );
    const { dayPart, weekday } = whenItComesIn(having(...late), TODAY);
    expect(dayPart).toMatchObject({ top: "night" });
    expect(weekday).toMatchObject({ counts: { 6: { key: 6, count: 3 } } });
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
    expect(of(3, 1)).toBeNull();
    expect(of(3)).toBeNull();
    expect(of(6, 4)).toBeNull();
    expect(of(8, 5)).toBeNull();
    expect(of(4)).toBe(0);
    expect(of(1, 8, 3)).toBe(1);
    expect(of()).toBeNull();
  });
});

test("beliefs are counted once a day, however often they are stored", () => {
  const days = [1, 2, 3, 4, 5].flatMap((i) => [
    pause(ago(i), { beliefs: ["responsibility"] }),
    lookBack(ago(i), { beliefs: i === 1 ? ["responsibility", "memory"] : ["responsibility"] }),
  ]);
  const d = having(...days, sort(ago(60), { beliefs: ["control"] }));
  expect(whatPulls(d, TODAY)).toMatchObject({
    ready: true,
    days: 6,
    top: "responsibility",
    counts: [{ key: "responsibility", count: 5 }, ...[1, 1, 0, 0, 0].map((count) => ({ count }))],
  });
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
  const better = { code: "roomBetter", roomId: "r", from: 2, to: 3, uses: [2, 2, 3] };
  expect(findings(d, TODAY)).toEqual([better]);
  expect(findings(d, addDays(TODAY, 40))).toEqual([]);
});

describe("what is worth saying", () => {
  const codes = (d: Data, today = TODAY) => findings(d, today).map((f) => f.code);

  test("nothing, until something is ready", () => {
    expect(findings(emptyData(), TODAY)).toEqual([]);
    expect(findings(having(sort(ago(1)), pause(ago(1))), TODAY)).toEqual([]);
  });

  test("one of each kind first, and today's weekday before the place", () => {
    const d = having(
      ...[1, 2, 3].map((i) => sort(ago(i))),
      ...Array.from({ length: 8 }, (_, i) => pause(ago(i * 7), { beliefs: ["control"] })),
    );
    expect(codes(d)).toEqual(["easier", "weekday", "belief", "eased", "place", "dayPart"]);
    expect(findings(d, TODAY)[1]).toMatchObject({ weekday: 6, isToday: true });
    expect(codes(d, addDays(TODAY, 1)).slice(0, 2)).toEqual(["easier", "place"]);
    expect(headline(d, TODAY)).toEqual(findings(d, TODAY).slice(0, 2));
  });

  test("when guesses were too hopeful it says so, after how it eased", () => {
    const d = having(...[1, 2, 3].map((i) => sort(ago(i), { predicted: 2, peak: 6, end: 2 })));
    expect(findings(d, TODAY)).toMatchObject([
      { code: "eased", times: 3, by: 4 },
      { code: "harder", times: 3, by: 4 },
    ]);
  });

  test("two of three times is not yet a pattern", () => {
    const d = having(
      ...[1, 2, 3].map((i) => sort(ago(i), { predicted: i < 3 ? 8 : 3, peak: 4, end: null })),
    );
    expect(findings(d, TODAY)).toEqual([]);
  });
});

describe("notes with no pattern in them", () => {
  /** The same chances every time, without a clock or a die: a small mixing function. */
  const chance = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const LIVES = 200;
  const named = (life: (seed: number) => Change[], code: string) => {
    let times = 0;
    for (let i = 0; i < LIVES; i++)
      if (findings(having(...life(i * 1000)), TODAY).some((f) => f.code === code)) times++;
    return times / LIVES;
  };
  const days = Array.from({ length: 84 }, (_, i) => i);

  test.each([0.25, 0.5, 0.75])("tempted on any day alike (%d): seldom a weekday", (often) => {
    const every = (s: number) =>
      days.map((i) =>
        chance(s + i) < often ? lookBack(ago(i), { urgesRidden: 1 }) : lookBack(ago(i)),
      );
    const onlyThen = (s: number) =>
      days.flatMap((i) => (chance(s + i) < often ? [pause(ago(i))] : []));
    expect(named(every, "weekday")).toBeLessThan(0.05);
    expect(named(onlyThen, "weekday")).toBeLessThan(0.07);
  });

  test("a feeling that has nothing to do with it is seldom named", () => {
    const feelings = ["tired", "lonely", "calm", "sad"] as const;
    const life = (s: number) =>
      days.map((i) =>
        lookBack(ago(i), {
          urgesRidden: chance(s + i) < 0.4 ? 1 : 0,
          feelings: [feelings[Math.floor(chance(s + i + 500) * 4)]!],
        }),
      );
    expect(named(life, "feeling")).toBeLessThan(0.07);
  });

  test("and a real one is found: tempted on most Saturdays, seldom else", () => {
    const life = (s: number) =>
      days.map((i) =>
        lookBack(ago(i), { urgesRidden: chance(s + i) < (i % 7 ? 0.2 : 0.85) ? 1 : 0 }),
      );
    expect(named(life, "weekday")).toBeGreaterThan(0.6);
  });
});
