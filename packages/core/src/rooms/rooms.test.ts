import {
  activeRooms,
  addRoom,
  addStep,
  archivedRooms,
  archiveRoom,
  closeSpot,
  editRoom,
  finishSteps,
  latestRating,
  notesIn,
  putStepBack,
  rateRoom,
  ratingsOf,
  removeStep,
  reopenSteps,
  reorderRooms,
  roomChange,
  roomToRate,
  stepsInOrder,
  toggleStep,
  unrateRoom,
} from ".";
import { applyChanges, emptyData, patchMain, put } from "../data";
import { rewardRoomBetter } from "../glade";
import { startedPlaces } from "../sort";
import { DAY_MS, journalDateFor } from "../time";
import type { Change, Data, RoomUse, SortSession } from "../types";

jest.mock("../glade", () => ({ rewardRoomBetter: jest.fn(() => []) }));

const START = new Date("2027-03-01T10:00:00").getTime();
const day = (n: number) => START + n * DAY_MS;
const on = (n: number) => journalDateFor(day(n));

function home(...names: string[]): Data {
  return names.reduce(
    (d, name) =>
      applyChanges(d, addRoom(d, { id: name, name, kind: "kitchen", purpose: "cook" }, START)),
    emptyData(),
  );
}
const run = (d: Data, ...rules: ((d: Data) => Change[])[]) =>
  rules.reduce((now, rule) => applyChanges(now, rule(now)), d);

test("rooms keep the person's order, and putting one away loses nothing", () => {
  let d = home("a", "b", "c");
  d = run(d, (d) => reorderRooms(d, ["c", "a", "b"], day(1)));
  expect(activeRooms(d).map((r) => r.id)).toEqual(["c", "a", "b"]);
  d = run(
    d,
    (d) => rateRoom(d, "a", 3, "", day(1)),
    (d) => archiveRoom(d, "a", true, day(2)),
  );
  expect(activeRooms(d).map((r) => r.id)).toEqual(["c", "b"]);
  expect(archivedRooms(d)).toHaveLength(1);
  d = run(d, (d) => archiveRoom(d, "a", false, day(3)));
  expect(activeRooms(d)).toHaveLength(3);
  expect(roomChange(d, "a")).toBe("first");
});

test("an emptied name keeps the old one; a purpose may be cleared", () => {
  const d = run(home("a"), (d) => editRoom(d, "a", { name: "  ", purpose: "" }, day(1)));
  expect(d.rooms.a).toMatchObject({ name: "a", purpose: "" });
});

test("safety steps come first, and a tick can be undone", () => {
  let d = run(
    home("a"),
    (d) => addStep(d, "a", { id: "1", text: "Clear the table", safety: false }, day(1)),
    (d) => addStep(d, "a", { id: "2", text: "Clear the stove", safety: true }, day(1)),
    (d) => addStep(d, "a", { id: "3", text: "   ", safety: true }, day(1)),
  );
  const order = () => stepsInOrder(d.rooms.a!).map((s) => s.id);
  expect(order()).toEqual(["2", "1"]);
  d = run(d, (d) => toggleStep(d, "a", "2", day(2)));
  expect(order()).toEqual(["1", "2"]);
  d = run(d, (d) => toggleStep(d, "a", "2", day(2)));
  expect(order()).toEqual(["2", "1"]);
  expect(run(d, (d) => removeStep(d, "a", "2", day(2))).rooms.a!.steps).toHaveLength(1);
});

test("a second tap on the same idea adds nothing, and a finished one can come round again", () => {
  const idea = (id: string) => (d: Data) =>
    addStep(d, "a", { id, text: "Clear one coat hook.", safety: false }, day(1));
  let d = run(home("a"), idea("1"), idea("2"));
  expect(d.rooms.a!.steps).toHaveLength(1);
  d = run(d, (d) => toggleStep(d, "a", "1", day(2)), idea("3"));
  expect(d.rooms.a!.steps.map((s) => s.id)).toEqual(["1", "3"]);
});

test("steps that are done with are ticked off in every room, and older ticks keep their day", () => {
  const step = (id: string, text: string) => (d: Data) =>
    addStep(d, "a", { id, text, safety: true }, day(1));
  const d = run(home("a"), step("1", "Clear the path."), step("2", "Move the rug."), (d) =>
    toggleStep(d, "a", "2", day(2)),
  );
  const texts = ["Clear the path.", "Move the rug."];
  const after = run(d, (d) => finishSteps(d, texts, day(5)));
  expect(after.rooms.a!.steps.map((s) => s.doneAt)).toEqual([day(5), day(2)]);
  expect(finishSteps(after, texts, day(6))).toEqual([]);
  const back = run(after, (d) => reopenSteps(d, texts, day(5), day(6)));
  expect(back.rooms.a!.steps.map((s) => s.doneAt)).toEqual([null, day(2)]);
});

test("a step that was taken off can be put back as it was, once", () => {
  const add = (d: Data) => addStep(d, "a", { id: "1", text: "Call Ann", safety: false }, day(1));
  const d = run(home("a"), add, (d) => toggleStep(d, "a", "1", day(2)));
  const step = d.rooms.a!.steps[0]!;
  const off = run(d, (d) => removeStep(d, "a", "1", day(3)));
  const back = run(
    off,
    (d) => putStepBack(d, "a", step, day(4)),
    (d) => putStepBack(d, "a", step, day(5)),
  );
  expect(back.rooms.a!.steps).toEqual([step]);
});

