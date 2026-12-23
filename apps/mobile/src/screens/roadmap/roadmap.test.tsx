import { onramp } from "@clearing/content/onramp";
import { habitInFocus, patchMain, profileOf } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { RoadmapScreen } from ".";

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const NOW = new Date("2027-01-08T15:00:00").getTime();
const words = onramp.roadmap;
const profile = () => profileOf(store.getData());

beforeAll(() => setDoubleTap(0));
afterAll(() => setDoubleTap(450));
beforeEach(async () => {
  await store.erase();
  await store.commit([
    patchMain(
      store.getData(),
      "profile",
      { onrampDoneAt: NOW - 1000, roadmap: ["reflect", "pause", "sort", "place", "safe"] },
      NOW,
    ),
  ]);
});

const press = async (name: string) => {
  await act(async () => fireEvent.press(screen.getByRole("button", { name })));
};

test("a habit is settled when they say so, and it can be taken back", async () => {
  await render(<RoadmapScreen />);
  await press(words.settle);
  expect(profile().settled).toEqual(["reflect"]);
  expect(habitInFocus(store.getData())).toBe("pause");
  expect(screen.getByText(words.settled)).toBeTruthy();
  await press(words.undo);
  expect(profile().settled).toEqual([]);
  expect(habitInFocus(store.getData())).toBe("reflect");
});

test("with all five settled, each one can be picked up again", async () => {
  await render(<RoadmapScreen />);
  for (let i = 0; i < 5; i++) await press(words.settle);
  expect(habitInFocus(store.getData())).toBeNull();
  expect(screen.getByText(words.again(false))).toBeTruthy();
  await act(async () =>
    fireEvent.press(screen.getAllByRole("button", { name: words.unsettle })[2]!),
  );
  expect(habitInFocus(store.getData())).toBe("sort");
});

test("a habit changes places, and the open one follows the order", async () => {
  await render(<RoadmapScreen />);
  await press(words.reorder.open);
  await press(words.reorder.down(words.habits.reflect.title));
  expect(profile().roadmap.slice(0, 2)).toEqual(["pause", "reflect"]);
  expect(habitInFocus(store.getData())).toBe("pause");
});
