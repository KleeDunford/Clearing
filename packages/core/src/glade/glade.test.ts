import { applyChanges, emptyData, gladeOf, patchMain, put, remove } from "../data";
import { addDays, DAY_MS, HOUR_MS } from "../time";
import type {
  Change,
  Data,
  PauseRecord,
  Reflection,
  RoomRating,
  SortSession,
  Visit,
} from "../types";
import {
  chaptersHeard,
  gladeView,
  journalDays,
  markVisitSeen,
  nextMilestone,
  openOffer,
  openPart,
  passOnThing,
  plantFlowers,
  practiceCount,
  PRICES,
  respondToOffer,
  rewardPractice,
  rewardReflection,
  rewardRoomBetter,
  rewardSummary,
  seedBalance,
  seedChoices,
  setOutMeal,
  storiesSoFar,
  VISITOR_NAMES,
  visitorsHere,
  type VisitorName,
} from ".";

const TUE = "2027-01-05";
const EVENING = new Date("2027-01-05T20:00:00").getTime();
const evening = (day: number) => EVENING + day * DAY_MS;
const dateOf = (day: number) => addDays(TUE, day);

function apply(data: Data, ...rules: ((d: Data) => Change[])[]): Data {
  return rules.reduce((d, rule) => applyChanges(d, rule(d)), data);
}
const stamped = (id: string, at = EVENING) => ({ id, createdAt: at, updatedAt: at });
const reflect = (day: number) => (d: Data) => rewardReflection(d, dateOf(day), evening(day));
const here = (d: Data, day: number) => visitorsHere(d, dateOf(day));
const read = (day: number) => (d: Data) =>
  markVisitSeen(
    d,
    here(d, day).map((v) => v.id),
    evening(day),
  );
/** `n` evenings in a row, reading what the visitors say. */
function evenings(n: number, data = emptyData()): Data {
  for (let day = 0; day < n; day++) data = apply(data, reflect(day), read(day));
  return data;
}
const practice = (n: number, from = 0): Change[] =>
  Array.from({ length: n }, (_, i) => {
    const id = `x${from + i}`;
    return i % 2
      ? put("sorts", { ...stamped(id), journalDate: TUE } as SortSession)
      : put("pauses", { ...stamped(id), journalDate: TUE } as PauseRecord);
  });
const rate = (roomId: string, day: number, use: number, at = evening(day)) =>
  put("roomRatings", {
    ...stamped(`${roomId}${at}`, at),
    roomId,
    journalDate: dateOf(day),
    use,
    note: "",
  } as RoomRating);
/** Puts a question on the visit of whoever is here. */
function asking(data: Data, offer: Visit["offer"]): { data: Data; visit: Visit } {
  const visit = { ...here(data, 2)[0]!, offer };
  return { data: applyChanges(data, [put("visits", visit)]), visit };
}

