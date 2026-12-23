import { roomWords } from "@clearing/content/rooms";
import { safetyWords } from "@clearing/content/safety";
import {
  activeRooms,
  answerSafety,
  journalDateFor,
  safetyForToday,
  safetyOf,
} from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { commit, store } from "@/data";
import { SafetyScreen } from ".";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const press = (name: string, role = "button") =>
  fireEvent.press(screen.getByRole(role as "button", { name }));

it("one answer is enough: it is saved, it leads the list, and it can be marked as fixed", async () => {
  mockParams = { ask: "all" };
  const questions = await render(<SafetyScreen />);
  expect(screen.getByRole("button", { name: "Skip" })).toBeTruthy();
  await press(safetyWords.answers.problem, "radio");
  await press("Close");
  expect(mockRouter.back).toHaveBeenCalled();
  expect(safetyOf(store.getData()).answers).toEqual({ exits: "problem" });
  await questions.unmount();

  mockParams = {};
  const list = await render(<SafetyScreen />);
  expect(screen.getByText(safetyWords.items.exits.fixes[0]!)).toBeTruthy();
  expect(screen.getByText(safetyWords.support.reasons.exits)).toBeTruthy();
  await list.unmount();

  mockParams = { item: "exits" };
  await render(<SafetyScreen />);
  setDoubleTap(450);
  await press(safetyWords.item.fixed);
  expect(screen.getByText(safetyWords.item.fixedNote)).toBeTruthy();
  expect(safetyOf(store.getData()).fixedAt.exits).toBeGreaterThan(0);

  // The buttons have moved under the finger: the second half of a double tap does nothing.
  await press(safetyWords.item.undo);
  setDoubleTap(0);
  expect(safetyOf(store.getData()).answers.exits).toBe("ok");
});

it("shows one step at a time, asks after each, and lets go of the day with Not today", async () => {
  const { fixes, question } = safetyWords.items.paths;
  await store.erase();
  await commit(answerSafety(store.getData(), "paths", "problem", Date.now()));
  mockParams = { item: "paths" };
  await render(<SafetyScreen />);

  await press(safetyWords.item.didIt);
  screen.getByText(question);
  await press(safetyWords.item.notYet);
  // The one that is done is in the list, with its tick. The next one has the card.
  expect(screen.getByRole("checkbox", { name: fixes[0]!, checked: true })).toBeTruthy();
  expect(screen.queryByRole("checkbox", { name: fixes[1]! })).toBeNull();
  screen.getByText(fixes[1]!);

  await press(safetyWords.item.notToday);
  expect(safetyForToday(store.getData(), journalDateFor(Date.now()))).toBeNull();
  expect(mockRouter.back).toHaveBeenCalled();

  await press(safetyWords.item.didIt);
  await press(safetyWords.answers.ok);
  expect(safetyOf(store.getData()).answers.paths).toBe("ok");
});

it("puts steps in a room that isn't there yet", async () => {
  mockParams = { item: "stove" };
  await store.erase();
  await commit(answerSafety(store.getData(), "stove", "problem", Date.now()));
  await render(<SafetyScreen />);
  await press(safetyWords.addToRoom.button);
  await press(roomWords.picker.first);
  await press("Kitchen", "radio");
  await press(roomWords.picker.add);
  await press(safetyWords.addToRoom.save("Kitchen"));
  const [kitchen] = activeRooms(store.getData());
  expect(kitchen!.steps).toMatchObject([
    { text: safetyWords.items.stove.fixes[0], safety: true, doneAt: null },
  ]);
});
