import { outcomeLabels, pauseFinishDone, pauseWords, waitingWords } from "@clearing/content/pause";
import { list, newPauseDraft, savePause } from "@clearing/core";
import type { PauseDraft } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { commit, store } from "@/data";
import { deletePhoto } from "@/services/photos";
import { PauseFlow } from "./flow";
import { PauseScreen } from "./index";
import { WaitingScreen } from "./waiting";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock("@/services/photos", () => ({
  ...jest.requireActual<object>("@/services/photos"),
  deletePhoto: jest.fn(),
}));
let mockNow = 0;
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));

const words = pauseWords;
const press = (label: string) => fireEvent.press(screen.getByText(label));
const pauses = () => list(store.getData(), "pauses");

beforeEach(async () => {
  jest.clearAllMocks();
  mockNow = new Date("2027-01-05T10:00:00").getTime();
  await store.erase();
});

it("goes from the first tap to a saved answer, and lets them change it", async () => {
  await render(<PauseScreen />);
  await press("Quick pause");
  await fireEvent.changeText(screen.getByLabelText(words.item.itemLabel), "a blue lamp");
  await press(words.toChoice);
  await press(words.choice.save);
  screen.getByText(words.choice.missing);
  expect(pauses()).toEqual([]);

  await press(outcomeLabels.waiting.label);
  await press(words.choice.save);
  screen.getByText("It can wait");
  expect(pauses()).toMatchObject([
    { item: "a blue lamp", outcome: "waiting", waitUntil: "2027-01-06" },
  ]);
  expect(store.getData().drafts).toEqual({});

  await fireEvent.press(screen.getByLabelText("Back"));
  await press(outcomeLabels.took.label);
  await press(words.choice.save);
  expect(pauses()).toMatchObject([{ outcome: "took", waitUntil: null }]);
  await press(pauseFinishDone);
  expect(mockRouter.back).toHaveBeenCalled();
});

it("saves what is on screen when they come back to it and close", async () => {
  await render(<PauseScreen />);
  await press("Quick pause");
  await press(words.toChoice);
  await press(outcomeLabels.left.label);
  await press(words.choice.save);
  await fireEvent.press(screen.getByLabelText("Back"));
  await press(outcomeLabels.took.label);
  await fireEvent.press(screen.getByLabelText("Close"));
  expect(pauses()).toMatchObject([{ outcome: "took" }]);
  expect(mockRouter.back).toHaveBeenCalled();
});

it("lets go of a replaced photo only once the new one is saved", async () => {
  const draft: PauseDraft = {
    ...newPauseDraft(mockNow, "lamp"),
    outcome: "left",
    photoId: "old",
    trail: ["choice"],
  };
  const { multiSet } = jest.mocked(AsyncStorage);
  const works = multiSet.getMockImplementation()!;
  for (const saves of [false, true]) {
    multiSet.mockImplementation(works);
    await store.commit(savePause(store.getData(), draft, mockNow));
    if (!saves) multiSet.mockRejectedValue(new Error("no space left"));
    const shown = await render(<PauseFlow first={{ ...draft, photoId: "new" }} />);
    await press(words.choice.save);
    expect(pauses()).toMatchObject([{ photoId: "new" }]);
    if (saves) expect(deletePhoto).toHaveBeenCalledWith("old");
    else expect(deletePhoto).not.toHaveBeenCalled();
    await shown.unmount();
  }
});

it("keeps their place when the screen goes away", async () => {
  const first = await render(<PauseScreen />);
  await press("Think it through");
  await fireEvent.changeText(screen.getByLabelText(words.item.itemLabel), "a blue lamp");
  await press(words.next);
  await first.unmount();

  await render(<PauseScreen />);
  screen.getByText("a blue lamp");
  await press(words.resume.carryOn);
  screen.getByText(words.spot.title);
});

it("decides a waiting thing with one tap, and takes it back with one more", async () => {
  const draft: PauseDraft = {
    ...newPauseDraft(mockNow, "a", { length: "quick" }),
    item: "Red kettle",
    outcome: "waiting",
    waitUntil: "2027-01-06",
  };
  await commit(savePause(store.getData(), draft, mockNow));
  mockNow = new Date("2027-02-08T10:00:00").getTime();
  await render(<WaitingScreen />);
  screen.getByText("Red kettle");
  await press(waitingWords.left);
  expect(pauses()).toMatchObject([{ waitResult: "left" }]);
  await press(waitingWords.undo);
  expect(pauses()).toMatchObject([
    { outcome: "waiting", waitResult: null, waitUntil: "2027-01-06" },
  ]);
});
