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
  feedBirds,
  gladeView,
  journalDays,
  latestNote,
  markVisitSeen,
  NOTE_DAYS,
  notesSoFar,
  openOffer,
  openPart,
  passOnThing,
  plantFlowers,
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
  TIN,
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

  test("one for each day, and never more than the tin holds", () => {
    expect(seedBalance(evenings(7))).toBe(7 + 2);
    const full = evenings(40);
    expect(seedBalance(full)).toBe(TIN);
    // The evenings still count, and what didn't fit came up by itself.
    expect(journalDays(full)).toBe(40);
    expect(gladeView(full, dateOf(39)).flowers.length).toBeGreaterThan(2);
    // As soon as something is done with them, there is room again.
    const spent = apply(full, (d) => feedBirds(d, evening(39)), reflect(40));
    expect(seedBalance(spent)).toBe(TIN - PRICES.birds + 1);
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

  test("a day with practice brings one seed, however much there was, and pays once", () => {
    const d = apply(
      emptyData(),
      () => practice(3),
      (x) => rewardPractice(x, EVENING),
    );
    expect(seedBalance(d)).toBe(1);
    const again = apply(
      d,
      () => [remove("pauses", "x0")],
      () => practice(1, 50),
    );
    expect(rewardPractice(again, EVENING)).toEqual([]);
  });

  test("with a full tin, practice brings flowers in place of a seed", () => {
    const full = apply(evenings(18), () => practice(1));
    expect(seedBalance(full)).toBe(TIN);
    const paid = apply(full, (x) => rewardPractice(x, EVENING));
    expect(seedBalance(paid)).toBe(TIN);
    expect(rewardSummary(full, paid).flowers).toEqual([expect.any(String)]);
    expect(rewardPractice(paid, EVENING)).toEqual([]);
  });
});

test("what can be done is what there are seeds for, and the rest isn't mentioned", () => {
  const can = (d: Data, day = 0) => seedChoices(d, dateOf(day));
  const nothing = { flowers: [], birds: false, guests: [], parts: [] };
  const start = applyChanges(emptyData(), practice(1));
  expect(can(apply(start, (d) => rewardPractice(d, EVENING)))).toEqual(nothing);
  // The first evening is enough for something, once the robin has been listened to.
  expect(can(evenings(1))).toEqual({ ...nothing, birds: true, guests: ["robin"] });
  expect(can(evenings(3), 2)).toMatchObject({ flowers: { length: 4 }, birds: true, parts: [] });
  expect(can(evenings(8), 7).parts).toHaveLength(4);
  // Whatever is offered can be done, and what it takes is gone from the next offer.
  const fed = apply(evenings(1), (d) => feedBirds(d, EVENING));
  expect(can(fed)).toEqual(nothing);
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
    expect(storiesSoFar(d)).toEqual([
      { visitorId: last!.visitorId, part: 0, heard: 1, over: false },
    ]);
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
    });
    expect(seedBalance(emptyData())).toBe(0);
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

test("a thank-you note comes some days after the thing went, and is news for two weeks", () => {
  const start = evenings(3);
  const to = here(start, 2)[0]!.visitorId;
  const d = apply(start, (x) => passOnThing(x, "basket", to, evening(2), "It holds plums."));
  expect(gladeView(d, dateOf(2)).openSpots).toBe(5);
  for (const day of [2, 3, 2 + NOTE_DAYS - 1]) {
    expect(notesSoFar(d, dateOf(day))).toEqual([]);
    expect(latestNote(d, dateOf(day))).toBeNull();
  }
  for (const day of [0, 13]) {
    const on = dateOf(2 + NOTE_DAYS + day);
    expect(notesSoFar(d, on)).toMatchObject([{ text: "It holds plums." }]);
    expect(latestNote(d, on)).toMatchObject({ visitorId: to, thingId: "basket" });
  }
  // After that it stays in the notebook.
  expect(latestNote(d, dateOf(2 + NOTE_DAYS + 14))).toBeNull();
  expect(notesSoFar(d, dateOf(400))).toHaveLength(1);
});