describe("seeds", () => {
  test("a journal date pays once, however often it is saved", () => {
    const once = apply(emptyData(), reflect(0));
    expect(seedBalance(once)).toBe(3); // 1 for the day, 2 to start with
    expect(rewardReflection(once, TUE, EVENING)).toEqual([]);
    expect(rewardReflection(once, TUE, EVENING + 5 * HOUR_MS)).toEqual([]);
  });

  test("today and yesterday earn; older days and tomorrow don't", () => {
    const pays = (date: string) => rewardReflection(emptyData(), date, EVENING).length > 0;
    expect([dateOf(1), TUE, dateOf(-1), dateOf(-2)].map(pays)).toEqual([false, true, true, false]);
    // At 3 am it is still the evening before.
    const small = new Date("2027-01-06T03:00:00").getTime();
    expect(rewardReflection(emptyData(), dateOf(1), small)).toEqual([]);
    expect(rewardReflection(emptyData(), dateOf(-1), small)).not.toEqual([]);
  });

  test("every fifth day brings a small extra, and milestones come on top", () => {
    const d = evenings(7);
    expect(journalDays(d)).toBe(7);
    // 7 days, 2 to start, 1 for the fifth day, milestones of 2 and 3
    expect(seedBalance(d)).toBe(7 + 2 + 1 + 2 + 3);
  });

  test("deleting a reflection takes nothing back, and writing it again pays nothing more", () => {
    const d = apply(
      emptyData(),
      () => [put("reflections", stamped(TUE) as Reflection)],
      reflect(0),
    );
    const gone = applyChanges(d, [remove("reflections", TUE)]);
    expect(seedBalance(gone)).toBe(3);
    expect(rewardReflection(gone, TUE, EVENING)).toEqual([]);
  });

  test("practice milestones count Pauses and Sort sessions, and pay once", () => {
    const d = apply(
      emptyData(),
      () => practice(3),
      (x) => rewardPractice(x, EVENING),
    );
    expect(practiceCount(d)).toBe(3);
    expect(seedBalance(d)).toBe(4); // at 1 and at 3
    expect(rewardPractice(d, EVENING)).toEqual([]);
    // Deleting one and doing another reaches 3 again, which was already paid.
    const again = apply(
      d,
      () => [remove("pauses", "x0")],
      () => practice(1, 50),
    );
    expect(rewardPractice(again, EVENING)).toEqual([]);
  });

  test("there is always a next milestone", () => {
    const d = applyChanges(emptyData(), practice(163));
    expect(nextMilestone(d, "practice")).toMatchObject({ at: 200, have: 163, opensPart: false });
    expect(nextMilestone(d, "journal")).toMatchObject({ at: 3, have: 0 });
    expect(nextMilestone(evenings(8), "journal")).toMatchObject({ at: 14, opensPart: true });
  });
});

describe("the spring and the visitors", () => {
  test("the spring is full through the next day; when it is low, whoever is there stays", () => {
    const d = apply(emptyData(), reflect(0));
    const full = gladeView(d, dateOf(1));
    const low = gladeView(d, dateOf(20));
    expect(full.spring).toBe("full");
    expect(low).toEqual({ ...full, spring: "low" });
    expect(low.here).toHaveLength(1);
  });

  test("filling in yesterday after today doesn't shorten the spring, and brings a visitor too", () => {
    const d = apply(emptyData(), reflect(0), (x) => rewardReflection(x, dateOf(-1), EVENING));
    expect(gladeView(d, dateOf(1)).spring).toBe("full");
    expect(here(d, 0)).toHaveLength(2);
  });

  test("two look-backs in one evening bring four visitors at most, each shown once", () => {
    for (let start = 20; start < 40; start++) {
      const d = apply(
        evenings(start),
        (x) => rewardReflection(x, dateOf(start), evening(start + 1)),
        (x) => rewardReflection(x, dateOf(start + 1), evening(start + 1)),
      );
      const who = here(d, start + 1).map((v) => v.visitorId);
      expect(who.length).toBeGreaterThanOrEqual(2);
      expect(who.length).toBeLessThanOrEqual(4);
      expect(new Set(who).size).toBe(who.length);
    }
  });

  test("the same evening tried twice brings the same visitors", () => {
    const d = evenings(12);
    expect(rewardReflection(d, dateOf(12), evening(12))).toEqual(
      rewardReflection(d, dateOf(12), evening(12)),
    );
  });

  test("a story waits until it has been read", () => {
    let d = emptyData();
    for (let day = 0; day < 40; day++) d = apply(d, reflect(day));
    expect(Object.values(d.visits).every((v) => v.chapter === 0)).toBe(true);
    expect(gladeView(d, dateOf(39)).unseen).toHaveLength(1);
    const [last] = here(d, 39);
    d = apply(d, read(39));
    expect(chaptersHeard(d, last!.visitorId)).toBe(1);
    expect(storiesSoFar(d)).toEqual([{ visitorId: last!.visitorId, heard: 1, over: false }]);
  });

  test("some visitors come once their part of the clearing is open", () => {
    const closed = evenings(13);
    const met = (d: Data) => new Set(Object.values(d.visits).map((v) => v.visitorId));
    expect(met(closed).has("heron")).toBe(false);
    const withPond = evenings(
      13,
      applyChanges(emptyData(), [
        patchMain(emptyData(), "glade", { areas: ["glade", "pond"] }, EVENING),
      ]),
    );
    expect(met(withPond).has("heron")).toBe(true);
  });
});

