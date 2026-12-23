import { COURSE_DAYS } from "@clearing/content/course";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { saveCard } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { changed, setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { CourseDayScreen } from "./index";

// The root layout tells the guard when the page changes. Here, going back does.
const mockRouter = {
  back: jest.fn(() => changed()),
  canGoBack: () => true,
  push: jest.fn(),
  replace: jest.fn(),
};
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

/** Two quick taps, as an unsteady hand gives them, then a rest. */
const press = async (name: string, role: "button" | "radio" = "button") => {
  await fireEvent.press(screen.getByRole(role, { name }));
  const again = screen.queryByRole(role, { name });
  if (again) await fireEvent.press(again);
  await act(async () => jest.advanceTimersByTime(1000));
};
const saved = (id: string) => store.getData().course[id];
const titled = (title: string) => expect(screen.getByRole("header", { name: title })).toBeTruthy();

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date("2027-01-05T10:00:00") });
  jest.clearAllMocks();
  setDoubleTap(450);
  await store.erase();
});
afterEach(() => {
  setDoubleTap(0);
  jest.useRealTimers();
});

it("goes from card to card without needing answers, and finishes once", async () => {
  const { cards, closing } = COURSE_DAYS["me-1"]!;
  const { unmount } = await render(<CourseDayScreen id="me-1" />);
  await press(cards[0]!.button);
  await press(cards[1]!.button);
  titled(cards[2]!.title);

  // Closed and opened again: the same card.
  await unmount();
  const again = await render(<CourseDayScreen id="me-1" />);
  for (const [i, card] of [...cards.entries()].slice(2)) {
    titled(card.title);
    expect(saved("me-1")?.cardIndex).toBe(i);
    await press(card.button);
  }
  titled(learnWords.tomorrow.title);
  expect(screen.getByText(closing)).toBeTruthy();
  const finished = saved("me-1");
  expect(finished?.completedAt).toBeTruthy();
  expect(finished?.answers).toEqual({});
  expect(mockRouter.back).not.toHaveBeenCalled();

  // Read again: from the start, and nothing is written.
  await again.unmount();
  await render(<CourseDayScreen id="me-1" />);
  for (const card of cards) await press(card.button);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  expect(saved("me-1")).toBe(finished);
});

it("lets a thing change piles until the next one comes", async () => {
  const day = COURSE_DAYS["me-5"]!;
  const at = day.cards.findIndex((c) => c.blocks.some((b) => b.type === "sortGame"));
  const game = day.cards[at]!.blocks.find((b) => b.type === "sortGame")!;
  await store.commit(saveCard(store.getData(), day, at, {}, Date.now()));
  await render(<CourseDayScreen id="me-5" />);
  const [first, second] = game.piles as [string, string];

  await press(first, "radio");
  expect(screen.getByText(game.things[0]!.note)).toBeTruthy();
  await press(second, "radio");
  await press(lessonWords.game.next);
  expect(screen.getByText(game.things[1]!.name)).toBeTruthy();
  expect(saved("me-5")?.answers[game.id]).toEqual([second]);

  await press(lessonWords.game.skip);
  titled(day.cards[at + 1]!.title);
});