describe("what comes by itself", () => {
  const parts = (d: Data) => gladeOf(d).areas.length - 1;
  const all = ["glade", "pond", "orchard", "hilltop", "stream"];
  const ledger = (n: number) =>
    // Evenings long ago, so that the next one is number n + 1.
    Array.from({ length: n }, (_, i) =>
      put("ledger", {
        ...stamped(`jg:${dateOf(-90 - i)}`),
        kind: "journal" as const,
        amount: 0,
        journalDate: dateOf(-90 - i),
      }),
    );

  test("a path opens on the 14th evening, and there is always another gift to come", () => {
    expect(parts(evenings(13))).toBe(0);
    expect(parts(evenings(14))).toBe(1);
    for (const n of [74, 89, 104]) {
      const before = applyChanges(emptyData(), [
        ...ledger(n),
        patchMain(emptyData(), "glade", { areas: all, roomsRewarded: [] }, EVENING),
        ...[14, 30, 45, 60, 75, 90]
          .filter((at) => at <= n)
          .map((at) =>
            put("ledger", {
              ...stamped(`jm:${at}`),
              kind: "journalMilestone" as const,
              amount: 0,
              journalDate: TUE,
            }),
          ),
      ]);
      const summary = rewardSummary(before, apply(before, reflect(0)));
      expect(summary).toMatchObject({ evenings: n + 1, parts: [], flowers: [expect.any(String)] });
      expect(summary.birds).toBe(false);
    }
  });

  test("a better room and a promised evening on one day both bring something", () => {
    const start = applyChanges(evenings(29), [rate("kitchen", 0, 2)]);
    for (const [areas, paths, flowers] of [
      [["glade", "pond"], 2, 0],
      [["glade", "pond", "orchard", "hilltop"], 1, 1],
      [all, 0, 2],
    ] as const) {
      const before = applyChanges(start, [
        patchMain(start, "glade", { areas: [...areas], flowers: [] }, evening(28)),
        // An empty tin, so that every flower here is a gift.
        put("ledger", { ...start.ledger.welcome!, id: "sp:1:x", kind: "spend", amount: -20 }),
      ]);
      const after = apply(
        before,
        () => [rate("kitchen", 29, 3)],
        (d) => rewardRoomBetter(d, evening(29)),
        reflect(29),
      );
      const summary = rewardSummary(before, after);
      expect([summary.parts.length, summary.flowers.length]).toEqual([paths, flowers]);
      expect(summary.evenings).toBe(30);
    }
  });

  test("with everything in bloom, a gift is the small birds, and then two quiet weeks more", () => {
    const flowers = ["poppies", "heather", "primroses", "bluebells"].map((kind, i) => ({
      kind,
      plantedOn: dateOf(-i),
      until: dateOf(14 - i),
    }));
    const before = applyChanges(emptyData(), [
      rate("hall", -3, 1),
      rate("hall", 0, 2),
      patchMain(emptyData(), "glade", { areas: all, flowers }, EVENING),
    ]);
    const after = apply(before, (d) => rewardRoomBetter(d, EVENING));
    // Nothing is announced that was there already.
    expect(rewardSummary(before, after)).toMatchObject({ flowers: [], birds: true });
    expect(gladeView(after, TUE)).toMatchObject({ birds: dateOf(7), flowers });
    const again = apply(
      after,
      () => [rate("hall", 1, 3)],
      (d) => rewardRoomBetter(d, evening(1)),
    );
    expect(rewardSummary(after, again)).toMatchObject({ parts: [], flowers: [], birds: false });
    const { flowers: out } = gladeView(again, dateOf(1));
    expect(out).toHaveLength(4);
    expect(out.find((f) => f.kind === "bluebells")?.until).toBe(dateOf(15));
  });
});

