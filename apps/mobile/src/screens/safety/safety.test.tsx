import { safetyWords } from "@clearing/content/safety";
import {
  answerSafety,
  journalDateFor,
  safetyForToday,
  safetyOf,
  safetyStepsLeft,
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

const { item: words, items, answers } = safetyWords;
const now = Date.now();
const answerOf = (item: "paths" | "exits") => safetyOf(store.getData()).answers[item];

it("one answer is enough: it is saved, and it leads the list", async () => {
  mockParams = { ask: "all" };
  const questions = await render(<SafetyScreen />);
  expect(screen.getByRole("button", { name: "Skip" })).toBeTruthy();
  await press(answers.problem, "radio");
  await press("Close");
  expect(mockRouter.back).toHaveBeenCalled();
  expect(safetyOf(store.getData()).answers).toEqual({ exits: "problem" });
  await questions.unmount();

  mockParams = {};
  await render(<SafetyScreen />);
  screen.getByText(words.step(1, items.exits.fixes.length));
  screen.getByText(safetyWords.support.title);
  await press(safetyWords.list.start);
  expect(mockRouter.push).toHaveBeenCalledWith("/safety?item=exits");
});

it("has one step on the card; when it is done the next takes its place, and a slip can be undone", async () => {
  const { fixes } = items.paths;
  await store.erase();
  await commit(answerSafety(store.getData(), "paths", "problem", now));
  mockParams = { item: "paths" };
  await render(<SafetyScreen />);
  const left = () => safetyStepsLeft(store.getData(), "paths", fixes).length;
  screen.getByText(words.step(1, 5));
  screen.getByText(safetyWords.careful.first);

  setDoubleTap(450);
  await press(words.didIt);
  screen.getByText(words.step(2, 5));
  // The next one is under the same finger: the second half of a double tap does nothing.
  await press(words.didIt);
  setDoubleTap(0);
  expect(left()).toBe(4);

  await press(words.undoStep(1));
  screen.getByText(words.step(1, 5));
  expect(left()).toBe(5);

  // All of them are one row down, and one can be done out of turn.
  await press(words.all(5));
  await press(fixes[0]!, "checkbox");
  screen.getByText(words.step(2, 5));

  await press(words.notToday);
  expect(safetyForToday(store.getData(), journalDateFor(Date.now()))).toBeNull();
  expect(mockRouter.back).toHaveBeenCalled();
});

it("after the last step only their yes calls it fixed, and Not quite opens a step again", async () => {
  const { fixes, question, call } = items.exits;
  await store.erase();
  await commit(answerSafety(store.getData(), "exits", "problem", now));
  mockParams = { item: "exits" };
  await render(<SafetyScreen />);
  for (let i = 0; i < fixes.length; i++) await press(words.didIt);
  screen.getByText(question);
  expect(answerOf("exits")).toBe("problem");

  await press(words.notQuite);
  screen.getByText(call);
  await press(fixes[1]!.split(". ")[0]!);
  screen.getByText(words.step(2, fixes.length));
  expect(safetyStepsLeft(store.getData(), "exits", fixes)).toEqual([fixes[1]]);

  await press(words.didIt);
  await press(answers.ok);
  screen.getByText(words.fixedNote);
  expect(safetyOf(store.getData()).fixedAt.exits).toBeGreaterThan(0);
  await press(words.undo);
  expect(answerOf("exits")).toBe("problem");
});

it("shows the answer they gave as a row, and asks what they weren't sure of right there", async () => {
  await store.erase();
  await commit(answerSafety(store.getData(), "paths", "ok", now));
  mockParams = { item: "paths" };
  const sure = await render(<SafetyScreen />);
  await press(`${words.answer}. ${answers.ok}`);
  expect(mockRouter.push).toHaveBeenCalledWith("/safety?ask=paths");
  await sure.unmount();

  await commit(answerSafety(store.getData(), "paths", "unsure", now));
  await render(<SafetyScreen />);
  await press(answers.problem);
  expect(answerOf("paths")).toBe("problem");
  screen.getByText(words.step(1, 5));
});
