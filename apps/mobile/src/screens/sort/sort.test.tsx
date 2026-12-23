import { list, sortedFor } from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { reframeWords } from "@clearing/content/reframes";
import { safetyWords } from "@clearing/content/safety";
import { sortWords } from "@clearing/content/sort";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { store } from "@/data";
import { SortScreen } from "./index";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};
// Its own test is beside it. Here every tap is meant.
jest.mock("@/components/steady", () => ({
  Steady: ({ children }: { children: ReactNode }) => children,
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
  Stack: { Screen: () => null },
}));
let mockNow = 0;
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));
const mockAwake = { on: jest.fn(async () => {}), off: jest.fn(async () => {}) };
jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: () => mockAwake.on(),
  deactivateKeepAwake: () => mockAwake.off(),
}));

const words = sortWords;
const minutes = (n: number) => (mockNow += n * 60_000);
const press = (label: string) => fireEvent.press(screen.getByText(label));
const rate = (question: string, n: number) =>
  fireEvent.press(within(screen.getByLabelText(question)).getByText(String(n)));
const draft = () => store.getData().drafts.sort?.value as SortDraft;

beforeEach(async () => {
  jest.clearAllMocks();
  mockNow = new Date("2027-01-05T10:00:00").getTime();
  mockParams = { area: "Kitchen drawer" };
  await store.erase();
});

async function startSorting(guess: number) {
  await press(words.next);
  await rate(words.guess.ratingLabel, guess);
  await press(words.guess.next);
}

it("saves what they said, with the plan and the box, in one record", async () => {
  await render(<SortScreen />);
  await startSorting(7);
  expect(mockAwake.on).toHaveBeenCalled();
  expect(mockAwake.off).not.toHaveBeenCalled();
  minutes(12);
  await press(words.sorting.stuck);
  await press(reframeWords.helps);
  await press(words.sorting.done);
  expect(mockAwake.off).toHaveBeenCalled();

  await rate(words.after.peakLabel, 5);
  await rate(words.after.endLabel, 2);
  await press("Let go");
  await press("Maybe");
  await press(words.next);
  screen.getByText(/You guessed 7. The hardest moment was 5/);
  await fireEvent.changeText(screen.getByLabelText(words.notes.hardestLabel), "The blue bowl");
  await press(words.next);
  await press(words.plan.next);
  await press(words.maybe.next);
  screen.getByText("That's enough for today");

  const data = store.getData();
  const [saved] = list(data, "sorts");
  expect(list(data, "sorts")).toHaveLength(1);
  expect(saved).toMatchObject({
    area: "Kitchen drawer",
    actualSeconds: 720,
    predicted: 7,
    peak: 5,
    end: 2,
    hardest: "The blue bowl",
    letGoPlan: { done: false },
  });
  expect(saved!.reframeHelped).toBeTruthy();
  expect(data.maybeBoxes[saved!.maybeBoxId!]).toMatchObject({ label: "Kitchen drawer" });
  expect(data.drafts).toEqual({});
});

it("keeps their place when the screen goes away, and doesn't count the time they were gone", async () => {
  const first = await render(<SortScreen />);
  await startSorting(4);
  minutes(3);
  await first.unmount();
  expect(draft().timer.startedAt).toBeNull();

  minutes(40);
  const second = await render(<SortScreen />);
  screen.getByText("Kitchen drawer");
  await press(words.resume.carryOn);
  minutes(2);
  await fireEvent.press(screen.getByLabelText("Close"));
  await press(words.close.keep);
  expect(sortedFor(draft().timer, mockNow)).toBe(5 * 60_000);
  expect(mockRouter.back).toHaveBeenCalled();
  await second.unmount();

  await render(<SortScreen />);
  await press(words.resume.startOver);
  screen.getByText(words.area.title);
  expect(store.getData().drafts).toEqual({});
});

it("says what to do with a needle, a gun or a bottle of cleaner while the sorting is going on", async () => {
  await render(<SortScreen />);
  await startSorting(3);
  const { title, items } = safetyWords.found;
  expect(screen.queryByText(items[0]!.what)).toBeNull();
  await press(title);
  for (const { what, how } of items) {
    screen.getByText(what);
    screen.getByText(how);
  }
});

it("asks nothing and keeps nothing when they only looked, even with the area filled in", async () => {
  const shown = await render(<SortScreen />);
  await fireEvent.press(screen.getByLabelText("Close"));
  expect(mockRouter.back).toHaveBeenCalled();
  expect(screen.queryByText(words.close.title)).toBeNull();
  await shown.unmount();
  expect(store.getData().drafts).toEqual({});
});

it("stops the time when they take a break from too much", async () => {
  await render(<SortScreen />);
  await startSorting(6);
  minutes(3);
  await press(words.sorting.tooMuch.open);
  await press(words.sorting.tooMuch.rest);
  screen.getByText(words.sorting.pausedAt(3));
  expect(draft().timer.startedAt).toBeNull();
});

it("offers help after a hard one, and a later change goes into the same record", async () => {
  const shown = await render(<SortScreen />);
  await startSorting(3);
  await press(words.sorting.tooMuch.open);
  await press(words.sorting.tooMuch.stop);
  await rate(words.after.peakLabel, 9);
  await rate(words.after.endLabel, 9);
  screen.getByText(words.after.stillHard);
  await press(words.after.toEnd);
  screen.getByText("That was a hard one");
  await press(words.after.helpLink);
  expect(mockRouter.push).toHaveBeenCalledWith("/help");

  await fireEvent.press(screen.getByLabelText("Back"));
  await rate(words.after.endLabel, 6);
  await act(() => shown.unmount());
  expect(list(store.getData(), "sorts")).toMatchObject([{ peak: 9, end: 6, stoppedEarly: true }]);
  expect(store.getData().drafts).toEqual({});
});