test("a second present is told from the first, whatever the first answer was", () => {
  let d = evenings(3);
  const { visitorId } = here(d, 2)[0]!;
  const offer = (day: number, thingId: string, kind: "gives" | "asks" = "gives"): Visit => ({
    ...stamped(`${dateOf(day)}:${visitorId}`, evening(day)),
    journalDate: dateOf(day),
    visitorId,
    chapter: 2,
    line: day,
    offer: { kind, thingId },
    offerResult: null,
    seenAt: null,
  });
  const next = (visit: Visit) => {
    d = applyChanges(d, [put("visits", visit)]);
    return openOffer(d, visit)?.before;
  };
  expect(next(offer(10, "kite"))).toBe(0);
  // Nobody came to hear that one, so it was never made.
  expect(next(offer(20, "stool"))).toBe(0);
  d = applyChanges(d, respondToOffer(d, `${dateOf(20)}:${visitorId}`, "decline", evening(20)));
  expect(next(offer(27, "basket", "asks"))).toBe(1);
  expect(next(offer(30, "teapot"))).toBe(1);
  d = applyChanges(d, respondToOffer(d, `${dateOf(30)}:${visitorId}`, "accept", evening(30)));
  expect(next(offer(40, "umbrella"))).toBe(2);
});

describe("odd devices and odd data", () => {
  test("a flight west, where the date comes round again, takes nothing away", () => {
    // They looked back and planted on the evening of day 30, and landed where it is still day 29.
    let d = apply(evenings(12), reflect(30), (x) => plantFlowers(x, "poppies", evening(30)));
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

  test("two devices joining up: the evenings add up, and four are here at most", () => {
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
    const all = VISITOR_NAMES.map((n) =>
      put("visits", { ...here(later, 4)[0]!, id: `other:${n}`, visitorId: n }),
    );
    expect(here(applyChanges(later, all), 4)).toHaveLength(4);
  });
});

describe("what seeds become", () => {
  test("nothing happens without the seeds, and the balance stays at zero or more", () => {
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

  test("flowers bloom for two weeks, one patch of each kind", () => {
    const start = evenings(12);
    let d = apply(start, (x) => plantFlowers(x, "bluebells", evening(11)));
    expect(plantFlowers(d, "bluebells", evening(11))).toEqual([]);
    d = apply(d, (x) => plantFlowers(x, "poppies", evening(12)));
    expect(seedBalance(start) - seedBalance(d)).toBe(2 * PRICES.flowers);
    d = applyChanges(d, [
      put("ledger", { ...start.ledger.welcome!, id: "pd:x", kind: "practice", amount: 5 }),
    ]);
    expect(seedChoices(d, dateOf(12)).flowers).toEqual(["primroses", "heather"]);
    expect(gladeView(d, dateOf(25)).flowers.map((f) => f.kind)).toEqual(["bluebells", "poppies"]);
    expect(gladeView(d, dateOf(26)).flowers.map((f) => f.kind)).toEqual(["poppies"]);
    expect(seedChoices(d, dateOf(27)).flowers).toHaveLength(4);
  });

  test("the small birds come by for a week, and can be called again after it", () => {
    const d = apply(evenings(6), (x) => feedBirds(x, evening(5)));
    expect(feedBirds(d, evening(6))).toEqual([]);
    expect(gladeView(d, dateOf(12)).birds).toBe(dateOf(12));
    expect(gladeView(d, dateOf(13)).birds).toBeNull();
    expect(seedChoices(d, dateOf(13)).birds).toBe(true);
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

  test("many better days at once each bring something, once", () => {
    const ratings = [1, 2, 3, 4, 5].flatMap((use, i) => [rate("a", i, use), rate("b", i, use)]);
    const d = apply(applyChanges(emptyData(), ratings), (x) => rewardRoomBetter(x, evening(5)));
    expect(opened(d)).toBe(4);
    expect(gladeView(d, dateOf(5)).flowers).toHaveLength(4);
    expect(rewardRoomBetter(d, evening(5))).toEqual([]);
  });
});

test("the summary says what one evening brought", () => {
  const before = evenings(13);
  const after = apply(before, reflect(13));
  expect(rewardSummary(before, after)).toEqual({
    springFilled: true,
    visitors: here(after, 13).map((v) => v.visitorId),
    evenings: 14,
    parts: ["pond"],
    flowers: [],
    birds: false,
  });
  expect(rewardSummary(after, after)).toEqual({
    springFilled: false,
    visitors: [],
    evenings: null,
    parts: [],
    flowers: [],
    birds: false,
  });
});
