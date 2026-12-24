import { applyChanges, emptyData, put } from "../data";
import { addDays } from "../time";
import type {
  Change,
  Collections,
  Data,
  Letter,
  MaybeBox,
  PauseRecord,
  Reflection,
  Room,
  SortSession,
} from "../types";
import { blankDay, dayToRead, draftReflection, saveReflection, saysSort, sortsOn } from "./day";
import { notesOn } from "./notes";
import type { DayNote } from "./notes";
import { dayBefore, isPlainDay, leftThere, takeOutLines } from "./pages";
import type { OwnLine } from "./pages";

const DAY = "2027-01-05";
const NOON = new Date("2027-01-05T12:00:00").getTime();
const EVENING = new Date("2027-01-05T20:00:00").getTime();
const LATER = EVENING + 7 * 86_400_000;
const stamps = { createdAt: NOON, updatedAt: NOON };

const data = (...changes: Change[]) => applyChanges(emptyData(), changes);
const doc = <C extends keyof Collections>(collection: C, value: object) =>
  put(collection, { ...stamps, journalDate: DAY, ...value } as Collections[C]);
const pause = (patch: Partial<PauseRecord>) =>
  doc("pauses", {
    id: "p",
    item: "Lamp",
    outcome: "left",
    waitResult: null,
    beliefs: [],
    ...patch,
  });
const sort = (patch: Partial<SortSession> = {}) =>
  doc("sorts", {
    ...{ id: "s", area: "Hall shelf", actualSeconds: 600, counts: null, piles: ["keep"] },
    ...{ beliefs: [], hardest: "", easier: "", letGoPlan: null, maybeBoxId: null, ...patch },
  });
const box = (patch: Partial<MaybeBox> = {}) =>
  doc("maybeBoxes", { id: "b", label: "Cables", sortId: null, revisitedAt: null, ...patch });
const room = (doneAt: number | null = null) =>
  doc("rooms", {
    ...{ id: "k", name: "Kitchen", kind: "kitchen", purpose: "", order: 0, archived: false },
    steps: [{ id: "st", text: "Clear the table.", safety: false, doneAt }],
  } satisfies Omit<Room, "createdAt" | "updatedAt">);
const rating = (id: string, use: number, journalDate = DAY) =>
  doc("roomRatings", { id, roomId: "k", journalDate, use, note: "" });
const safety = (patch: object) => doc("safety", { id: "main", answers: {}, fixedAt: {}, ...patch });
const letter = (patch: Partial<Letter>) =>
  safety({
    letters: [{ from: "city", day: null, about: "", savedAt: NOON - 9 * 86_400_000, done: [] }].map(
      (it) => ({ ...it, ...patch }),
    ),
  });
const leaves = { way: "donate", when: DAY, done: true, leftOn: DAY } as const;

/** One of everything the app knows of a day. A new kind of line has no place here until it is in. */
const notes: Record<DayNote["kind"], Change[]> = {
  memory: [doc("memories", { id: "m", item: "Mom’s pan", sentence: "Soup.", photoId: null })],
  waited: [pause({ outcome: "waiting", waitUntil: addDays(DAY, 1) })],
  trip: [pause({ item: "", practiceTrip: true })],
  box: [box({ journalDate: "2026-12-01", revisitedAt: NOON, outcome: "waitMore" })],
  boxMade: [box()],
  decided: [sort({ firstTry: true, piles: undefined })],
  checkIn: [doc("checkIns", { id: "c", answers: {}, note: "" })],
  roomStep: [room(NOON)],
  roomRated: [room(), rating("r", 2)],
  roomBetter: [room(), rating("r1", 2, "2026-12-01"), rating("r2", 4)],
  step: [
    safety({
      answers: { exits: "problem" },
      stepsDone: { exits: [{ text: "Open your front door.", doneAt: NOON }] },
    }),
  ],
  right: [safety({ answers: { stove: "ok" }, fixedAt: { stove: NOON } })],
  letterCame: [letter({ savedAt: NOON })],
  letterStep: [letter({ done: [{ step: "call", doneAt: NOON }] })],
  visit: [letter({ day: DAY })],
  letterSettled: [letter({ settledAt: NOON })],
};
const rest: Record<string, Change[]> = {
  "a sort": [sort()],
  "a sort they started on": [sort({ actualSeconds: 20, piles: undefined, leaveAlone: "tooMuch" })],
  "a pile that left": [sort({ piles: ["letGo"], letGoPlan: leaves })],
  "a box that left": [
    box({ journalDate: "2026-12-01", revisitedAt: NOON, outcome: "letGo", letGoPlan: leaves }),
  ],
  "something they left there": [pause({ outcome: "left" })],
  "something that came home": [pause({ outcome: "took", route: "gift", place: "home" })],
  "something they ordered": [pause({ outcome: "took", route: "bought", place: "online" })],
};

