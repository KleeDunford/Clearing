import { roomWords } from "@clearing/content/rooms";
import { addRoom, applyChanges, emptyData, gladeOf, latestRating, rateRoom } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { RoomScreen } from "./room";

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
  await press("Next");
  await press("Cook dinner at the stove", "radio");
  await press("Next");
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
  // Once, on the room's own page. A tick in the panel would look like a step that is done.
  expect(screen.getAllByRole("checkbox", { name: first!.text })).toHaveLength(1);

  const texts = () => store.getData().rooms.k!.steps.map((s) => s.text);
  await press(second!.text, "checkbox");
  expect(texts()).toEqual([first!.text, second!.text]);
  await fireEvent.press(screen.getAllByRole("checkbox", { name: second!.text }).at(-1)!);
  expect(texts()).toEqual([first!.text]);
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
  expect(screen.getByText(/there's a path to the pond now/)).toBeTruthy();

  await press("Back");
  await press(roomWords.rate.levels[1], "radio");
  await press("Save");
  expect(screen.getByText(roomWords.rate.saved.harder.body)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(roomWords.rate.note.label), "Boxes came");
  await press("Done");

  expect(latestRating(store.getData(), "k")).toMatchObject({ use: 1, note: "Boxes came" });
  expect(gladeOf(store.getData()).areas).toContain("pond");
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});