const sorted = (id: string, n: number, more: Partial<SortSession>): SortSession => ({
  id,
  createdAt: day(n),
  updatedAt: day(n),
  journalDate: on(n),
  area: "",
  roomId: "a",
  category: "mixed",
  plannedMinutes: 10,
  actualSeconds: 60,
  predicted: null,
  peak: null,
  end: null,
  counts: null,
  beliefs: [],
  hardest: "",
  easier: "",
  reframeHelped: null,
  letGoPlan: null,
  maybeBoxId: null,
  stoppedEarly: false,
  firstTry: false,
  ...more,
});

test("a room knows what was begun in it, and what was written about it", () => {
  const d = run(
    home("a", "b"),
    () => [
      put("sorts", sorted("1", 1, { area: "Workbench", actualSeconds: 180 })),
      put("sorts", sorted("2", 2, { area: "Top drawer", hardest: "Dad's tape measure" })),
      put("sorts", sorted("3", 3, { area: " workbench ", easier: "The jars" })),
      put("sorts", sorted("4", 4, { area: "Hall shelf", roomId: "b" })),
      put("sorts", sorted("5", 5, { area: "A cup", firstTry: true })),
    ],
    (d) => rateRoom(d, "a", 2, "I can reach the light", day(6)),
    (d) => rateRoom(d, "a", 3, " ", day(7)),
  );
  expect(notesIn(d, "a").map((n) => [n.text, n.area, n.on])).toEqual([
    ["I can reach the light", null, on(6)],
    ["The jars", "workbench", on(3)],
    ["Dad's tape measure", "Top drawer", on(2)],
  ]);
});

test("a room that isn't there can't be changed or rated", () => {
  const d = home();
  expect([...rateRoom(d, "x", 5, "", day(1)), ...editRoom(d, "x", {}, day(1))]).toEqual([]);
});

test("one rating a day, compared with the last one, and the glade sees the new rating", () => {
  const paid = patchMain(emptyData(), "glade", { areas: ["glade", "pond"] }, 1);
  const reward = jest.mocked(rewardRoomBetter);
  let d = home("a");
  const rate = (use: RoomUse, n: number) => {
    d = run(d, (d) => rateRoom(d, "a", use, " fine ", day(n)));
    return roomChange(d, "a");
  };
  expect(roomChange(d, "a")).toBeNull();
  expect(rate(2, 0)).toBe("first");
  expect(rate(2, 7)).toBe("same");
  expect(rate(1, 7)).toBe("harder"); // a second answer the same day replaces the first
  expect(ratingsOf(d, "a").map((r) => r.use)).toEqual([2, 1]);

  reward.mockReturnValueOnce([paid]);
  expect(rate(3, 14)).toBe("better");
  expect(ratingsOf(reward.mock.lastCall![0], "a")).toHaveLength(3);
  expect(d.glade.main!.areas).toEqual(["glade", "pond"]);
  expect(latestRating(d, "a")).toMatchObject({ use: 3, note: "fine" });
});

test("one room a week is asked about, the longest wait first", () => {
  let d = home("a", "b");
  expect(roomToRate(d, on(3))).toBeNull();
  expect(roomToRate(d, on(7))?.id).toBe("a");
  d = run(d, (d) => rateRoom(d, "a", 3, "", day(7)));
  expect(roomToRate(d, on(8))).toBeNull();
  expect(roomToRate(d, on(14))?.id).toBe("b");
  d = run(d, (d) => archiveRoom(d, "b", true, day(14)));
  expect(roomToRate(d, on(14))?.id).toBe("a");
});

test("a rating of today can be taken back, also to the one it replaced", () => {
  let d = run(home("a"), (d) => rateRoom(d, "a", 3, "fine", day(1)));
  const before = latestRating(d, "a")!;
  d = run(d, (d) => rateRoom(d, "a", 2, "", day(1) + 1));
  d = run(d, (d) => unrateRoom(d, "a", day(1) + 2, before));
  expect(latestRating(d, "a")).toMatchObject({ use: 3, note: "fine" });
  d = run(d, (d) => unrateRoom(d, "a", day(1) + 3));
  expect(latestRating(d, "a")).toBeNull();
  expect(unrateRoom(d, "a", day(1) + 4)).toEqual([]);
});

test("a spot they began can be called finished, or left as it is", () => {
  const spot = {
    id: "s",
    createdAt: day(1),
    updatedAt: day(1),
    journalDate: on(1),
    area: "Under the bed",
    roomId: "a",
    category: "other",
    unfinished: true,
    actualSeconds: 540,
  } as unknown as SortSession;
  const d = run(home("a"), () => [put("sorts", spot)]);
  expect(startedPlaces(d, "a")).toHaveLength(1);
  const finished = run(d, (d) => closeSpot(d, "s", "finished", day(2)));
  const left = run(d, (d) => closeSpot(d, "s", "left", day(2)));
  expect([startedPlaces(finished, "a"), startedPlaces(left, "a")]).toEqual([[], []]);
  expect([finished.sorts.s!.leaveAlone, left.sorts.s!.leaveAlone]).toEqual([undefined, "putAway"]);
  expect(closeSpot(left, "s", "left", day(3))).toEqual([]);
  expect(closeSpot(d, null, "left", day(3))).toEqual([]);
});