/** Every line of the day, as its page has them. */
function linesOn(d: Data, day: Omit<Reflection, "createdAt" | "updatedAt">): OwnLine[] {
  const { known, others } = leftThere(d, day);
  return [
    ...day.cameIn.map(({ id }) => ({ in: "cameIn", id }) as const),
    ...day.wentOut.map(({ id }) => ({ in: "wentOut", id }) as const),
    ...(day.arrived ?? []).map(({ id }) => ({ in: "arrived", id }) as const),
    ...notesOn(d, day).map(({ key }) => ({ in: "note", id: key }) as const),
    ...sortsOn(d, day.id)
      .filter((s) => saysSort(day, s))
      .map(({ id }) => ({ in: "sorted", id }) as const),
    ...(known.length + others ? [{ in: "leftThere" } as const] : []),
  ];
}

describe("whatever they told the app about a day has a line on it, and one that can be taken out", () => {
  test.each([...Object.entries(notes), ...Object.entries(rest)])("%s", (kind, changes) => {
    for (const shortLookBack of [true, false]) {
      const d = applyChanges(data(doc("settings", { id: "main", shortLookBack })), changes);
      const draft = draftReflection(d, DAY, EVENING);
      expect(linesOn(d, draft)).toHaveLength(1);
      if (kind in notes) expect(notesOn(d, draft).map((n) => n.kind)).toEqual([kind]);

      const saved = applyChanges(d, saveReflection(d, draft, EVENING));
      const day = dayToRead(saved, DAY)!;
      expect(linesOn(saved, day)).toEqual(linesOn(d, draft));
      expect(isPlainDay(saved, day)).toBe(false);

      const before = dayBefore(saved, DAY)!;
      const out = applyChanges(saved, takeOutLines(saved, before, linesOn(saved, day), LATER));
      const without = dayToRead(out, DAY)!;
      // What didn't leave after all was still sorted, or looked into, and says so.
      expect(linesOn(out, without).map((line) => line.in)).toEqual(
        kind === "a pile that left" ? ["sorted"] : kind === "a box that left" ? ["note"] : [],
      );
      // The page doesn't claim that nothing came in or went out, either.
      expect(isPlainDay(out, without)).toBe(false);
      const back = applyChanges(out, takeOutLines(out, before, [], LATER));
      expect(linesOn(back, dayToRead(back, DAY)!)).toEqual(linesOn(saved, day));
    }
  });
});

test("what was done on another day isn't on this one", () => {
  for (const changes of [...Object.values(notes), ...Object.values(rest)])
    for (const by of [-1, 1])
      expect(linesOn(data(...changes), blankDay(addDays(DAY, by)))).toEqual([]);
});

test("a letter that was settled before its day has no visit on it", () => {
  const d = data(letter({ day: DAY, settledAt: NOON - 2 * 86_400_000 }));
  expect(notesOn(d, blankDay(DAY))).toEqual([]);
});

test("a room's step that is on the safety list too is said once", () => {
  const text = "Clear the table.";
  const d = data(
    room(NOON),
    safety({ answers: { exits: "problem" }, stepsDone: { exits: [{ text, doneAt: NOON }] } }),
  );
  expect(notesOn(d, blankDay(DAY)).map((n) => n.kind)).toEqual(["step"]);
});
