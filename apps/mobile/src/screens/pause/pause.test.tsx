import { kitWords } from "@clearing/content/kit";
import {
  lengthLabels,
  noNameAt,
  outcomeLabels,
  pauseFinishDone,
  pauseWords,
  placeLabels,
  waitingWords,
} from "@clearing/content/pause";
import { hopeWords } from "@clearing/content/reframes";
import {
  addOwnWords,
  draftOf,
  hopeOf,
  keepDraft,
  list,
  newPauseDraft,
  patchMain,
  profileOf,
  savePause,
} from "@clearing/core";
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

/** Choosing never turns the page: they press Continue. */
const answerSpot = async (said: "yes" | "no" = "no") => {
  await press(words.spot.choices[said].label);
  screen.getByText(words.start.title);
  await press(kitWords.next);
};
const choose = async (outcome: "left" | "took" | "waiting") => {
  await press(outcomeLabels[outcome].label);
  await press(words.choice.save);
};
/** One that is waiting since January 5, for the list. */
const waitingSince = (patch: Partial<PauseDraft>): PauseDraft => ({
  ...newPauseDraft(mockNow, "a", { length: "quick" }),
  item: "Red kettle",
  outcome: "waiting",
  waitUntil: "2027-01-06",
  ...patch,
});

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
  // It says what is true: Today has it. This phone's reminder is off.
  screen.getByText(/on Today when you open Clearing tomorrow\. There’s no alert/);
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
  await choose("left");
  await fireEvent.changeText(screen.getByLabelText(words.notes.itemLabel), "kite");
  await shown.unmount();
  expect(pauses()).toMatchObject([{ item: "kite", outcome: "left" }]);
});

it("saves what is on screen when they come back to it and leave from there", async () => {
  await render(<PauseScreen />);
  await answerSpot();
  await choose("left");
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
  await choose("left");
  await quick.unmount();
  expect(kept()).toBe("a blue lamp");

  await render(<PauseScreen />);
  screen.getByText("“a blue lamp”");
  await press(lengthLabels.trip.label);
  screen.getByText(words.resume.title);
  await press(words.resume.carryOn);
  screen.getByText(words.questions.title);
});

it("says when a price can’t be read, and takes a comma for the point", async () => {
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await press(placeLabels.shop.label);
  await press(words.item.more);
  const price = () => screen.getByLabelText(words.item.priceLabel);
  for (const unclear of ["2 for 5", "-3"]) {
    await fireEvent.changeText(price(), unclear);
    await press("Continue");
    screen.getByText(words.item.priceNeeds);
  }
  await fireEvent.changeText(price(), "12,50");
  await press("Continue");
  screen.getByText(words.questions.title);
  await press(words.toChoice);
  await choose("left");
  expect(pauses()).toMatchObject([{ price: 12.5 }]);
});

it("goes back to the first page from the long way with what they typed, and on again with it", async () => {
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await fireEvent.changeText(screen.getByLabelText(words.item.itemLabel), "Kettle");
  await fireEvent.press(screen.getByLabelText("Back"));
  screen.getByText(words.start.title);
  // It is the one they were in a moment ago, not "one before".
  expect(screen.queryByText(words.start.carryOn)).toBeNull();
  await press(lengthLabels.full.label);
  expect(screen.getByLabelText(words.item.itemLabel).props.value).toBe("Kettle");
});

it("leaves a question on the page once it is answered", async () => {
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await press("Continue");
  const ask = words.questions.ask;
  await fireEvent.press(screen.getAllByText("Yes")[0]!);
  screen.getByText(ask.whereLive);
  screen.getByLabelText(words.spot.spotLabel);
  screen.getByText(ask.replacesLost);
});

it("stops at the choice once the answers are in, and goes on to the pull only when asked", async () => {
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await press("Continue");
  await press("Continue");
  screen.getByText(words.choice.title);
  screen.getByText(outcomeLabels.took.label);
  await press(words.toTalk);
  screen.getByText(words.urge.title);
  await press(words.toChoice);
  // The second time round there is nothing further to go on to.
  expect(screen.queryByText(words.toTalk)).toBeNull();
});

