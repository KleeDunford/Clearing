import { applyChanges, emptyData, keepDraft, list, put } from "../data";
import { addRoom } from "../rooms";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "../time";
import type { Data, Ms, SortCategory, SortSession } from "../types";
import {
  answerLeaving,
  canContinueSort,
  howItWent,
  isCounting,
  leavePlaceAlone,
  LONGEST_STRETCH,
  markPlace,
  NEW_TIMER,
  newSortDraft,
  offersAnother,
  pilesSaid,
  putDownSort,
  restsFromRoom,
  restsFromSorting,
  saveSort,
  sortBack,
  sortedFor,
  sortMinutes,
  sortNext,
  sortNotice,
  sortOpen,
  sortProgress,
  sortResume,
  sortSkip,
  sortStep,
  sortSteps,
  sortStop,
  startedPlaces,
  startTimer,
  stillLeaving,
  stopTimer,
  suggestSession,
  UNTIL_I_STOP,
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
const save = (data: Data, draft: SortDraft, now: Ms) =>
  applyChanges(data, saveSort(data, draft, now));

/* ------------------------------------------------------------------- the flow */

test("where the piles go comes before how it was, and skipping that skips nothing else", () => {
  let d = start();
  expect(sortStep(d)).toBe("area");
  d = sortNext(d, NOW);
  d = sortNext({ ...d, predicted: 6 }, NOW);
  expect(sortStep(d)).toBe("sorting");
  d = sortNext(d, NOW + 3 * MINUTE_MS);
  expect(sortStep(d)).toBe("piles");
  d = sortNext(d, NOW + 3 * MINUTE_MS);
  expect(sortStep(d)).toBe("after");
  d = sortSkip({ ...d, peak: 4, end: 2 }, NOW + 4 * MINUTE_MS);
  expect(sortStep(d)).toBe("done");
  const [session] = saveSort(emptyData(), d, NOW + 9 * MINUTE_MS);
  expect(session?.value).toMatchObject({
    actualSeconds: 180,
    letGoPlan: null,
    peak: 4,
    end: 2,
    unfinished: false,
  });
});

test("a sort starts at a bit of everything, and the first one in their first room", () => {
  const kitchen = { id: "k", name: "Kitchen", kind: "kitchen", purpose: "" } as const;
  const data = applyChanges(emptyData(), addRoom(emptyData(), kitchen, 1));
  const roomIn = (d: Data) => newSortDraft(d, NOW, "a").roomId;
  expect(newSortDraft(data, NOW, "a").category).toBe("mixed");
  expect(roomIn(emptyData())).toBeNull();
  expect(roomIn(data)).toBe("k");
  const after = (firstTry: boolean) =>
    applyChanges(data, [put("sorts", { id: "s", firstTry } as SortSession)]);
  expect([roomIn(after(true)), roomIn(after(false))]).toEqual(["k", null]);
});

test("the plan and the Maybe box have a page only when there is something for them", () => {
  const short = ["area", "guess", "sorting", "piles", "after", "done"];
  expect(sortSteps(start({ piles: ["keep"] }))).toEqual(short);
  expect(sortSteps(start({ piles: ["letGo", "maybe"] })).slice(4)).toEqual([
    "plan",
    "maybe",
    "after",
    "done",
  ]);
});

test("it was too much: straight to the end, nothing asked, and the spot is remembered", () => {
  const sorting = start({ trail: ["area", "guess", "sorting"], area: "Workbench" });
  const d = sortStop(sorting, NOW);
  expect(sortStep(d)).toBe("done");
  expect(saveSort(emptyData(), d, NOW)[0]?.value).toMatchObject({
    unfinished: true,
    leaveAlone: "tooMuch",
    stoppedEarly: true,
    peak: null,
    end: null,
  });
  // Nothing brings up sorting for a few days, and one that ends another way ends that.
  const data = save(emptyData(), d, NOW);
  const rests = (d: Data) =>
    ["2027-01-05", "2027-01-07", "2027-01-08"].map((day) => restsFromSorting(d, day));
  expect(rests(data)).toEqual([true, true, false]);
  expect(rests(sorted(data, "next", 0, { area: "Desk" }))).toEqual([false, false, false]);
});

test("a room where it was too much has that day and the next to itself", () => {
  const too = { area: "Under the bed", roomId: "garage", tooMuch: true, unfinished: true };
  const data = sorted(ROOMS, "a", 0, too);
  const rests = (d: Data, room: string) =>
    ["2027-01-05", "2027-01-06", "2027-01-07"].map((day) => restsFromRoom(d, room, day));
  expect(rests(data, "garage")).toEqual([true, true, false]);
  expect(rests(data, "hall")).toEqual([false, false, false]);
  // Sorting somewhere else doesn't end it, and going back there by themselves does.
  const other = sorted(data, "b", 0, { area: "Coats", roomId: "hall" });
  expect(rests(other, "garage")).toEqual([true, true, false]);
  expect(rests(sorted(data, "b", 0, { area: "Desk", roomId: "garage" }), "garage")).toEqual([
    false,
    false,
    false,
  ]);
});

test("another one is offered by day, and never after too much or a very hard one", () => {
  const at = (time: string) => new Date(`2027-01-05T${time}`).getTime();
  const offered = (time: string, patch: Partial<SortDraft> = {}) =>
    offersAnother(start(patch), at(time));
  const day = ["04:00:00", "09:55:00", "20:59:00"].map((time) => offered(time));
  expect(day).toEqual([true, true, true]);
  expect(["21:00:00", "23:30:00", "02:00:00"].map((time) => offered(time))).toEqual([
    false,
    false,
    false,
  ]);
  expect(offered("09:55:00", { tooMuch: true })).toBe(false);
  expect(offered("09:55:00", { end: 8 })).toBe(false);
  expect(offered("09:55:00", { end: 7 })).toBe(true);
});

test("what is opened from the end leads back to it, and the bar stays full", () => {
  const ended = sortStop(start({ trail: ["area", "guess", "sorting"] }), NOW);
  const full = { at: 8, of: 8 };
  let d = sortOpen(ended, "piles", NOW);
  expect([sortStep(d), sortProgress(d)]).toEqual(["piles", full]);
  expect(sortStep(sortBack(d, NOW))).toBe("done");
  d = sortNext({ ...d, piles: ["maybe"] }, NOW);
  expect(sortStep(d)).toBe("maybe");
  d = sortNext(d, NOW);
  expect(sortStep(d)).toBe("after");
  // A few words are written from there, and belong to it.
  const early = sortOpen(start({ trail: ["area", "guess", "sorting", "after"] }), "notes", NOW);
  expect([sortStep(early), sortProgress(early)]).toEqual(["notes", { at: 7, of: 8 }]);
  expect(sortStep(sortBack(early, NOW))).toBe("after");
  d = sortOpen(d, "notes", NOW);
  expect([sortStep(d), sortProgress(d)]).toEqual(["notes", full]);
  d = sortNext(d, NOW);
  // One end in the trail, however often they were there.
  expect(d.trail.filter((step) => step === "done")).toHaveLength(1);
  expect(sortStep(d)).toBe("done");
});

const PILES = {
  trail: ["area", "guess", "sorting", "piles"],
  predicted: 5,
  area: "Hall shelf",
  category: "junkMail",
  piles: ["letGo", "maybe"],
} as const;

test("the plan and the Maybe box come filled in, and are there once they are saved", () => {
  let d = sortNext(start({ ...PILES, trail: [...PILES.trail], piles: [...PILES.piles] }), NOW);
  expect(d.plan).toEqual({ way: "recycle", when: TODAY });
  d = sortNext(sortNext(d, NOW), NOW);
  expect(d.maybe).toEqual({ label: "Hall shelf", where: "", revisitOn: "2027-02-04" });

  const data = save(emptyData(), d, NOW);
  const [session] = list(data, "sorts");
  const [box] = list(data, "maybeBoxes");
  expect(session?.maybeBoxId).toBe(box?.id);
  expect(box).toMatchObject({ sortId: session?.id, label: "Hall shelf", outcome: null });
  expect(session?.letGoPlan).toEqual({ way: "recycle", when: TODAY, done: false });
});

test("no box means no box, also after looking at the page again", () => {
  const plan = sortNext(start({ ...PILES, trail: [...PILES.trail], piles: [...PILES.piles] }), NOW);
  const nothing = (d: SortDraft) => {
    const data = save(emptyData(), d, NOW);
    expect(list(data, "maybeBoxes")).toEqual([]);
    expect(list(data, "sorts")).toMatchObject([{ letGoPlan: null, maybeBoxId: null }]);
  };
  // "No plan for now", then "No box this time".
  const box = sortSkip(plan, NOW);
  expect(sortStep(box)).toBe("maybe");
  const after = sortSkip(box, NOW);
  expect(sortStep(after)).toBe("after");
  nothing(sortSkip(after, NOW));
  // Back through both pages to the sorting.
  let back = after;
  while (sortStep(back) !== "sorting") back = sortBack(back, NOW);
  nothing(back);
  // Having been on the page is not an answer to it.
  nothing(plan);
  nothing(box);
  // A box they did save goes again when they change their mind.
  const saved = sortNext(box, NOW);
  expect(list(save(emptyData(), saved, NOW), "maybeBoxes")).toHaveLength(1);
  nothing(sortSkip(sortBack(saved, NOW), NOW));
});

test("a plan needs a way out and a real date, a box a real date, or none at all", () => {
  const plan = (when: string, way: "donate" | null = "donate") => start({ plan: { way, when } });
  expect(canContinueSort(plan(TODAY), TODAY, "plan")).toBe(true);
  expect(canContinueSort(plan(""), TODAY, "plan")).toBe(false);
  expect(canContinueSort(plan(TODAY, null), TODAY, "plan")).toBe(false);
  const box = (revisitOn: string) => start({ maybe: { label: "", where: "", revisitOn } });
  expect(canContinueSort(box("2027-01-06"), TODAY, "maybe")).toBe(true);
  expect(canContinueSort(box(TODAY), TODAY, "maybe")).toBe(false);
  expect(canContinueSort(start(), TODAY, "maybe")).toBe(true);
});

test("everything can be skipped, the guess too, and an unnamed box is still a box", () => {
  expect(saveSort(emptyData(), start(), NOW)).toEqual([]);
  const guess = start({ trail: ["area", "guess"], predicted: 7 });
  expect(sortSkip(guess, NOW)).toMatchObject({ predicted: null });
  const sorting = start({ trail: ["area", "guess", "sorting"] });
  const bare = saveSort(emptyData(), sorting, NOW);
  expect(bare).toHaveLength(1);
  expect(bare[0]?.value).toMatchObject({
    predicted: null,
    area: "",
    peak: null,
    end: null,
    actualSeconds: 0,
  });
  const maybe = { label: " ", where: "", revisitOn: "2027-02-04" };
  const boxed = start({ predicted: 0, piles: ["maybe"], maybe, boxed: true });
  expect(saveSort(emptyData(), boxed, NOW)[1]?.value).toMatchObject({
    label: "",
    revisitOn: "2027-02-04",
  });
});

test("saving again corrects the same records, even after the pile has gone", () => {
  const d = start({
    predicted: 5,
    piles: ["letGo", "maybe"],
    plan: { way: "donate", when: "2027-01-06" },
    planned: true,
    maybe: { label: "Mugs", where: "", revisitOn: "2027-02-04" },
    boxed: true,
  });
  let data = save(emptyData(), d, NOW);
  const saved = data.sorts[d.id]!;
  const gone = { ...saved, letGoPlan: { ...saved.letGoPlan!, done: true } };
  data = applyChanges(data, [put("sorts", gone)]);
  data = save(data, { ...d, hardest: "The blue one" }, NOW + 1);
  expect(list(data, "sorts")).toMatchObject([
    { hardest: "The blue one", letGoPlan: { done: true } },
  ]);
  expect(list(data, "maybeBoxes")).toHaveLength(1);
  data = save(data, { ...d, piles: [] }, NOW + 2);
  expect(list(data, "maybeBoxes")).toEqual([]);
});

test("a pile can leave in more than one way, and each part keeps its own plan", () => {
  const d = start({
    predicted: 5,
    area: "Closet",
    piles: ["letGo"],
    what: "Clothes",
    plan: { way: "donate", when: "2027-01-06" },
    others: [
      { what: " One dress ", way: "return", when: "2027-01-09", backBy: "2027-01-10" },
      { what: "Torn shirts", way: "bin", when: TODAY },
    ],
    planned: true,
  });
  const data = save(emptyData(), d, NOW);
  expect(data.sorts[d.id]).toMatchObject({ letGoPlan: { way: "donate" }, letGoWhat: "Clothes" });
  expect(data.sorts[d.id]!.alsoLeaves).toEqual([
    {
      what: "One dress",
      plan: { way: "return", when: "2027-01-09", done: false, backBy: "2027-01-10" },
    },
    { what: "Torn shirts", plan: { way: "bin", when: TODAY, done: false } },
  ]);
  expect(stillLeaving(data).map((l) => l.what)).toEqual(["Torn shirts", "Clothes", "One dress"]);
  // Saved again after one of them has gone, it stays gone.
  const ref = stillLeaving(data)[0]!;
  const gone = applyChanges(data, answerLeaving(data, ref, "left", NOW));
  expect(stillLeaving(save(gone, d, NOW + 1)).map((l) => l.what)).toEqual(["Clothes", "One dress"]);
  // No plan for the pile, no plan for a part of it.
  expect(stillLeaving(save(emptyData(), { ...d, planned: false }, NOW))).toEqual([]);
  // Put down for a week: none of them can leave on a day that is over.
  const adding = { what: "A coat", way: null, when: TODAY };
  const later = sortResume({ ...d, trail: ["area", "plan"], adding }, NOW + 7 * DAY_MS);
  expect([later.plan, ...later.others!, later.adding].map((p) => p!.when)).toEqual(
    Array(4).fill("2027-01-12"),
  );
  // One that is half-way through being said is kept with the draft, and not with the sort.
  expect(save(emptyData(), { ...d, adding }, NOW)).toEqual(data);
});

test("new things go back to the store, unless they say something else", () => {
  const d = start({ trail: ["area", "guess", "sorting", "piles"], piles: ["letGo"] });
  expect(sortNext({ ...d, category: "newThings" }, NOW).plan!.way).toBe("return");
  expect(sortNext(d, NOW).plan!.way).toBeNull();
});

test("the record says which piles there were, and what was in the one that goes", () => {
  const d = start({
    predicted: 5,
    area: "Laundry basket",
    piles: ["keep", "letGo"],
    what: " Towels ",
  });
  const [saved] = list(save(emptyData(), d, NOW), "sorts");
  expect(saved).toMatchObject({ piles: ["keep", "letGo"], letGoWhat: "Towels" });
  expect(pilesSaid(saved!)).toEqual({ what: "Towels", from: "Laundry basket", keptToo: true });
  // No pile, no words about it.
  const [none] = list(save(emptyData(), { ...d, piles: [] }, NOW), "sorts");
  expect(pilesSaid(none!)).toEqual({ what: "", from: "Laundry basket", keptToo: false });
});

test("stopping early, keeping everything and letting go are rewarded alike", () => {
  rewarded.mockClear();
  const ran = { startedAt: null, counted: 30 * MINUTE_MS };
  saveSort(emptyData(), start({ predicted: 5, unfinished: true }), NOW);
  saveSort(emptyData(), start({ predicted: 5, piles: ["keep"], timer: ran }), NOW);
  saveSort(emptyData(), start({ predicted: 5, piles: ["letGo"], timer: ran }), NOW);
  expect(rewarded.mock.calls).toEqual([[1], [1], [1]]);
  expect(saveSort(emptyData(), start(), NOW)).toEqual([]);
});

test("the hardest moment is never below the end", () => {
  const [change] = saveSort(emptyData(), start({ predicted: 5, peak: 3, end: 6 }), NOW);
  expect(change?.value).toMatchObject({ peak: 6, end: 6 });
});

test("the guess against what happened, and what it did by the end", () => {
  const eased = (peak: SortDraft["peak"], end: SortDraft["end"]) =>
    howItWent({ predicted: null, peak, end })?.eased;
  expect([eased(9, 3), eased(9, 8), eased(6, 6), eased(5, 7), eased(6, null)]).toEqual([
    "lot",
    "little",
    "stayed",
    "rose",
    null,
  ]);
  expect(howItWent({ predicted: 7, peak: 4, end: 1 })).toMatchObject({ easierBy: 3 });
  // They ended higher than the moment they called the hardest.
  expect(howItWent({ predicted: 3, peak: 4, end: 6 })).toMatchObject({ peak: 6, easierBy: -3 });
  expect(howItWent({ predicted: null, peak: 4, end: 1 })).toMatchObject({ easierBy: null });
  expect(howItWent({ predicted: 3, peak: null, end: null })).toBeNull();
});

/* ------------------------------------------------------------------ the spots */

const ROOMS = (() => {
  const add = (d: Data, id: string, at: Ms) =>
    applyChanges(d, addRoom(d, { id, name: id, kind: "other", purpose: "" }, at));
  return add(add(emptyData(), "garage", 1), "hall", 2);
})();
/** One sort, left half-way or finished. */
function sorted(data: Data, id: string, day: number, patch: Partial<SortDraft>): Data {
  const at = NOW + day * DAY_MS;
  const sorting = { trail: ["area", "guess", "sorting"] as SortDraft["trail"] };
  const timer = { startedAt: null, counted: 3 * MINUTE_MS };
  return save(data, { ...start(sorting), id, timer, ...patch }, at);
}

test("a spot that was left is remembered by its name and room, until they finish it", () => {
  const bench = { area: "Workbench", roomId: "garage", category: "tools" } as const;
  let data = sorted(ROOMS, "a", 0, { ...bench, unfinished: true });
  data = sorted(data, "b", 1, { area: "Coats", roomId: "hall" });
  data = sorted(data, "c", 2, { area: "", roomId: null, unfinished: true });
  expect(startedPlaces(data)).toEqual([
    {
      sortId: "a",
      ...bench,
      minutes: 3,
      running: false,
      leaveAlone: false,
      lastOn: TODAY,
      route: "/sort?again=a",
    },
  ]);
  expect(startedPlaces(data, "garage")).toHaveLength(1);
  expect(startedPlaces(data, "hall")).toEqual([]);

  // Another evening there, written a little differently.
  data = sorted(data, "d", 3, { ...bench, area: " workbench", unfinished: true });
  expect(startedPlaces(data)).toMatchObject([{ sortId: "d", minutes: 6 }]);
  // Going again fills everything in, and the guess is next.
  const again = newSortDraft(data, NOW, "z", { again: "d" });
  expect(again).toMatchObject({ area: "workbench", roomId: "garage", category: "tools" });
  expect(sortStep(again)).toBe("guess");
  data = sorted(data, "e", 4, bench);
  expect(startedPlaces(data)).toEqual([]);
});

test("a spot can be called finished without sorting there again, and put back", () => {
  const patch = { area: "Workbench", unfinished: true };
  let data = sorted(ROOMS, "a", 0, patch);
  const before = data.sorts["a"]!;
  data = applyChanges(data, markPlace(data, "a", false, NOW + DAY_MS));
  expect(startedPlaces(data)).toEqual([]);
  expect(markPlace(data, "a", false, NOW + DAY_MS)).toEqual([]);
  data = applyChanges(data, markPlace(data, "a", true, NOW + DAY_MS));
  expect(startedPlaces(data)).toHaveLength(1);
  expect(data.sorts["a"]).toEqual({ ...before, updatedAt: NOW + DAY_MS });
  // The day a pile left is the day its sort was last changed. This is not a change to the pile.
  const gone = { ...before, letGoPlan: { way: "donate", when: TODAY, done: true } } as SortSession;
  data = applyChanges(data, [put("sorts", gone)]);
  const [marked] = markPlace(data, "a", false, NOW + 9 * DAY_MS);
  expect(marked?.value).toMatchObject({ updatedAt: before.updatedAt + 1 });
});

test("the offer of a spot can be put away, and the spot stays where they sort", () => {
  let data = sorted(ROOMS, "a", 0, { area: "Workbench", unfinished: true });
  const before = data.sorts.a;
  const put_ = (d: Data, id: string | null, alone: boolean) =>
    applyChanges(d, leavePlaceAlone(d, id, alone, NOW));
  data = put_(data, "a", true);
  expect(startedPlaces(data)).toMatchObject([{ sortId: "a", leaveAlone: true }]);
  expect(leavePlaceAlone(data, "a", true, NOW)).toEqual([]);
  expect(put_(data, "a", false).sorts.a).toEqual({ ...before, updatedAt: NOW });
  // Sorted there again: it can be offered again.
  data = sorted(data, "b", 1, { area: "Workbench", unfinished: true });
  expect(startedPlaces(data)).toMatchObject([{ sortId: "b", leaveAlone: false }]);

  // One that is still open keeps its page and its time.
  const open = start({
    trail: ["area", "guess", "sorting"],
    area: "Desk",
    timer: { startedAt: null, counted: 3 * MINUTE_MS },
  });
  const kept = applyChanges(ROOMS, keepDraft(ROOMS, "sort", open, NOW));
  const away = put_(kept, null, true);
  expect(startedPlaces(away)).toMatchObject([{ sortId: null, minutes: 3, leaveAlone: true }]);
  expect(startedPlaces(put_(away, null, false))).toEqual(startedPlaces(kept));
  expect(sortResume(away.drafts.sort!.value as SortDraft, NOW).leaveAlone).toBeUndefined();
});

test("going to another spot keeps what was done in the first", () => {
  const sorting = start({
    trail: ["area", "guess", "sorting"],
    area: "Workbench",
    timer: { startedAt: NOW, counted: 0 },
  });
  const kept = applyChanges(ROOMS, keepDraft(ROOMS, "sort", sorting, NOW + 4 * MINUTE_MS));
  // Still open: it is offered, and leads back to itself.
  expect(startedPlaces(kept)).toMatchObject([{ sortId: null, minutes: 4, route: "/sort" }]);
  const after = applyChanges(kept, putDownSort(kept));
  expect(after.drafts.sort).toBeUndefined();
  expect(list(after, "sorts")).toMatchObject([{ actualSeconds: 240, unfinished: true }]);
  expect(startedPlaces(after)).toMatchObject([{ area: "Workbench", minutes: 4 }]);
  // One that never got to the sorting leaves nothing behind.
  const early = applyChanges(ROOMS, keepDraft(ROOMS, "sort", start({ area: "Shelf" }), NOW));
  expect(list(applyChanges(early, putDownSort(early)), "sorts")).toEqual([]);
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

test("going on with a sort that was put down is a fresh start, and no time is lost", () => {
  const later = NOW + 8 * DAY_MS;
  const three = { startedAt: null, counted: 3 * MINUTE_MS };
  const put_ = start({
    trail: ["area", "guess", "sorting"],
    area: "Chairs",
    minutes: 10,
    timer: three,
  });
  let d = sortResume(put_, later);
  expect(d).toMatchObject({ earlier: 3 * MINUTE_MS, timer: { startedAt: later, counted: 0 } });
  // Two minutes to begin again, and what they picked when they had barely begun.
  expect([sortMinutes(put_), sortMinutes(d)]).toEqual([10, 2]);
  expect(sortMinutes(sortResume({ ...put_, timer: { startedAt: null, counted: 9 } }, later))).toBe(
    10,
  );
  // Running, the time is that of the sort itself. Put down, all of it. In the record, all of it.
  const kept = applyChanges(ROOMS, keepDraft(ROOMS, "sort", d, later));
  const minutes = (data: Data, now?: Ms) => startedPlaces(data, undefined, now)[0]?.minutes;
  expect(minutes(kept, later + 2 * MINUTE_MS)).toBe(2);
  d = { ...d, timer: stopTimer(d.timer, later + 2 * MINUTE_MS) };
  expect(minutes(applyChanges(ROOMS, keepDraft(ROOMS, "sort", d, later)))).toBe(5);
  expect(saveSort(emptyData(), d, later + HOUR_MS)[0]?.value).toMatchObject({ actualSeconds: 300 });
});

test("the page says when the time is up, and once it has been an hour, whatever they picked", () => {
  const after = (minutes: number, picked: number) =>
    sortNotice(start({ minutes: picked }), minutes * MINUTE_MS);
  expect([after(24, 25), after(25, 25), after(59, 25), after(60, 25)]).toEqual([
    null,
    "time",
    "time",
    "hour",
  ]);
  expect([after(59, UNTIL_I_STOP), after(60, UNTIL_I_STOP)]).toEqual([null, "hour"]);
  // Until they stop is never too early to stop, and coming back to it is not two minutes.
  const open = start({ predicted: 3, minutes: UNTIL_I_STOP, earlier: 5 * MINUTE_MS });
  expect(sortMinutes(open)).toBe(UNTIL_I_STOP);
  expect(saveSort(emptyData(), open, NOW)[0]?.value).toMatchObject({ stoppedEarly: false });
});

test("a session put down for days goes on from there, with no day that has already gone", () => {
  const later = NOW + 40 * DAY_MS;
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

type Past = [SortCategory, number, number | null, Partial<SortSession>?];
/** Every one of these had a peak of 7: high, and not what decides. */
function history(...sessions: Past[]): Data {
  return applyChanges(
    emptyData(),
    sessions.map(([category, plannedMinutes, end, more], i) => {
      const at = NOW - (sessions.length - i) * DAY_MS;
      return put("sorts", {
        id: `s${i}`,
        createdAt: at,
        updatedAt: at,
        category,
        plannedMinutes,
        stoppedEarly: false,
        peak: end === null ? null : 7,
        end,
        ...more,
      } as SortSession);
    }),
  );
}
const next = (data: Data, now = NOW) => {
  const { minutes, reason, idea } = suggestSession(data, now);
  return idea ? [minutes, reason, idea] : [minutes, reason];
};
const EARLY = { stoppedEarly: true };

test("the first session is two minutes, and the next is ten", () => {
  expect(next(emptyData())).toEqual([2, "first"]);
  expect(next(history(["kitchen", 2, 4]))).toEqual([10, "afterShort"]);
  expect(next(history(["mixed", 2, 2, { firstTry: true }]))).toEqual([10, "afterShort"]);
  // Nothing said about how it was: perhaps it was too much, whether or not the time was up.
  expect(next(history(["kitchen", 2, null]))).toEqual([2, "again"]);
  expect(next(history(["kitchen", 2, null, EARLY]))).toEqual([2, "again"]);
  // It was too much, and "the same again is a good plan" is not the thing to say.
  expect(next(history(["kitchen", 2, null, { leaveAlone: "tooMuch" }]))).toEqual([2, "easeIn"]);
  expect(next(history(["mixed", 2, null, { firstTry: true }]))).toEqual([2, "first"]);
  // It didn't settle, so nothing gets longer yet.
  expect(next(history(["kitchen", 2, 6]))).toEqual([2, "again"]);
});

test("one step at a time, after two bearable endings at the same step", () => {
  const twice = (kind: SortCategory, minutes: number, end: number | null) =>
    next(history([kind, minutes, 3], [kind, minutes, end]));
  expect(next(history(["rubbish", 10, 3]))).toEqual([10, "again"]);
  expect(twice("rubbish", 10, 4)).toEqual([10, "harder", "junkMail"]);
  expect(twice("junkMail", 10, 4)).toEqual([15, "longer"]);
  expect(twice("junkMail", 10, 5)).toEqual([10, "again"]);
  expect(twice("junkMail", 10, null)).toEqual([10, "again"]);
  expect(twice("keepsakes", 25, 1)).toEqual([25, "again"]);
  expect(twice("mixed", 10, 1)).toEqual([15, "longer"]);
  expect(twice("mixed", 25, 1)).toEqual([25, "again"]);
  expect(twice("mixed", UNTIL_I_STOP, 1)).toEqual([UNTIL_I_STOP, "again"]);
  expect(next(history(["mixed", UNTIL_I_STOP, 9]))).toEqual([25, "gentler"]);
});

test("someone who finishes before the time is not offered more of it", () => {
  const data = history(["junkMail", 10, 3, EARLY], ["junkMail", 10, 2, EARLY]);
  expect(next(data)).toEqual([10, "harder", "packaging"]);
});

test("a very hard one, or one they stopped in the middle, is followed by a shorter one", () => {
  expect(next(history(["papers", 25, 9]))).toEqual([15, "gentler"]);
  expect(next(history(["papers", 10, 8]))).toEqual([2, "gentler"]);
  expect(next(history(["rubbish", 2, 10]))).toEqual([2, "gentler"]);
  // They gave the hardest moment and no ending: go by that.
  const [peakOnly] = saveSort(emptyData(), start({ minutes: 25, predicted: 5, peak: 9 }), NOW);
  expect(next(applyChanges(emptyData(), [peakOnly!]))).toEqual([15, "gentler"]);
  const stopped = { stoppedEarly: true, unfinished: true };
  expect(next(history(["mixed", 15, null, stopped]))).toEqual([10, "shorter"]);
  expect(next(history(["mixed", 15, null, EARLY]))).toEqual([15, "again"]);
  const tooMuch = { unfinished: true, leaveAlone: "tooMuch" } as const;
  expect(next(history(["mixed", UNTIL_I_STOP, null, tooMuch]))).toEqual([25, "shorter"]);
});

test("after a long time away the next one is short", () => {
  const data = history(["books", 25, 2], ["books", 25, 2]);
  expect(next(data, NOW + 60 * DAY_MS)).toEqual([10, "easeIn"]);
});
