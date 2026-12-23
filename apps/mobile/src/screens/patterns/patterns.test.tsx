import { applyChanges, emptyData, newSortDraft, saveSort } from "@clearing/core";
import type { Data, Rating10 } from "@clearing/core";
import { patternWords } from "@clearing/content/patterns";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { PatternsScreen } from "./index";

const mockPush = jest.fn();
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => ({ push: mockPush }),
}));
const mockNow = new Date("2027-06-19T20:00:00").getTime();
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));

function sorted(ratings: [guess: Rating10, peak: Rating10, end: Rating10][]): Data {
  return ratings.reduce((data, [predicted, peak, end], i) => {
    const at = mockNow - (ratings.length - i) * 86_400_000;
    const draft = newSortDraft(data, at, `s${i}`, { area: `Shelf ${i + 1}` });
    return applyChanges(data, saveSort(data, { ...draft, predicted, peak, end }, at));
  }, emptyData());
}

beforeEach(async () => {
  await store.erase();
  mockPush.mockClear();
});

it("says what will grow here before there is anything to show", async () => {
  await render(<PatternsScreen />);
  await fireEvent.press(screen.getByText(patternWords.empty.button));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: "/reflect/[date]",
    params: { date: "today" },
  });
});

it("two sorts are not a pattern, and it says what would make one", async () => {
  const data = sorted([
    [8, 5, 2],
    [7, 5, 3],
  ]);
  await store.commit(
    Object.values(data.sorts).map((value) => ({ collection: "sorts", id: value.id, value })),
  );
  await render(<PatternsScreen />);
  screen.getByText(patternWords.early.title);
  screen.getByText(patternWords.waitingFor({ unit: "sessions", have: 2, need: 3 }));
});

it("shows each guess against what happened, as a picture or as a list", async () => {
  const data = sorted([
    [8, 5, 2],
    [3, 6, 4],
    [7, 4, 1],
  ]);
  await store.commit(
    Object.values(data.sorts).map((value) => ({ collection: "sorts", id: value.id, value })),
  );
  await render(<PatternsScreen />);
  screen.getByText("2 of the last 3 times you rated it, sorting was easier than you guessed.");

  // The words above the picture start at the latest, and the arrows move them.
  screen.getByText("Shelf 3");
  await fireEvent.press(screen.getByLabelText(patternWords.guess.earlier));
  screen.getByText("Shelf 2");

  await fireEvent.press(screen.getAllByText(patternWords.showList)[0]!);
  screen.getByText(
    "June 17, Shelf 2. You guessed 3. The hardest moment was 6. At the end it was 4.",
  );
});
