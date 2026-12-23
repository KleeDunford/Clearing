import { safetyWords } from "@clearing/content/safety";
import { safetyOf } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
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
  expect(screen.getByRole("button", { name: safetyWords.skip })).toBeTruthy();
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