it("asks what could leave when there is no spot, and puts that on the plan", async () => {
  await render(<PauseScreen />);
  await answerSpot();
  await choose("took");
  screen.getByText("It’s coming home");
  // No praise for the habit here.
  expect(screen.queryByText(/habit/)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(words.makeRoom.label), "the old lamp");
  await press(words.makeRoom.plan);
  screen.getByText(words.makeRoom.said);
  expect(pauses()).toMatchObject([
    { letGoWhat: "the old lamp", letGoPlan: { when: "2027-01-06", done: false } },
  ]);
  await press(words.makeRoom.undo);
  // Taken off the plan, it stays off when they go.
  await screen.unmount();
  expect(pauses()).toMatchObject([{ outcome: "took" }]);
  expect(pauses()[0]?.letGoPlan ?? null).toBeNull();
});

it("plans what they wrote down when they go on without pressing the button for it", async () => {
  const shown = await render(<PauseScreen />);
  await answerSpot();
  await choose("took");
  await fireEvent.changeText(screen.getByLabelText(words.makeRoom.label), "the old lamp");
  await shown.unmount();
  expect(pauses()).toMatchObject([{ letGoWhat: "the old lamp", letGoPlan: { done: false } }]);
});

it("asks whether it replaces something lost only where there is an empty spot", async () => {
  await render(<PauseScreen />);
  expect(screen.queryByText(words.spot.lost)).toBeNull();
  await press(words.spot.choices.yes.label);
  screen.getByText(words.spot.lost);
  await press("Yes");
  screen.getByText(words.spot.lostSaid.yes);
  await press("No");
  screen.getByText(words.spot.lostSaid.no);
});

it("lets them take their hope away where it stands over the choice, and put it back", async () => {
  await commit([patchMain(store.getData(), "profile", { why: "Have people over" }, mockNow)]);
  await render(<PauseScreen />);
  await answerSpot();
  screen.getByText("“Have people over”");
  await press(hopeWords.change);
  await press(hopeWords.takeAway);
  expect(hopeOf(store.getData())).toBe("");
  screen.getByText(hopeWords.gone);
  await press(hopeWords.putBack);
  screen.getByText("“Have people over”");
  expect(hopeOf(store.getData())).toBe("Have people over");
});

it("has Today open from then on for somebody who came straight here from a link", async () => {
  expect(profileOf(store.getData()).onrampDoneAt).toBeNull();
  await render(<PauseScreen />);
  await answerSpot();
  await choose("left");
  expect(profileOf(store.getData()).onrampDoneAt).not.toBeNull();
});

it("brings a thing back this evening, not the minute after", async () => {
  await render(<PauseScreen />);
  await answerSpot();
  await press(outcomeLabels.waiting.label);
  await press(words.choice.days.today);
  await press(words.choice.save);
  screen.getByText(/on Today when you open Clearing after \d+:00 PM/);
  await press(placeLabels.curbside.label);
  await screen.unmount();

  const list = await render(<WaitingScreen />);
  screen.getByText(waitingWords.laterTitle);
  expect(screen.queryByText(waitingWords.dueTitle)).toBeNull();
  await list.unmount();
  mockNow = new Date("2027-01-05T21:00:00").getTime();
  await render(<WaitingScreen />);
  screen.getByText(waitingWords.dueTitle);
  // It opens on what they said themselves, and has a way to say it's gone.
  screen.getByText(waitingWords.noSpot);
  screen.getByText(waitingWords.gone);
});

it("lets them name a thing in the list that was put there in a hurry", async () => {
  await commit(savePause(store.getData(), waitingSince({ item: "" }), mockNow));
  mockNow = new Date("2027-01-07T10:00:00").getTime();
  const shown = await render(<WaitingScreen />);
  screen.getByText(noNameAt(null));
  await fireEvent.changeText(screen.getByLabelText(words.notes.waiting.itemLabel), "a kettle");
  await press(placeLabels.curbside.label);
  await shown.unmount();
  expect(pauses()).toMatchObject([{ item: "a kettle", place: "curbside", outcome: "waiting" }]);
});

it("decides a waiting thing with one tap, and takes it back with one more", async () => {
  await commit(savePause(store.getData(), waitingSince({}), mockNow));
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
  await commit(savePause(store.getData(), waitingSince({ place: "curbside" }), mockNow));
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
