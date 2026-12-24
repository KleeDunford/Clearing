import {
  addOwnWords,
  addRoom,
  applyChanges,
  emptyData,
  newSortDraft,
  rateRoom,
  saveSort,
} from "@clearing/core";
import type { Data, PauseRecord, Rating10 } from "@clearing/core";
import { patternWords } from "@clearing/content/patterns";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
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

const newPause = (id: string, createdAt: number): PauseRecord => ({
  id,
  createdAt,
  updatedAt: createdAt,
  journalDate: new Date(createdAt - 5 * 3_600_000).toLocaleDateString("en-CA"),
  item: "Lamp",
  photoId: null,
  place: "shop",
  route: "bought",
  price: null,
  answers: {},
  homeSpot: "",
  verdict: null,
  verdictChanged: false,
  beliefs: [],
  feeling: null,
  reframesSeen: [],
  reframeHelped: null,
  urgeBefore: null,
  urgeAfter: null,
  messageToSelf: "",
  outcome: "left",
  waitUntil: null,
  waitResult: null,
  practiceTrip: false,
});

beforeEach(async () => {
  await store.erase();
  mockPush.mockClear();
});

const put = (data: Data) =>
  store.commit(
    Object.values(data.sorts).map((value) => ({ collection: "sorts", id: value.id, value })),
  );

it("says one kind line before there is anything to show", async () => {
  await render(<PatternsScreen />);
  screen.getByText(patternWords.empty);
  await fireEvent.press(screen.getByText(patternWords.lookBack));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: "/reflect/[date]",
    params: { date: "today" },
  });
});

it("two sorts are not a pattern, and it doesn't say what is missing", async () => {
  await put(
    sorted([
      [8, 5, 2],
      [7, 5, 3],
    ]),
  );
  await render(<PatternsScreen />);
  screen.getByText(patternWords.even);
  expect(screen.queryByText(patternWords.lookBack)).toBeNull();
});

it("has one open, and the others as rows that open when they are pressed", async () => {
  await put(
    sorted([
      [8, 5, 2],
      [7, 6, 6],
      [7, 4, 1],
      [9, 5, 2],
    ]),
  );
  await render(<PatternsScreen />);
  screen.getByText("The last 4 times you said how it felt, sorting was easier than you guessed.");
  // Every pair the sentence is about, with the numbers for a screen reader and none on the page.
  expect(screen.getAllByLabelText(/^You guessed \d. The hardest moment was \d\.$/)).toHaveLength(4);
  expect(screen.queryByText("9", { includeHiddenElements: true })).toBeNull();
  const eased =
    "The hard feeling had come down by the end of a sort, 3 of the last 4 times you said how it felt.";
  const row = screen.getByRole("button", { name: `By the end of a sort. ${eased}` });
  expect(screen.queryByLabelText("The hardest moment was 5. At the end it was 2.")).toBeNull();
  await fireEvent.press(row);
  expect(screen.getAllByLabelText("The hardest moment was 5. At the end it was 2.")).toHaveLength(
    2,
  );
  await fireEvent.press(screen.getAllByText("Sort one small area")[0]!);
  expect(mockPush).toHaveBeenCalledWith("/sort");
  // They have seen it, so it stays from now on.
  expect(store.getData().profile.main?.patternsShown).toEqual(["eased"]);
});

it("says in words what is counted, and how a room was and is", async () => {
  const at = (days: number, hour: number) => mockNow - days * 86_400_000 + hour * 3_600_000;
  const pauses = [2, 5, 9].map((days, i) => ({
    ...newPause(`p${i}`, at(days, -19)),
    place: "online" as const,
  }));
  const room = { id: "r", name: "Bedroom", kind: "bedroom" as const, purpose: "" };
  const start = applyChanges(emptyData(), addRoom(emptyData(), room, at(60, 0)));
  const once = rateRoom(start, "r", 3, "", at(20, 0));
  const twice = rateRoom(applyChanges(start, once), "r", 1, "", at(10, 0));
  await store.commit([
    ...pauses.map((value) => ({ collection: "pauses" as const, id: value.id, value })),
    ...addRoom(emptyData(), room, at(60, 0)),
    ...once,
    ...twice,
  ]);
  await render(<PatternsScreen />);
  screen.getByText("Things have tempted you most often online.");
  screen.getByText(/when you used “Something is tempting me” and said where\./);
  screen.getByText(/at night, and mostly after midnight/);
  await fireEvent.press(
    screen.getByRole("button", {
      name: "Your rooms. The bedroom is harder to use than when you started.",
    }),
  );
  // Both answers on the page, and one way to the room, which says them too.
  screen.getByText("then");
  screen.getByText("now");
  await fireEvent.press(
    screen.getByRole("button", {
      name: "Bedroom. When you started: I can use it if I move things first. Now: I can’t use it for that right now.",
    }),
  );
  expect(mockPush).toHaveBeenCalledWith("/room/r");
});

it("shows the rule they made about it, in place of asking for one", async () => {
  const pauses = [2, 5, 9].map((days, i) => newPause(`p${i}`, mockNow - days * 86_400_000));
  await store.commit(
    pauses.map((value) => ({ collection: "pauses" as const, id: value.id, value })),
  );
  await render(<PatternsScreen />);
  await fireEvent.press(screen.getByText("Make a rule for stores"));
  expect(mockPush).toHaveBeenCalledWith("/notebook/rule?entry=new&about=place-shop");
  const rule = { id: "w", kind: "rule", text: "List first.", about: "place-shop" } as const;
  await act(() => store.commit(addOwnWords(store.getData(), rule, mockNow)));
  screen.getByText("“List first.”");
  expect(screen.queryByText("Make a rule for stores")).toBeNull();
});
