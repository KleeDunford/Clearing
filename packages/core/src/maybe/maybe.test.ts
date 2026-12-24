import { applyChanges, emptyData, patchMain } from "../data";
import { leavingToAsk, newSortDraft, saveSort, sortNext, stillLeaving } from "../sort";
import { DAY_MS } from "../time";
import {
  canAskOn,
  closedMaybeBoxes,
  createMaybeBox,
  deleteMaybeBox,
  dayBeforeLetter,
  dueMaybeBoxes,
  keepMaybeLook,
  maybeAnswer,
  maybeDayFor,
  maybeLookAt,
  maybeNotToday,
  openMaybeBoxes,
  revisitMaybeBox,
  sayNeeded,
  undoMaybeNotToday,
} from ".";
import type { MaybeLook } from ".";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const box = createMaybeBox(emptyData(), { id: "b", label: " Cables " }, NOW);
const data = applyChanges(emptyData(), box);

test("a box comes up in about a month, or on the day they picked", () => {
  expect(data.maybeBoxes["b"]).toMatchObject({ label: "Cables", revisitOn: "2027-02-04" });
  expect(dueMaybeBoxes(data, "2027-02-03")).toEqual([]);
  expect(dueMaybeBoxes(data, "2027-02-04")).toHaveLength(1);
  const sooner = createMaybeBox(emptyData(), { id: "c", label: "", revisitOn: "2027-01-12" }, NOW);
  expect(sooner[0]?.value).toMatchObject({ revisitOn: "2027-01-12" });
});

test("waiting longer brings it back later; deciding closes it", () => {
  const then = NOW + 30 * DAY_MS;
  let d = applyChanges(data, revisitMaybeBox(data, "b", { needed: false, next: "waitMore" }, then));
  expect(openMaybeBoxes(d)[0]).toMatchObject({ revisitOn: "2027-03-06", neededAnything: false });
  expect(dueMaybeBoxes(d, "2027-02-04")).toEqual([]);

  d = applyChanges(
    d,
    revisitMaybeBox(d, "b", { needed: true, next: "keptSome", note: "The tape" }, then),
  );
  expect(openMaybeBoxes(d)).toEqual([]);
  expect(closedMaybeBoxes(d)[0]).toMatchObject({ outcome: "keptSome", note: "The tape" });
  expect(revisitMaybeBox(d, "nothing", { needed: false, next: "letGo" }, then)).toEqual([]);
});

test('"not today" puts a box off until tomorrow, and the date on the box stays', () => {
  const due = NOW + 30 * DAY_MS;
  expect(maybeNotToday(data, "b", NOW)).toEqual([]);
  const off = applyChanges(data, maybeNotToday(data, "b", due));
  expect(dueMaybeBoxes(off, "2027-02-04")).toEqual([]);
  expect(dueMaybeBoxes(off, "2027-02-05")).toMatchObject([{ revisitOn: "2027-02-04" }]);
  expect(openMaybeBoxes(off)).toHaveLength(1);
  const back = applyChanges(off, undoMaybeNotToday(off, data.maybeBoxes["b"]!, due));
  expect(dueMaybeBoxes(back, "2027-02-04")).toHaveLength(1);
});

test("a box they let go leaves like a let-go pile, and is asked about until it has", () => {
  const then = NOW + 30 * DAY_MS;
  const plan = { way: "donate", when: "2027-02-05" } as const;
  const answer = { needed: false, next: "letGo", plan } as const;
  const going = applyChanges(data, revisitMaybeBox(data, "b", answer, then));
  expect(going.maybeBoxes["b"]).toMatchObject({
    outcome: "letGo",
    letGoPlan: { ...plan, done: false },
  });
  const asked = (d: typeof data, now: number) => leavingToAsk(d, now).map((l) => l.name);
  expect(asked(going, then)).toEqual([]);
  expect(asked(going, then + 2 * DAY_MS)).toEqual(["Cables"]);
  // Another answer to the same look takes the plan away.
  const kept = applyChanges(
    going,
    revisitMaybeBox(going, "b", { ...answer, next: "keptSome" }, then),
  );
  expect(kept.maybeBoxes["b"]!.letGoPlan).toBeNull();
});

