import {
  feelingsAround,
  findings,
  guessVsReal,
  headline,
  howItEased,
  placeMost,
  rememberPatterns,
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
    expect(one.place).toEqual({ ready: false, unit: "placeDays", have: 1, need: 3 });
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
    expect(of(2)).toBeNull();
    expect(of(3)).toBe(0);
    expect(of(6, 4)).toBeNull();
    expect(of(8, 5)).toBeNull();
    expect(of(4)).toBe(0);
    expect(of(1, 8, 3)).toBe(1);
    expect(of()).toBeNull();
  });
});

describe("what they tell “Something is tempting me”", () => {
  const night = (i: number, time = "00:40") =>
    pause(ago(i), { createdAt: at(ago(i - 1), time), place: "online" });

  test("three nights after midnight are enough to say so, without any look-back", () => {
    const [one, two, three] = [1, 4, 9].map((i) => night(i));
    expect(findings(having(one!, two!), TODAY)).toEqual([]);
    const d = having(one!, two!, three!);
    expect(findings(d, TODAY)).toMatchObject([
      { code: "place", place: "online" },
      { code: "dayPart", dayPart: "night", afterMidnight: true },
    ]);
    expect(headline(d, TODAY)).toEqual(findings(d, TODAY));
  });

  test("ten in the evening is night too, and not after midnight", () => {
    const d = having(...[1, 4, 9].map((i) => pause(ago(i), {}, "22:30")));
    expect(findings(d, TODAY)[1]).toMatchObject({ dayPart: "night", afterMidnight: false });
    const mixed = applyChanges(d, [night(12), night(13), night(14)]);
    expect(findings(mixed, TODAY).find((f) => f.code === "dayPart")).toMatchObject({
      afterMidnight: false,
    });
  });

  test("the place that came up most, with its count, for a lesson that asks where", () => {
    const at = (place: PauseRecord["place"], ...days: number[]) =>
      days.map((i) => pause(ago(i), { place }));
    // Four times a thrift store and twice online doesn't clearly stand out, and is still the most.
    const d = having(...at("thrift", 1, 5, 9, 12), ...at("online", 3, 8), ...at("shop", 6));
    expect(findings(d, TODAY).some((f) => f.code === "place")).toBe(false);
    expect(placeMost(d, TODAY)).toEqual({ place: "thrift", days: 4, of: 7 });
    expect(placeMost(having(...at("thrift", 1, 2)), TODAY)).toBeNull();
    expect(placeMost(having(...at("thrift", 1, 2), ...at("home", 3, 4)), TODAY)).toBeNull();
    expect(placeMost(having(...at("other", 1, 2, 3)), TODAY)).toBeNull();
    expect(placeMost(emptyData(), TODAY)).toBeNull();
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
    counts: [
      { key: "responsibility", count: 5 },
      ...[1, 1, 0, 0, 0, 0, 0].map((count) => ({ count })),
    ],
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

test("a room that got harder is said as plainly as one that got better", () => {
  let d = having(
    ...["r", "s"].flatMap((id) =>
      addRoom(emptyData(), { id, name: "Kitchen", kind: "kitchen", purpose: "" }, at(ago(60))),
    ),
  );
  const says = (id: string, use: 1 | 2 | 3 | 4 | 5, n: number) => {
    d = applyChanges(d, rateRoom(d, id, use, "", at(ago(n))));
  };
  says("r", 2, 50);
  expect(roomsOverTime(d)[0]).toMatchObject({ latest: 2, line: { ready: false, have: 1 } });
  says("r", 2, 43);
  // It hasn't moved, so there is nothing to say.
  expect(findings(d, TODAY)).toEqual([]);
  says("r", 1, 36);
  expect(roomsOverTime(d)[0]!.line).toMatchObject({ ready: true, from: 2, to: 1 });
  expect(findings(d, TODAY)).toEqual([{ code: "roomHarder", roomId: "r", from: 2, to: 1 }]);
  // Nobody opens Today to be met by that.
  expect(headline(d, ago(36))).toEqual([]);
  says("r", 2, 29);
  expect(findings(d, TODAY)).toEqual([{ code: "roomSame", roomId: "r", from: 2, to: 2 }]);
  says("r", 3, 20);
  const better = { code: "roomBetter", roomId: "r", from: 2, to: 3 };
  expect(findings(d, TODAY)).toEqual([better]);
  expect(headline(d, TODAY)).toEqual([better]);
  // Old news isn't for Today, and stays on its page.
  expect(headline(d, addDays(TODAY, 40))).toEqual([]);
  expect(findings(d, addDays(TODAY, 40))).toEqual([better]);
  // Every room that moved, the one they rated last first.
  says("s", 4, 10);
  says("s", 3, 3);
  expect(findings(d, TODAY)).toEqual([{ code: "roomHarder", roomId: "s", from: 4, to: 3 }, better]);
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
      { code: "eased", times: 3 },
      { code: "harder", times: 3 },
    ]);
  });

  /** Guessed 6 every time, and this is how hard it got. The latest comes last. */
  const sorted = (...peaks: number[]) =>
    having(
      ...peaks.map((peak, i) =>
        sort(ago(peaks.length - i), { predicted: 6, peak: peak as 5, end: null }),
      ),
    );

  test("two of three times is on their page, and not yet worth saying on Today", () => {
    expect(findings(sorted(4, 4, 7), TODAY)).toMatchObject([{ code: "easier", times: 2 }]);
    expect(headline(sorted(4, 4, 7), TODAY)).toEqual([]);
    expect(headline(sorted(4, 4, 4), TODAY)).toMatchObject([{ code: "easier", times: 3 }]);
  });

  test("the guesses stay, and change with the facts", () => {
    const said = (...peaks: number[]) => {
      const [{ code, times } = {} as never] = findings(sorted(...peaks), TODAY) as {
        code: string;
        times: number;
      }[];
      return `${code} ${times}`;
    };
    expect(said(4, 4, 4, 4, 4, 7)).toBe("easier 5");
    expect(said(4, 4, 4, 4, 4, 7, 8)).toBe("easier 4");
    expect(said(4, 4, 4, 7, 8, 9)).toBe("bothWays 3");
    expect(said(4, 4, 7, 8, 9, 6)).toBe("harder 3");
    expect(said(6, 6, 6, 4, 7, 6)).toBe("asGuessed 4");
    expect(said(6, 4, 8)).toBe("bothWays 1");
    expect(said(6, 6, 6)).toBe("asGuessed 3");
  });
});

