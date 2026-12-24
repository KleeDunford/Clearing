import { letterWords, safetyAnswers, safetyWords } from "@clearing/content/safety";
import {
  addDays,
  addRoom,
  addStep,
  answerSafety,
  createMaybeBox,
  doLetterStep,
  doSafetyStep,
  formatDate,
  journalDateFor,
  SAFETY_PLACES,
  safetyForToday,
  safetyOf,
  safetyStepsLeft,
  saveLetter,
  sayHowItWent,
} from "@clearing/core";
import type { SafetyAnswer, SafetyItem } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Reveal } from "@/components/reveal";
import { setDoubleTap } from "@/components/steady";
import { commit, store } from "@/data";
import { startingWords } from "../share/messages";
import { SafetyScreen } from ".";
import { SendListScreen } from "./send";
import { asText, listToSend } from "./send-text";
import { StepCard } from "./step-card";
import { inTwo } from "./step-now";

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

const { item: words, items, did } = safetyWords;
const now = Date.now();
const answerOf = (item: "paths" | "exits" | "housing") => safetyOf(store.getData()).answers[item];
const today = () => journalDateFor(Date.now());
/** The first sentence of a step: what the card says there is to do. */
const what = (fix: string) => inTwo(fix)[0];

const doAll = async (fixes: readonly string[]) => {
  for (let i = 0; i < fixes.length; i++) await press(did.label);
};

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await store.erase();
});

it("one answer is enough: it is saved, and it leads the list", async () => {
  mockParams = { ask: "all" };
  const questions = await render(<SafetyScreen />);
  expect(screen.getByRole("button", { name: "Skip" })).toBeTruthy();
  await press("No", "radio");
  await press("Close");
  expect(mockRouter.back).toHaveBeenCalled();
  expect(safetyOf(store.getData()).answers).toEqual({ exits: "problem" });
  await questions.unmount();

  mockParams = {};
  await render(<SafetyScreen />);
  screen.getByText(words.step(1, items.exits.fixes.length));
  await press(safetyWords.support.button);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/help?need=person");
  await press(safetyWords.list.start);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety?item=exits");
});

it("has one step on the card; when it is done the next takes its place, and a slip can be undone", async () => {
  const { fixes } = items.paths;
  await commit(answerSafety(store.getData(), "paths", "problem", now));
  mockParams = { item: "paths" };
  await render(<SafetyScreen />);
  const left = () => safetyStepsLeft(store.getData(), "paths", fixes).length;
  screen.getByText(words.step(1, 5));
  screen.getByText(what(fixes[0]!));
  screen.getByText(safetyWords.careful.first);

  setDoubleTap(450);
  await press(did.label);
  screen.getByText(did.next);
  screen.getByText(what(fixes[1]!));
  // The next one is under the same finger: the second half of a double tap does nothing.
  await press(did.label);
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
  expect(safetyForToday(store.getData(), today())).toBeNull();
  expect(mockRouter.back).toHaveBeenCalled();
});

it("a press on the card brings its new words into sight, and a tick somewhere else leaves the page", async () => {
  const { fixes } = items.paths;
  await commit(answerSafety(store.getData(), "paths", "problem", now));
  const show = jest.fn();
  await render(
    <Reveal value={show}>
      <StepCard item="paths" heading={{ current: null }} />
    </Reveal>,
  );
  show.mockClear();
  await act(async () => commit(doSafetyStep(store.getData(), "paths", fixes[0]!, now)));
  screen.getByText(what(fixes[1]!));
  expect(show).not.toHaveBeenCalled();
  await press(did.label);
  screen.getByText(what(fixes[2]!));
  expect(show).toHaveBeenCalledTimes(1);
  expect(show).toHaveBeenLastCalledWith(expect.anything(), true);
});

it("after the last step there is one question, and only their yes calls it right", async () => {
  const { fixes, call } = items.exits;
  await commit(answerSafety(store.getData(), "exits", "problem", now));
  mockParams = { item: "exits" };
  await render(<SafetyScreen />);
  await doAll(fixes);
  screen.getByText(did.last);
  expect(answerOf("exits")).toBe("problem");

  // Who to call is open now, and the steps can be gone through again.
  await press(did.notQuite);
  screen.getByText(did.stays);
  screen.getByText(call);
  screen.getByText(words.step(1, fixes.length));

  await doAll(fixes);
  await press(did.yes);
  screen.getByText(words.fixedNote);
  expect(safetyOf(store.getData()).fixedAt.exits).toBeGreaterThan(0);
  await press(words.undo);
  expect(answerOf("exits")).toBe("problem");
});

