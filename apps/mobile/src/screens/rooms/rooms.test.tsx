import { kitWords } from "@clearing/content/kit";
import { roomWords } from "@clearing/content/rooms";
import { safetyWords } from "@clearing/content/safety";
import {
  activeRooms,
  addRoom,
  answerSafety,
  applyChanges,
  editRoom,
  emptyData,
  gladeOf,
  journalDateFor,
  latestRating,
  patchMain,
  put,
  rateRoom,
  removeStep,
  safetyStepsLeft,
} from "@clearing/core";
import type { SortSession } from "@clearing/core";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { RoomsScreen } from ".";
import { useRoomTitle } from "./page-title";
import { RoomScreen } from "./room";
import { RoomPicker } from "./room-picker";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
const mockNavigation = { setOptions: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  useNavigation: () => mockNavigation,
  useLocalSearchParams: () => mockParams,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

// Every look at the clock is a second later, so no two taps here are a double tap.
let mockNow = new Date("2027-01-20T10:30:00").getTime();
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => (mockNow += 1000),
}));

const DAY = 86_400_000;
const words = roomWords.room;
const ROOM = { id: "k", name: "Kitchen", kind: "kitchen" as const, purpose: "Cook dinner" };
const press = (name: string | RegExp, role = "button") =>
  fireEvent.press(screen.getByRole(role as "button", { name }));

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await store.erase();
});

it("adds a room with a purpose and one safe step, and a second tap on Save adds nothing", async () => {
  await render(<RoomScreen id="new" />);
  await press("Kitchen", "radio");
  await press("Continue");
  await press("Cook dinner at the stove", "radio");
  await press("Continue");
  await press("Save this room");
  await press("Save this room");

  const rooms = Object.values(store.getData().rooms);
  expect(rooms).toHaveLength(1);
  expect(rooms[0]).toMatchObject({ name: "Kitchen", purpose: "Cook dinner at the stove" });
  expect(rooms[0]!.steps).toMatchObject([{ safety: true, doneAt: null }]);
  expect(mockRouter.replace).toHaveBeenLastCalledWith(`/room/${rooms[0]!.id}`);
});

it("says a room isn't there for any made-up address", async () => {
  await render(<RoomScreen id="constructor" />);
  screen.getByText(roomWords.room.missing.title);
});

it("offers only ideas that aren't on the list, and a second tap takes one back", async () => {
  const [first, second] = roomWords.kinds.kitchen.steps;
  const room = { id: "k", name: "Kitchen", kind: "kitchen" as const, purpose: "", steps: [first!] };
  await commit(addRoom(emptyData(), room, now()));
  await render(<RoomScreen id="k" />);
  await press(roomWords.room.addStep.open);
  // It is the next step on the page, and not something to add once more.
  expect(screen.queryByRole("checkbox", { name: first!.text })).toBeNull();

  const texts = () => store.getData().rooms.k!.steps.map((s) => s.text);
  await press(second!.text, "checkbox");
  expect(texts()).toEqual([first!.text, second!.text]);
  await fireEvent.press(screen.getAllByRole("checkbox", { name: second!.text }).at(-1)!);
  expect(texts()).toEqual([first!.text]);
});

it("keeps a half-typed step in the box until Done, and puts back what was taken off", async () => {
  await commit(addRoom(emptyData(), ROOM, now()));
  await render(<RoomScreen id="k" />);
  const texts = () => store.getData().rooms.k!.steps.map((s) => s.text);
  await press(words.addStep.open);
  await fireEvent.changeText(screen.getByLabelText(words.addStep.label), "Fix the blue lamp");
  await press("Close");
  expect(texts()).toEqual([]);

  await press(words.addStep.open);
  expect(screen.getByLabelText(words.addStep.label).props.value).toBe("Fix the blue lamp");
  await press(words.addStep.close);
  expect(texts()).toEqual(["Fix the blue lamp"]);

  await act(() =>
    commit(removeStep(store.getData(), "k", store.getData().rooms.k!.steps[0]!.id, now())),
  );
  await press(new RegExp(words.putBack));
  expect(texts()).toEqual(["Fix the blue lamp"]);
});

it("asks a new room what it's for before anything else", async () => {
  await commit(addRoom(emptyData(), { ...ROOM, purpose: "" }, now()));
  const page = await render(<RoomScreen id="k" />);
  expect(screen.queryByText(words.noSteps)).toBeNull();
  await press(words.noPurpose);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/room/k?edit=purpose");
  await page.unmount();

  mockParams = { edit: "purpose" };
  await render(<RoomScreen id="k" />);
  await press("Cook dinner at the stove", "radio");
  await press(words.savePurpose);
  expect(store.getData().rooms.k!.purpose).toBe("Cook dinner at the stove");
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});

it("lets go of a spot they started here, and takes that back", async () => {
  const at = now();
  const sort = {
    ...{ id: "s", createdAt: at, updatedAt: at, journalDate: journalDateFor(at) },
    ...{ area: "The counter", roomId: "k", category: "other", trail: [] },
    ...{ plannedMinutes: 10, actualSeconds: 600, unfinished: true, hardest: "", easier: "" },
  } as unknown as SortSession;
  await commit([...addRoom(emptyData(), ROOM, at), put("sorts", sort)]);
  await render(<RoomScreen id="k" />);
  const { sorting } = words;
  await press(/^The counter/);
  await press(sorting.finished);
  screen.getByText(sorting.said.finished("The counter"));
  expect(store.getData().sorts.s!.unfinished).toBe(false);
  await press(new RegExp(sorting.undo));
  await press(/^The counter/);
  await press(sorting.goOn);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/sort?again=s");
});