describe("a pattern they have been shown", () => {
  const known = (d: Data, today = TODAY) =>
    applyChanges(d, rememberPatterns(d, findings(d, today), at(today)));

  test("is remembered once, and the ones that stay by themselves aren't", () => {
    const d = having(
      ...[1, 2, 3].map((i) => sort(ago(i))),
      ...[1, 2, 3].map((i) => pause(ago(i), { createdAt: at(ago(i), "19:00") + i })),
    );
    const after = known(d);
    expect(after.profile.main?.patternsShown).toEqual(["place", "eased", "dayPart"]);
    expect(rememberPatterns(after, findings(after, TODAY), at(TODAY))).toEqual([]);
    expect(rememberPatterns(d, [], at(TODAY))).toEqual([]);
  });

  test("a place stays, and says when none stands out anymore", () => {
    const d = having(...[21, 22, 23].map((i) => pause(ago(i))));
    const later = [1, 2, 3].map((i) => pause(ago(i), { place: "online" }));
    const places = (data: Data) =>
      findings(data, TODAY).filter(
        (f) => f.code === "place" || (f.code === "noLonger" && f.topic === "place"),
      );
    expect(places(applyChanges(d, later))).toEqual([]);
    const shown = applyChanges(known(d), later);
    expect(places(shown)).toMatchObject([
      { code: "noLonger", topic: "place", counts: [{ count: 3 }, { count: 3 }] },
    ]);
    // It is on their page. Today only says what stands out.
    expect(headline(shown, TODAY).some((f) => f.code === "noLonger")).toBe(false);
    const more = [4, 5, 6, 7].map((i) => pause(ago(i), { place: "online" }));
    expect(places(applyChanges(shown, more))).toMatchObject([{ code: "place", place: "online" }]);
  });

  test("a feeling stays with both its counts", () => {
    const lonely = (i: number, tempted: boolean) =>
      lookBack(ago(i), { urgesRidden: tempted ? 1 : 0, feelings: ["lonely"] });
    const calm = (i: number, tempted: boolean) =>
      lookBack(ago(i), { urgesRidden: tempted ? 1 : 0, feelings: ["calm"] });
    const d = having(
      ...[30, 31, 32, 33, 34].map((i) => lonely(i, true)),
      ...[40, 41, 42, 43, 44].map((i) => calm(i, false)),
    );
    const about = (data: Data) => findings(data, TODAY).filter((f) => f.code === "feeling");
    expect(about(d)).toMatchObject([{ feeling: "lonely", more: true }]);
    const quieter = [1, 2, 3, 4, 5, 6].flatMap((i) => [calm(i, true), lonely(i + 10, false)]);
    expect(about(applyChanges(d, quieter))).toEqual([]);
    const shown = applyChanges(known(d), quieter);
    expect(about(shown)).toEqual([
      {
        code: "feeling",
        feeling: "lonely",
        more: false,
        those: { days: 5, of: 11 },
        others: { days: 6, of: 11 },
      },
    ]);
    // What no longer stands out comes last.
    expect(findings(shown, TODAY).at(-1)).toMatchObject({ code: "feeling" });
    expect(headline(shown, TODAY).some((f) => f.code === "feeling")).toBe(false);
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