it("shows the answer they gave as a row, and asks what they weren't sure of right there", async () => {
  const { question } = items.paths;
  await commit(answerSafety(store.getData(), "paths", "ok", now));
  mockParams = { item: "paths" };
  const sure = await render(<SafetyScreen />);
  await press(`${words.answer}. ${question} Yes`);
  expect(mockRouter.push).toHaveBeenCalledWith("/safety?ask=paths");
  await sure.unmount();

  await commit(answerSafety(store.getData(), "paths", "unsure", now));
  await render(<SafetyScreen />);
  // Choosing only chooses.
  await press("No", "radio");
  expect(answerOf("paths")).toBe("unsure");
  await press(safetyWords.save);
  expect(answerOf("paths")).toBe("problem");
  screen.getByText(words.step(1, 5));
});

it("a look that ends in I'm not sure leads to who can help, and isn't asked again that day", async () => {
  await commit(answerSafety(store.getData(), "paths", "unsure", now));
  mockParams = { item: "paths" };
  await render(<SafetyScreen />);
  // Nothing is filled in for them.
  for (const { label } of safetyAnswers("paths"))
    expect(screen.getByRole("radio", { name: label })).not.toBeChecked();
  await press("I’m not sure", "radio");
  await press(safetyWords.save);
  screen.getByText(did.stays);
  screen.getByText(items.paths.call);
  expect(screen.queryByText(items.paths.question)).toBeNull();
  expect(answerOf("paths")).toBe("unsure");
  expect(safetyForToday(store.getData(), today())).toBeNull();
  await press(words.back);
  expect(mockRouter.back).toHaveBeenCalled();
});

it("asks who a letter is from and which day, and then helps with one step at a time", async () => {
  mockParams = { item: "housing" };
  await render(<SafetyScreen />);
  const { ask } = letterWords;
  await press(ask.who.landlord, "radio");
  await press("No", "radio");
  await press(ask.save);
  screen.getByText(letterWords.first);
  const steps = letterWords.steps({ from: "landlord", day: null });
  screen.getByText(steps.note.do);
  await press(steps.note.button!);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/share?say=letter");

  await press(did.label);
  screen.getByText(steps.names.do);
  // Nothing from a court for a landlord's letter.
  await press(letterWords.step.all(3));
  expect(screen.queryByText(steps.clerk.do)).toBeNull();

  await press(letterWords.settle);
  screen.getByText(letterWords.settled.title("landlord", false));
  expect(answerOf("housing")).toBe("ok");
});

it("has a button to help only where there is something to help with", async () => {
  mockParams = { item: "housing" };
  await commit(saveLetter(store.getData(), { from: "court", day: null }, now));
  await render(<SafetyScreen />);
  const named = () => screen.getAllByRole("button").every((b) => !!b.props.accessibilityLabel);
  const steps = letterWords.steps({ from: "court", day: null });
  screen.getByText(steps.clerk.do);
  expect(named()).toBe(true);
  await press(did.label);
  screen.getByText(steps.legal.do);
  await press(did.label);
  screen.getByText(steps.answer.do);
  expect(named()).toBe(true);
});

it("asks once how the day went, and They're coming back keeps the letter open", async () => {
  const letter = { from: "city" as const, day: addDays(today(), 1) };
  await commit(saveLetter(store.getData(), letter, now));
  const tomorrow = addDays(today(), 2);
  const after = jest.spyOn(Date, "now").mockReturnValue(new Date(`${tomorrow}T10:00`).getTime());
  mockParams = { item: "housing" };
  await render(<SafetyScreen />);
  screen.getByText(letterWords.went.title("city", letter.day));
  await press(letterWords.went.options("city")[1]!.label, "radio");
  await press(letterWords.went.save);
  screen.getByText(letterWords.went.said.back);
  expect(answerOf("housing")).toBe("problem");
  // Nothing about the visit that is over, and each button is there once.
  expect(screen.queryByText(letterWords.first)).toBeNull();
  expect(screen.queryByRole("button", { name: /^All \d steps$/ })).toBeNull();
  expect(screen.queryByRole("button", { name: did.label })).toBeNull();
  screen.getByRole("button", { name: letterWords.settle });
  await press(letterWords.newDay);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety/letter?edit=day");
  after.mockRestore();
});

it("a new day is a calendar alone, and from Today the letter's page takes its place", async () => {
  const day = addDays(today(), 1);
  await commit(saveLetter(store.getData(), { from: "city", day }, now));
  const data = store.getData();
  await commit(sayHowItWent(data, "back", now));
  mockParams = { item: "housing", edit: "new" };
  await render(<SafetyScreen />);
  screen.getByText(letterWords.newDay);
  expect(screen.queryByText(letterWords.ask.from)).toBeNull();
  await press(formatDate(today()), "radio");
  await press(letterWords.ask.save);
  expect(safetyOf(store.getData()).letters?.at(-1)).toMatchObject({ from: "city", day: today() });
  expect(mockRouter.replace).toHaveBeenLastCalledWith("/safety/letter");
});