describe("things", () => {
  const now = evening(2);

  test("the glade starts with a basket and four open spots", () => {
    expect(gladeView(emptyData(), TUE)).toMatchObject({
      spots: ["basket", null, null, null, null],
      openSpots: 4,
      here: [],
      spring: "low",
      seeds: 0,
    });
  });

  test("a thing offered can be taken or turned down, once", () => {
    const { data, visit } = asking(evenings(3), { kind: "gives", thingId: "kite" });
    expect(openOffer(data, visit)?.answers).toEqual(["accept", "decline"]);
    expect(respondToOffer(data, visit.id, "passOn", now)).toEqual([]);
    const taken = apply(data, (d) => respondToOffer(d, visit.id, "accept", now));
    expect(gladeOf(taken).spots).toEqual(["basket", "kite", null, null, null]);
    expect(respondToOffer(taken, visit.id, "accept", now)).toEqual([]);
    const refused = apply(data, (d) => respondToOffer(d, visit.id, "decline", now));
    expect(refused.visits[visit.id]?.offerResult).toBe("declined");
    expect(gladeOf(refused).spots).toEqual(gladeOf(data).spots);
    expect(seedBalance(taken)).toBe(seedBalance(refused));
  });

  test("with every spot taken, something is passed on first, or the answer is no", () => {
    const full = applyChanges(evenings(3), [
      patchMain(
        evenings(3),
        "glade",
        { spots: ["basket", "lantern", "stool", "teapot", "umbrella"] },
        now,
      ),
    ]);
    const { data, visit } = asking(full, { kind: "gives", thingId: "kite" });
    expect(openOffer(data, visit)).toMatchObject({ answers: ["decline"], needsSpot: true });
    expect(respondToOffer(data, visit.id, "accept", now)).toEqual([]);
    const room = apply(
      data,
      (d) => passOnThing(d, "stool", visit.visitorId, now, "I sit on it."),
      (d) => respondToOffer(d, visit.id, "accept", now),
    );
    expect(gladeOf(room).spots).toEqual(["basket", "lantern", "kite", "teapot", "umbrella"]);
    expect(Object.values(room.thankYous)).toMatchObject([
      { thingId: "stool", text: "I sit on it." },
    ]);
  });

  test("a thing asked for can be passed on, with a note, or kept", () => {
    const { data, visit } = asking(evenings(3), { kind: "asks", thingId: "basket" });
    const passed = apply(data, (d) => respondToOffer(d, visit.id, "passOn", now, "Thank you."));
    expect(gladeView(passed, TUE).openSpots).toBe(5);
    expect(Object.values(passed.thankYous)).toMatchObject([
      { visitorId: visit.visitorId, thingId: "basket", text: "Thank you." },
    ]);
    const kept = apply(data, (d) => respondToOffer(d, visit.id, "decline", now));
    expect(gladeOf(kept).spots[0]).toBe("basket");
    // Passing it on from the glade itself is the same answer.
    const direct = apply(data, (d) => passOnThing(d, "basket", visit.visitorId, now, ""));
    expect(direct.visits[visit.id]?.offerResult).toBe("passedOn");
  });

  test("things are passed on to visitors who are here, and to nobody else", () => {
    const d = evenings(3);
    expect(passOnThing(d, "basket", "otter", now, "")).toEqual([]);
    expect(passOnThing(d, "kite", here(d, 2)[0]!.visitorId, now, "")).toEqual([]);
  });
});

