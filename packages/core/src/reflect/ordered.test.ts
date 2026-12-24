import { applyChanges, emptyData, put } from "../data";
import { whenItComesIn } from "../insights/selectors";
import { suggestRoadmapChange } from "../roadmap/habits";
import { shareIdeas } from "../share";
import { addDays } from "../time";
import type { Change, Data, PauseRecord, Profile, Reflection, SortSession } from "../types";
import {
  blankDay,
  dayToRead,
  draftReflection,
  mayHaveArrived,
  onlyStarted,
  saveReflection,
} from ".";
import { isOrdered, somethingCameIn } from "./ordered";

const DAY = "2027-01-05";
const evening = (date: string) => new Date(`${date}T20:00:00`).getTime();
const stamps = { createdAt: 1, updatedAt: 1 };
const data = (...changes: Change[]) => applyChanges(emptyData(), changes);
const bought = (id: string, journalDate = DAY, patch: Partial<PauseRecord> = {}) =>
  put("pauses", {
    ...{
      id,
      createdAt: evening(journalDate),
      updatedAt: 1,
      journalDate,
      item: id,
      beliefs: [],
      answers: {},
    },
    ...{ outcome: "took", waitResult: null, route: "bought", place: "online", ...patch },
  } as PauseRecord);
const save = (d: Data, date: string, patch: Partial<Reflection> = {}) =>
  applyChanges(
    d,
    saveReflection(d, { ...draftReflection(d, date, evening(date)), ...patch }, evening(date)),
  );

test("something from an online store is ordered that evening, and comes in on the day it came", () => {
  const later = addDays(DAY, 3);
  const first = save(data(bought("Waffle maker")), DAY);
  const evening1 = dayToRead(first, DAY)!;
  expect(evening1.cameIn.map((thing) => isOrdered(first, thing))).toEqual([true]);
  expect(somethingCameIn(first, evening1)).toBe(false);

  const arrived = mayHaveArrived(first, blankDay(later));
  const d = save(first, later, { arrived });
  const day = dayToRead(d, later)!;
  expect([day.cameIn, day.arrived]).toEqual([[], [{ id: "Waffle maker", what: "Waffle maker" }]]);
  expect(somethingCameIn(d, day)).toBe(true);
  // From a store, or on a line of their own, it came in that day.
  const shop = save(data(bought("Mug", DAY, { place: "shop" })), DAY);
  expect(somethingCameIn(shop, shop.reflections[DAY]!)).toBe(true);
  // Without a word about where, nobody knows.
  const somewhere = save(data(bought("Rug", DAY, { placeSkipped: true })), DAY);
  expect(somethingCameIn(somewhere, somewhere.reflections[DAY]!)).toBe(true);
});

test("what they ordered counts once in Patterns, on the day it tempted them", () => {
  const days = Array.from({ length: 21 }, (_, i) => addDays(DAY, -i));
  const buys = data(...days.map((date) => bought(`b${date}`, date)));
  const noted = days.reduce((d, date) => save(d, date), buys);
  const temptedDays = (d: Data, today: string) => {
    const { weekday } = whenItComesIn(d, today);
    return "known" in weekday ? weekday.known : weekday;
  };
  expect(temptedDays(noted, DAY)).toBe(days.length);
  // The day it came is no day on which something tempted them.
  const came = addDays(DAY, 1);
  const after = save(noted, came, { arrived: mayHaveArrived(noted, blankDay(came)) });
  expect(after.reflections[came]!.arrived).toHaveLength(3);
  expect(temptedDays(after, came)).toBe(days.length);
});

test("nothing says that it came in before it did", () => {
  const days = [0, 1, 2, 3, 4].map((i) => addDays(DAY, -i));
  const profile = {
    ...{ id: "main", ...stamps, audience: "me", onrampDoneAt: 1 },
    ...{ roadmap: ["reflect", "sort", "pause", "place", "safe"], settledHabits: [] },
  } as unknown as Profile;
  const life = (place: PauseRecord["place"]) =>
    days.reduce(
      (d, date) => save(d, date),
      data(put("profile", profile), ...days.map((date) => bought(`b${date}`, date, { place }))),
    );
  expect(suggestRoadmapChange(life("shop"), DAY)).toEqual({ habit: "pause", reason: "cameIn" });
  expect(suggestRoadmapChange(life("online"), DAY)?.reason).not.toBe("cameIn");
  const cameIn = (d: Data) => shareIdeas(d, DAY).find(({ id }) => id === "cameIn")?.happened;
  expect([cameIn(life("shop")), cameIn(life("online"))]).toEqual([true, false]);
});

test("a sort that was stopped before anything was put anywhere was only started on", () => {
  const sort = (patch: Partial<SortSession>) =>
    onlyStarted({ piles: undefined, counts: null, actualSeconds: 90, ...patch } as SortSession);
  expect(sort({ leaveAlone: "tooMuch" })).toBe(true);
  expect(sort({ actualSeconds: 20 })).toBe(true);
  expect(sort({})).toBe(false);
  expect(sort({ leaveAlone: "tooMuch", piles: ["keep"] })).toBe(false);
});