test("a box they once used something from is never called one they needed nothing from", () => {
  const look = (d: typeof data, day: number, needed: boolean, next: "letGo" | "waitMore") =>
    applyChanges(d, revisitMaybeBox(d, "b", { needed, next }, NOW + day * DAY_MS));
  const used = look(look(data, 30, true, "waitMore"), 60, false, "letGo");
  expect(used.maybeBoxes["b"]).toMatchObject({ neededAnything: true, outcome: "letGo" });
  const unused = look(look(data, 30, false, "waitMore"), 60, false, "letGo");
  expect(unused.maybeBoxes["b"]).toMatchObject({ neededAnything: false });
  // A slip of the finger can be put right.
  expect(look(look(data, 30, true, "letGo"), 30, false, "letGo").maybeBoxes["b"]).toMatchObject({
    neededAnything: false,
  });
});

test("a day to be asked on is a real day, after today", () => {
  const days = [null, "", "2027-02-31", "2027-01-04", "2027-01-05", "2027-01-06"];
  expect(days.filter((d) => canAskOn(d, "2027-01-05"))).toEqual(["2027-01-06"]);
});

test("renaming a box keeps everything else about it", () => {
  const answered = applyChanges(
    data,
    revisitMaybeBox(data, "b", { needed: false, next: "letGo" }, NOW),
  );
  const [change] = createMaybeBox(answered, { id: "b", label: "Leads" }, NOW + DAY_MS);
  expect(change?.value).toMatchObject({ label: "Leads", createdAt: NOW, outcome: "letGo" });
  const input = { id: "c", label: "Mugs", where: "Hall", revisitOn: "2027-06-01", sortId: "s" };
  const picked = applyChanges(emptyData(), createMaybeBox(emptyData(), input, NOW));
  const [renamed] = createMaybeBox(picked, { id: "c", label: "Cups" }, NOW);
  expect(renamed?.value).toMatchObject({ ...input, label: "Cups" });
});

test("a box made by mistake can be taken out, and what it earned stays", () => {
  const draft = newSortDraft(emptyData(), NOW, "x");
  const maybe = { label: "Mugs", where: "", revisitOn: "2027-02-04" };
  const sorted = applyChanges(
    emptyData(),
    saveSort(emptyData(), { ...draft, predicted: 4, piles: ["maybe"], maybe, boxed: true }, NOW),
  );
  const [made] = openMaybeBoxes(sorted);
  const without = applyChanges(sorted, deleteMaybeBox(sorted, made!.id));
  expect(openMaybeBoxes(without)).toEqual([]);
  expect(without.sorts).toEqual(sorted.sorts);
  expect(without.ledger).toEqual(sorted.ledger);
  expect(deleteMaybeBox(without, made!.id)).toEqual([]);
});

test("a look that was begun is kept for its own box, and goes with it", () => {
  const two = applyChanges(data, createMaybeBox(data, { id: "c", label: "Mugs" }, NOW));
  const look: MaybeLook = {
    step: "next",
    needed: true,
    next: null,
    until: "2027-03-06",
    note: "T",
  };
  const keep = (d: typeof data, id: string, kept: MaybeLook | null) =>
    applyChanges(d, keepMaybeLook(d, id, kept, NOW));
  const both = keep(keep(two, "b", look), "c", { ...look, note: "The tape" });
  expect(maybeLookAt(both, "b")).toEqual(look);
  expect(maybeLookAt(both, "c")?.note).toBe("The tape");
  const one = keep(both, "b", null);
  expect([maybeLookAt(one, "b"), maybeLookAt(one, "c")?.note]).toEqual([null, "The tape"]);
  expect(keep(one, "c", null).drafts.maybe).toBeUndefined();
  // The box was taken out: nothing of it stays behind.
  const without = applyChanges(both, deleteMaybeBox(both, "c"));
  expect(maybeLookAt(keep(without, "b", look), "c")).toBeNull();
});