describe("odd devices and odd data", () => {
  test("a flight west, where the date comes round again, takes nothing away", () => {
    // They looked back and planted on the evening of day 30, and landed where it is still day 29.
    let d = applyChanges(evenings(29), practice(40));
    d = apply(
      d,
      (x) => rewardPractice(x, evening(28)),
      reflect(30),
      (x) => plantFlowers(x, "poppies", evening(30)),
    );
    d = apply(d, reflect(29), (x) => plantFlowers(x, "heather", evening(29)));
    for (const day of [29, 30, 31]) {
      const { spring, flowers } = gladeView(d, dateOf(day));
      expect(spring).toBe("full");
      expect(flowers.map((f) => f.kind)).toEqual(["poppies", "heather"]);
    }
  });

  test("a clock that was once set far ahead does not freeze the glade", () => {
    let d = apply(evenings(6), reflect(400), read(400));
    expect(gladeView(d, dateOf(5)).here).not.toEqual([]);
    for (let day = 6; day < 45; day++) d = apply(d, reflect(day), read(day));
    expect(here(d, 44).every((v) => v.journalDate === dateOf(44))).toBe(true);
    expect(gladeView(d, dateOf(50)).spring).toBe("low");
    expect(storiesSoFar(d)).toHaveLength(9);
  });

  test("a visitor from a newer version of the app is left out, and does no harm", () => {
    const badger = { ...here(evenings(4), 3)[0]!, id: "badger", visitorId: "badger" };
    const d = applyChanges(evenings(4), [put("visits", badger)]);
    expect(here(d, 3).map((v) => v.visitorId)).not.toContain("badger");
    expect(rewardReflection(d, dateOf(4), evening(4))).not.toEqual([]);
  });

  test("two devices joining up: the extra for every fifth day still comes, and four are here at most", () => {
    const joined = applyChanges(
      evenings(4),
      Object.values(evenings(3).visits).map((v) => put("visits", v)),
    );
    const days = applyChanges(
      joined,
      [90, 91, 92].map((n) =>
        put("ledger", { ...joined.ledger[`jg:${TUE}`]!, id: `jg:${dateOf(-n)}` }),
      ),
    );
    const later = apply(days, reflect(4));
    expect(journalDays(later)).toBe(8);
    expect(later.ledger["js:1"]).toBeDefined();
    const all = VISITOR_NAMES.map((n) =>
      put("visits", { ...here(later, 4)[0]!, id: `other:${n}`, visitorId: n }),
    );
    expect(here(applyChanges(later, all), 4)).toHaveLength(4);
  });
});

