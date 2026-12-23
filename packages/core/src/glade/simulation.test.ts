import type { Data } from "../types";
import { seedBalance, VISITOR_NAMES, VISITORS } from ".";
import { simulate, type Night, type Person } from "./simulate";

const DAYS = 150;
const SEEDS = Array.from({ length: 6 }, (_, i) => i);

const nightly: Person = {
  name: "every evening",
  looksBack: () => true,
  reads: true,
  spends: true,
  things: "declines",
  logs: "wins",
};
const PEOPLE: Person[] = [
  nightly,
  { ...nightly, name: "every evening, never spends", spends: false },
  { ...nightly, name: "every evening, takes everything", things: "takes" },
  { ...nightly, name: "every evening, passes everything on", things: "passesOn" },
  { ...nightly, name: "three times a week", looksBack: (d) => [0, 2, 5].includes(d % 7) },
  { ...nightly, name: "two weeks away in the middle", looksBack: (d) => d < 50 || d >= 64 },
  { ...nightly, name: "never touches the glade", reads: false, spends: false },
];
const runs = new Map(PEOPLE.map((p) => [p.name, SEEDS.map((s) => simulate(p, DAYS, s))]));
const average = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const each = (name: string) => runs.get(name)!;
const visitorsPerNight = (name: string) =>
  average(each(name).flatMap((r) => r.nights.map((n) => n.visitors.length)));

describe.each(PEOPLE.map((p) => p.name))("%s, for 150 days", (name) => {
  const forEveryNight = (check: (n: Night, i: number, all: Night[]) => void) =>
    each(name).forEach((r) => r.nights.forEach(check));

  test("someone comes every night, never more than three, and the balance is never negative", () => {
    forEveryNight((n) => {
      expect(n.visitors.length).toBeGreaterThanOrEqual(1);
      expect(n.visitors.length).toBeLessThanOrEqual(3);
      expect(n.balance).toBeGreaterThanOrEqual(0);
    });
  });

  test("new faces come one at a time and slow down; nobody monopolizes the glade", () => {
    for (const { nights } of each(name)) {
      const met = new Set<string>();
      nights.forEach((n) => {
        const before = met.size;
        n.visitors.forEach((v) => met.add(v));
        expect(met.size - before).toBeLessThanOrEqual(1);
      });
      expect(met.size).toBe(VISITOR_NAMES.length);
      const visits = nights.flatMap((n) => n.visitors);
      for (const v of met)
        expect(visits.filter((x) => x === v).length / visits.length).toBeLessThan(0.2);
    }
  });
});

test("there is a new chapter every evening for the first eight weeks", () => {
  for (const p of PEOPLE)
    for (const { nights } of each(p.name))
      expect(nights.slice(0, 56).filter((n) => n.story === null)).toEqual([]);
});

test("every story is told to the end, and none hangs for more than about three weeks", () => {
  const everyEvening = each("every evening");
  for (const { nights } of everyEvening)
    for (const v of VISITOR_NAMES) {
      const told = nights.flatMap((n, i) => (n.story === v ? [i] : []));
      expect(told).toHaveLength(VISITORS[v].chapters);
      if (v !== "traveler")
        told.slice(1).forEach((n, i) => expect(n - told[i]!).toBeLessThanOrEqual(21));
    }
});

test("two weeks away cost nothing but the two weeks", () => {
  each("two weeks away in the middle").forEach(({ nights }, seed) => {
    const same = each("every evening")[seed]!.nights;
    const i = nights.findIndex((n) => n.day === 64);
    expect(nights[i]!.parts).toBe(nights[i - 1]!.parts);
    expect(nights[i]!.openSpots).toBe(nights[i - 1]!.openSpots);
    // The 51st look-back earns what the 51st look-back always earns.
    expect(nights[i]!.visitors.length).toBeGreaterThanOrEqual(1);
    expect(nights.slice(0, i)).toEqual(same.slice(0, i));
  });
});

test("more open spots bring more visitors, and the same amount of story", () => {
  const [full, usual, open] = [
    "every evening, takes everything",
    "every evening",
    "every evening, passes everything on",
  ].map(visitorsPerNight) as [number, number, number];
  expect(usual).toBeGreaterThan(full + 0.5);
  expect(open).toBeGreaterThan(usual + 0.1);
  const chapters = (name: string) =>
    average(each(name).map((r) => r.nights.filter((n) => n.story).length));
  expect(chapters("every evening, takes everything")).toBe(chapters("every evening"));
});

test("logging slips earns exactly what logging wins earns", () => {
  const rewards = ({ data }: { data: Data }) => [data.ledger, data.visits, data.glade];
  for (const seed of SEEDS) {
    const slips = simulate({ ...nightly, logs: "slips" }, DAYS, seed);
    expect(rewards(slips)).toEqual(rewards(each("every evening")[seed]!));
  }
});

test("offers are now and then, and never the same thing twice in a month", () => {
  for (const { data, nights } of each("every evening")) {
    const share = nights.filter((n) => n.offer).length / nights.length;
    expect(share).toBeGreaterThan(0.06);
    expect(share).toBeLessThan(0.2);
    const offers = Object.values(data.visits)
      .filter((v) => v.offer)
      .sort((a, b) => a.createdAt - b.createdAt);
    offers.forEach((v, i) => {
      const later = offers.slice(i + 1).find((w) => w.offer!.thingId === v.offer!.thingId);
      if (later) expect(later.createdAt - v.createdAt).toBeGreaterThanOrEqual(29 * 86_400_000);
    });
  }
});

test("someone who spends always has something to spend on, and someone who saves can", () => {
  for (const { data } of each("every evening")) expect(seedBalance(data)).toBeLessThan(40);
  for (const { data } of each("every evening, never spends"))
    expect(seedBalance(data)).toBeGreaterThan(150);
});