it("ticks the next step off here and on the safety list, and takes a slip back", async () => {
  const [step] = safetyWords.items.stove.fixes;
  await commit(addRoom(emptyData(), { ...ROOM, steps: [{ text: step!, safety: true }] }, now()));
  await commit(answerSafety(store.getData(), "stove", "problem", now()));
  await render(<RoomScreen id="k" />);
  const left = () => safetyStepsLeft(store.getData(), "stove", safetyWords.items.stove.fixes);
  const done = () => store.getData().rooms.k!.steps[0]!.doneAt !== null;

  await press(words.didIt);
  screen.getByText(words.allDone);
  expect([done(), left().includes(step!)]).toEqual([true, false]);
  await press(words.undo);
  expect([done(), left().includes(step!)]).toEqual([false, true]);
});

it("shows what was started and written here, and goes on with it", async () => {
  await commit(addRoom(emptyData(), ROOM, now()));
  const rated = rateRoom(store.getData(), "k", 2, "Boxes on the stove", now());
  await commit(rated);
  await render(<RoomScreen id="k" />);
  screen.getByText("Boxes on the stove");
  await press(words.sorting.start);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/sort?room=k");
});

it("saves only what was changed here, and keeps what wasn't saved until another time", async () => {
  await commit(addRoom(store.getData(), ROOM, now()));
  mockParams = { edit: "1" };
  const { name, purpose } = roomWords.form;
  const first = await render(<RoomScreen id="k" />);
  await fireEvent.changeText(screen.getByLabelText(name.label), "Big kitchen");
  await press(kitWords.back);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  await first.unmount();
  expect(store.getData().rooms.k?.name).toBe("Kitchen");

  await render(<RoomScreen id="k" />);
  screen.getByText(kitWords.draft.back);
  expect(screen.getByLabelText(name.label).props.value).toBe("Big kitchen");
  // Another tab changes the same room meanwhile.
  await act(() => commit(editRoom(store.getData(), "k", { purpose: "Bake bread" }, now())));
  expect(screen.getByLabelText(purpose.label).props.value).toBe("Bake bread");
  await press(roomWords.edit.save);
  expect(store.getData().rooms.k).toMatchObject({ name: "Big kitchen", purpose: "Bake bread" });
  expect(store.getData().drafts).toEqual({});
});

it("moves a room with its arrow", async () => {
  await commit(addRoom(emptyData(), ROOM, now()));
  await commit(addRoom(store.getData(), { ...ROOM, id: "h", name: "Hall", kind: "hall" }, now()));
  await render(<RoomsScreen />);
  await press(roomWords.order.button);
  await press(roomWords.order.up("Hall"));
  expect(activeRooms(store.getData()).map((r) => r.name)).toEqual(["Hall", "Kitchen"]);
});

it("adds a room where one is asked for, and picks it", async () => {
  await commit(addRoom(emptyData(), ROOM, now()));
  const onChange = jest.fn();
  await render(<RoomPicker value={null} onChange={onChange} />);
  await press(roomWords.picker.another);
  await press("Garage or basement", "radio");
  await press(roomWords.picker.add);
  const added = activeRooms(store.getData()).find((r) => r.kind === "garage")!;
  expect(onChange).toHaveBeenLastCalledWith(added.id);

  // A second kitchen needs a name of its own.
  await press(roomWords.picker.another);
  await fireEvent.press(screen.getAllByRole("radio", { name: "Kitchen" }).at(-1)!);
  await press(roomWords.picker.add);
  await fireEvent.changeText(screen.getByLabelText(roomWords.form.name.field), "Back kitchen");
  await press(roomWords.picker.add);
  expect(activeRooms(store.getData()).map((r) => r.name)).toContain("Back kitchen");
});

it("says a better room opened a path, says a harder one kindly, and keeps the path", async () => {
  const then = now() - 9 * DAY;
  const room = { id: "k", name: "Kitchen", kind: "kitchen" as const, purpose: "Cook dinner" };
  const start = applyChanges(emptyData(), addRoom(emptyData(), room, then));
  await commit([...addRoom(emptyData(), room, then), ...rateRoom(start, "k", 2, "", then)]);
  mockParams = { rate: "room" };
  await render(<RoomScreen id="k" />);

  await press(roomWords.rate.levels[4], "radio");
  await press("Save");
  expect(screen.getByText(roomWords.rate.saved.better.title)).toBeTruthy();
  expect(screen.getByText(/there’s a path to the pond now/)).toBeTruthy();

  await press("Back");
  await press(roomWords.rate.levels[1], "radio");
  await press("Save");
  expect(screen.getByText(roomWords.rate.saved.harder.body!)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(roomWords.rate.note), "Boxes came");
  await press("Done");

  expect(latestRating(store.getData(), "k")).toMatchObject({ use: 1, note: "Boxes came" });
  expect(gladeOf(store.getData()).areas).toContain("pond");
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});

it("is called after its kind in the browser, never by their words, and not at all if they asked", async () => {
  await store.commit(addRoom(store.getData(), { ...ROOM, name: "Where Dad slept" }, now()));
  const title = async () =>
    (await renderHook(() => useRoomTitle(store.getData().rooms.k!))).result.current;
  expect(await title()).toBe("Kitchen");
  await store.commit([patchMain(store.getData(), "settings", { discreet: true }, now())]);
  expect(await title()).toBeUndefined();
});