describe("what seeds buy", () => {
  test("nothing can be bought without the seeds, and the balance stays at zero or more", () => {
    let d = evenings(1);
    d = apply(d, (x) => setOutMeal(x, "robin", EVENING));
    expect(seedBalance(d)).toBe(3 - PRICES.meal);
    expect(plantFlowers(d, "poppies", EVENING)).toEqual([]);
    expect(openPart(d, "pond", EVENING)).toEqual([]);
  });

  test("a meal brings that visitor on the next visit night, and is eaten", () => {
    let d = evenings(6);
    d = apply(d, (x) => setOutMeal(x, "robin", evening(5)));
    expect(setOutMeal(d, "hedgehog", evening(5))).toEqual([]);
    expect(gladeView(d, dateOf(5)).meal).toBe("robin");
    d = apply(d, reflect(9));
    expect(here(d, 9).map((v) => v.visitorId)).toContain("robin");
    expect(gladeView(d, dateOf(9)).meal).toBeNull();
  });

  test("a meal is never wasted on someone who is already here", () => {
    // Yesterday's look-back and today's, on the same evening, with a meal set out in between.
    let d = apply(evenings(6), (x) => rewardReflection(x, dateOf(6), evening(7)), read(7));
    const who = here(d, 7)[0]!.visitorId as VisitorName;
    d = apply(d, (x) => setOutMeal(x, who, evening(7)), reflect(7));
    expect(d.visits[`${dateOf(7)}:${who}`]).toBeDefined();
  });

  test("flowers bloom for two weeks, three patches at most, one of each", () => {
    let d = applyChanges(evenings(30), practice(40));
    d = apply(
      d,
      (x) => rewardPractice(x, evening(29)),
      (x) => plantFlowers(x, "bluebells", evening(29)),
    );
    expect(plantFlowers(d, "bluebells", evening(30))).toEqual([]);
    d = apply(
      d,
      (x) => plantFlowers(x, "poppies", evening(29)),
      (x) => plantFlowers(x, "heather", evening(29)),
    );
    expect(plantFlowers(d, "primroses", evening(30))).toEqual([]);
    expect(gladeView(d, dateOf(43)).flowers).toHaveLength(3);
    expect(gladeView(d, dateOf(44)).flowers).toHaveLength(0);
    expect(seedChoices(d, dateOf(44)).flowers).toHaveLength(4);
  });

  test("a part opens for seeds, once, and stays open", () => {
    let d = evenings(10);
    const before = seedBalance(d);
    d = apply(d, (x) => openPart(x, "orchard", evening(9)));
    expect(seedBalance(d)).toBe(before - PRICES.part);
    expect(gladeOf(d).areas).toEqual(["glade", "orchard"]);
    expect(openPart(d, "orchard", evening(9))).toEqual([]);
  });
});

describe("rooms", () => {
  const opened = (d: Data) => gladeOf(d).areas.length - 1;

  test("a room rated better than its best opens one part, once", () => {
    let d = applyChanges(emptyData(), [rate("kitchen", 0, 2)]);
    expect(rewardRoomBetter(d, EVENING)).toEqual([]);
    d = apply(
      d,
      () => [rate("kitchen", 7, 3)],
      (x) => rewardRoomBetter(x, evening(7)),
    );
    expect(opened(d)).toBe(1);
    expect(rewardRoomBetter(d, evening(7))).toEqual([]);
  });

  test("it never closes, and getting back to the old best opens nothing", () => {
    const d = apply(
      emptyData(),
      () => [rate("kitchen", 0, 2), rate("kitchen", 7, 4), rate("kitchen", 14, 1)],
      (x) => rewardRoomBetter(x, evening(14)),
    );
    expect(opened(d)).toBe(1);
    const back = applyChanges(d, [rate("kitchen", 21, 4)]);
    expect(rewardRoomBetter(back, evening(21))).toEqual([]);
  });

  test("changing a rating on the same day is a correction, not an improvement", () => {
    const d = applyChanges(emptyData(), [rate("hall", 0, 1), rate("hall", 0, 4, EVENING + 60_000)]);
    expect(rewardRoomBetter(d, EVENING)).toEqual([]);
  });

  test("when every part is open, a better room still causes no trouble", () => {
    const ratings = [1, 2, 3, 4, 5].flatMap((use, i) => [rate("a", i, use), rate("b", i, use)]);
    const d = apply(applyChanges(emptyData(), ratings), (x) => rewardRoomBetter(x, evening(5)));
    expect(opened(d)).toBe(4);
    expect(rewardRoomBetter(d, evening(5))).toEqual([]);
  });
});

test("the summary says what one evening brought", () => {
  const before = evenings(13);
  const after = apply(before, reflect(13));
  expect(rewardSummary(before, after)).toEqual({
    seeds: 1 + 3,
    springFilled: true,
    visitors: here(after, 13).map((v) => v.visitorId),
    milestones: [{ kind: "journal", at: 14 }],
    parts: ["pond"],
  });
  expect(rewardSummary(after, after)).toEqual({
    seeds: 0,
    springFilled: false,
    visitors: [],
    milestones: [],
    parts: [],
  });
});