test("with a letter about their home, a box comes up the day before the day in it", () => {
  const TODAY = "2027-01-05";
  const withLetter = (letter: object) =>
    applyChanges(emptyData(), [
      patchMain(emptyData(), "safety", { letters: [letter] } as object, NOW),
    ]);
  const letter = withLetter({ day: "2027-01-29" });
  expect(maybeDayFor(letter, TODAY)).toBe("2027-01-28");
  const draft = newSortDraft(letter, NOW, "x");
  const sorted = { ...draft, trail: ["area", "piles"], piles: ["maybe"], area: "Shelf" } as const;
  const named = sortNext({ ...sorted, trail: [...sorted.trail], piles: [...sorted.piles] }, NOW);
  expect(named.maybe).toMatchObject({ revisitOn: "2027-01-28" });
  // Tomorrow, already behind them, further off than a month, or none at all.
  for (const other of [
    { day: "2027-01-06" },
    { day: "2027-01-02" },
    { day: "2027-03-20" },
    { day: null },
    { day: "2027-01-29", settledAt: 1 },
  ]) {
    expect(dayBeforeLetter(withLetter(other), TODAY)).toBeNull();
    expect(maybeDayFor(withLetter(other), TODAY)).toBe("2027-02-04");
  }
});

test("some of it kept: the rest goes with a plan, waits, or there is none", () => {
  const then = NOW + 30 * DAY_MS;
  const plan = { way: "donate", when: "2027-02-05" } as const;
  const look: MaybeLook = {
    step: "rest",
    needed: true,
    next: "keptSome",
    until: "2027-03-06",
    note: "Lisbon",
    plan,
  };
  expect(maybeAnswer(look)).toBeNull();
  const after = (rest: MaybeLook["rest"]) =>
    applyChanges(data, revisitMaybeBox(data, "b", maybeAnswer({ ...look, rest })!, then));
  const goes = after("letGo");
  expect(goes.maybeBoxes.b).toMatchObject({ outcome: "letGo", tookOut: true, note: "Lisbon" });
  expect(stillLeaving(goes)).toHaveLength(1);
  const waits = after("waitMore");
  expect(waits.maybeBoxes.b).toMatchObject({ tookOut: true, revisitOn: "2027-03-06" });
  expect(openMaybeBoxes(waits)).toHaveLength(1);
  const all = after("keptSome").maybeBoxes.b!;
  expect(all).toMatchObject({ outcome: "keptSome" });
  expect(all.tookOut).toBeUndefined();
  // What was taken out at one look says nothing about the next one.
  const later = revisitMaybeBox(waits, "b", { needed: false, next: "letGo" }, then + DAY_MS);
  expect(applyChanges(waits, later).maybeBoxes.b!.tookOut).toBeUndefined();
});

test("the same answer given on Today takes nothing back of what they had said", () => {
  const said = applyChanges(data, sayNeeded(data, "b", false, NOW));
  expect(maybeLookAt(said, "b")).toMatchObject({ step: "next", needed: false, next: null });
  const further = {
    ...maybeLookAt(said, "b")!,
    step: "plan",
    next: "letGo",
    note: "Dust",
  } as const;
  const kept = applyChanges(said, keepMaybeLook(said, "b", further, NOW));
  expect(sayNeeded(kept, "b", false, NOW)).toEqual([]);
  const other = applyChanges(kept, sayNeeded(kept, "b", true, NOW));
  expect(maybeLookAt(other, "b")).toMatchObject({ step: "next", needed: true, note: "Dust" });
  expect(sayNeeded(data, "gone", true, NOW)).toEqual([]);
});
