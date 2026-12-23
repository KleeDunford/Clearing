import {
  lengthLabels,
  outcomeLabels,
  pauseFinishDone,
  pauseWords,
  placeLabels,
  waitingWords,
} from "@clearing/content/pause";
import { addOwnWords, draftOf, keepDraft, list, newPauseDraft, savePause } from "@clearing/core";
import type { PauseDraft } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { deletePhoto } from "@/services/photos";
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

const answerSpot = () => press(words.spot.choices.no.label);

it("goes from one question to a saved answer, takes a name after, and lets them change it", async () => {
  await render(<PauseScreen />);
  await answerSpot();
  screen.getByText("You said there’s no empty spot for it yet.");
  await press(words.choice.save);
  screen.getByText(words.choice.missing);
  expect(pauses()).toEqual([]);

  await press(outcomeLabels.waiting.label);
  // Nobody has said where they are, so no day is picked for them.
  await press(words.choice.save);
  screen.getByText(words.choice.missingDate);
  await press(words.choice.days.tomorrow);
  await press(words.choice.save);
  screen.getByText("It can wait");
  expect(pauses()).toMatchObject([
    { item: "", outcome: "waiting", waitUntil: "2027-01-06", answers: { whereLive: "no" } },
  ]);
  await fireEvent.changeText(screen.getByLabelText(words.notes.waiting.itemLabel), "a blue lamp");
  await press(placeLabels.curbside.label);

  await fireEvent.press(screen.getByLabelText("Back"));
  await press(outcomeLabels.took.label);
  await press(words.choice.save);
  expect(pauses()).toMatchObject([
    { item: "a blue lamp", place: "curbside", outcome: "took", waitUntil: null },
  ]);
  await press(pauseFinishDone);
  expect(mockRouter.back).toHaveBeenCalled();
});

it("saves the name they typed last, even when they are gone at once", async () => {
  const shown = await render(<PauseScreen />);
  await answerSpot();
  await press(outcomeLabels.left.label);
  await press(words.choice.save);
  await fireEvent.changeText(screen.getByLabelText(words.notes.itemLabel), "kite");
  await shown.unmount();
  expect(pauses()).toMatchObject([{ item: "kite", outcome: "left" }]);
});

it("saves what is on screen when they come back to it and leave from there", async () => {
  await render(<PauseScreen />);
  await answerSpot();
  await press(outcomeLabels.left.label);
  await press(words.choice.save);
  await fireEvent.press(screen.getByLabelText("Back"));
  await press(outcomeLabels.took.label);
  await fireEvent.press(screen.getByLabelText("Back"));
  await fireEvent.press(screen.getByLabelText("Back"));
  expect(pauses()).toMatchObject([{ outcome: "took" }]);
  expect(mockRouter.back).toHaveBeenCalled();
});

it("shows their own rule over the choices", async () => {
  const rule = { id: "r", kind: "rule", text: "Nothing free before lunch" } as const;
  await commit(addOwnWords(store.getData(), rule, mockNow));
  await render(<PauseScreen />);
  await answerSpot();
  screen.getByText("“Nothing free before lunch”");
});

it("lets go of a replaced photo only once the new one is saved", async () => {
  const draft: PauseDraft = {
    ...newPauseDraft(mockNow, "lamp", { length: "full" }),
    outcome: "left",
    photoId: "old",
    trail: ["item", "choice"],
  };
  const { multiSet } = jest.mocked(AsyncStorage);
  const works = multiSet.getMockImplementation()!;
  for (const saves of [false, true]) {
    multiSet.mockImplementation(works);
    await store.commit(savePause(store.getData(), draft, mockNow));
    await store.commit(keepDraft(store.getData(), "pause", { ...draft, photoId: "new" }, mockNow));
    const shown = await render(<PauseScreen />);
    await press(words.start.carryOn);
    if (!saves) multiSet.mockRejectedValue(new Error("no space left"));
    await press(words.choice.save);
    expect(pauses()).toMatchObject([{ photoId: "new" }]);
    if (saves) expect(deletePhoto).toHaveBeenCalledWith("old");
    else expect(deletePhoto).not.toHaveBeenCalled();
    await shown.unmount();
  }
});

it("keeps their place when the screen goes away, through a quick one in between", async () => {
  const kept = () => draftOf<PauseDraft>(store.getData(), "pause")?.item;
  const first = await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await fireEvent.changeText(screen.getByLabelText(words.item.itemLabel), "a blue lamp");
  await press("Continue");
  await first.unmount();

  mockNow += 60_000;
  const quick = await render(<PauseScreen />);
  await answerSpot();
  await press(outcomeLabels.left.label);
  await press(words.choice.save);
  await quick.unmount();
  expect(kept()).toBe("a blue lamp");

  await render(<PauseScreen />);
  screen.getByText("“a blue lamp”");
  await press(lengthLabels.trip.label);
  screen.getByText(words.resume.title);
  await press(words.resume.carryOn);
  screen.getByText(words.spot.title);
});

it("says when a price can’t be read, and doesn’t pass it over", async () => {
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await press(placeLabels.shop.label);
  await fireEvent.changeText(screen.getByLabelText(words.item.priceLabel), "2 for 5");
  await press("Continue");
  screen.getByText(words.item.priceNeeds);
  await fireEvent.changeText(screen.getByLabelText(words.item.priceLabel), "12.50");
  await press("Continue");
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

it("moves a thing up when its day comes while the page is open, and asks about it", async () => {
  const draft: PauseDraft = {
    ...newPauseDraft(mockNow, "a"),
    item: "Red kettle",
    place: "curbside",
    outcome: "waiting",
    waitUntil: "2027-01-06",
  };
  await commit(savePause(store.getData(), draft, mockNow));
  await render(<WaitingScreen />);
  screen.getByText(waitingWords.laterTitle);
  mockNow = new Date("2027-01-06T10:00:00").getTime();
  // The phone wakes up with the page still open.
  const woken = jest.mocked(AppState.addEventListener).mock.calls.map(([, listen]) => listen);
  await act(() => woken.forEach((listen) => listen("active")));
  screen.getByText(waitingWords.dueTitle);
  await press("Red kettle");
  await press(waitingWords.gone);
  screen.getByText(waitingWords.done.gone);
  expect(pauses()).toMatchObject([{ waitResult: "left" }]);
});