it("after another day it says which Maybe box moved, and whom to tell", async () => {
  const [old, day] = [addDays(today(), 8), addDays(today(), 10)];
  await commit(saveLetter(store.getData(), { from: "landlord", day: old }, now));
  for (const step of ["note", "names", "someone", "list"] as const)
    await commit(doLetterStep(store.getData(), step, now));
  const box = { id: "b", label: "coats", revisitOn: addDays(old, -1) };
  await commit(createMaybeBox(store.getData(), box, now));
  mockParams = { item: "housing" };
  await render(<SafetyScreen />);
  screen.getByText(letterWords.step.done);
  await act(async () => commit(saveLetter(store.getData(), { from: "landlord", day }, now)));
  screen.getByText(letterWords.day("landlord", day, today()));
  screen.getByText(letterWords.movedBoxes(["coats"], addDays(day, -1)));
  screen.getByText("Tell the person you asked.");
  await press("Write to them");
  expect(startingWords("letterCompany", store.getData(), now)).toBe(
    letterWords.company({ from: "landlord", day }, old),
  );
});

it("with every step done it leads to the safety list, and then to a room", async () => {
  await commit(saveLetter(store.getData(), { from: "unsure", day: null }, now));
  for (const step of ["who", "legal", "names", "list"] as const)
    await commit(doLetterStep(store.getData(), step, now));
  await commit(answerSafety(store.getData(), "stove", "problem", now));
  mockParams = { item: "housing" };
  await render(<SafetyScreen />);
  await press(letterWords.list);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety");
  await act(async () => commit(answerSafety(store.getData(), "stove", "ok", now)));
  await press(letterWords.rooms.openAll);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/rooms");
  const room = { id: "l", kind: "living", name: "Living room", purpose: "" } as const;
  await act(async () => commit(addRoom(store.getData(), room, now)));
  screen.getByText(letterWords.rooms.start("Living room"));
  await act(async () =>
    commit(addStep(store.getData(), "l", { id: "s", text: "One seat.", safety: false }, now)),
  );
  screen.getByText(letterWords.rooms.next("Living room", "One seat."));
  await press(letterWords.rooms.open);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/room/l");
});

it("on the day it holds out the list, with what they wrote, and no step", async () => {
  const letter = { from: "landlord" as const, day: today(), about: "10 in the morning" };
  await commit(saveLetter(store.getData(), letter, now));
  mockParams = { item: "housing" };
  await render(<SafetyScreen />);
  screen.getByText("Inspection today");
  screen.getByText("10 in the morning");
  expect(screen.queryByText(letterWords.first)).toBeNull();
  expect(screen.queryByRole("button", { name: did.label })).toBeNull();
  await press(letterWords.show);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety/send");
});

it("a list that is mostly empty offers its questions first, and can still be sent", async () => {
  const { send } = safetyWords;
  const empty = await render(<SendListScreen />);
  await press(send.answer);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety?ask=rest");
  await empty.unmount();
  await commit(answerSafety(store.getData(), "paths", "problem", now));
  const some = await render(<SendListScreen />);
  screen.getByText(send.mostlyEmpty);
  screen.getByRole("button", { name: send.answer });
  screen.getByRole("button", { name: send.copy });
  await some.unmount();
  for (const item of SAFETY_PLACES.slice(0, 5))
    await commit(answerSafety(store.getData(), item, "ok", now));
  await render(<SendListScreen />);
  expect(screen.queryByRole("button", { name: send.answer })).toBeNull();
});

it("no two buttons on the list have the same name", async () => {
  await commit(answerSafety(store.getData(), "exits", "problem", now));
  await commit(doSafetyStep(store.getData(), "exits", items.exits.fixes[0]!, now));
  await render(<SafetyScreen />);
  const names = screen.getAllByRole("button").map((b) => b.props.accessibilityLabel as string);
  expect(new Set(names).size).toBe(names.length);
  await press(safetyWords.list.carryOn);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety?ask=rest");
});

it("sends what is right and what is being worked on, and nothing about a letter", async () => {
  const say = (item: SafetyItem, answer: SafetyAnswer) =>
    commit(answerSafety(store.getData(), item, answer, now));
  await say("stove", "problem");
  await say("stove", "ok");
  await say("paths", "problem");
  await say("bed", "unsure");
  await commit(saveLetter(store.getData(), { from: "landlord", day: null }, now));
  const text = asText(listToSend(store.getData(), today(), true));
  expect(text).toContain("The stove is clear (since ");
  expect(text).toContain("The path to the door");
  expect(text).not.toMatch(/bed|letter|landlord/i);
  expect(asText(listToSend(store.getData(), today(), false))).not.toContain("path");
});
