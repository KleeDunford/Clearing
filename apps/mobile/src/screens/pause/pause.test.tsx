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
import { leavingWords } from "@clearing/content/sort";
import {
  addOwnWords,
  createMaybeBox,
  draftOf,
  keepDraft,
  leavingPlanOf,
  list,
  newPauseDraft,
  ownRules,
  patchMain,
  profileOf,
  put,
  saveOneThing,
  savePause,
} from "@clearing/core";
import type { PauseDraft, Room } from "@clearing/core";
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
  screen.getByText("It comes back tomorrow. You’ll find it under What’s waiting.");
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
  // It is there by its name, so the button that starts another one doesn't say "Continue".
  screen.getByText("“a blue lamp”");
  expect(screen.queryByRole("button", { name: kitWords.next })).toBeNull();
  await press(words.spot.choices.no.label);
  await press(words.start.startAnother);
  await choose("left");
  await quick.unmount();
  expect(kept()).toBe("a blue lamp");

  await render(<PauseScreen />);
  screen.getByText("“a blue lamp”");
  await press(lengthLabels.trip.label);
  screen.getByText(words.resume.title);
  await press(words.resume.carryOn);
  screen.getByText(words.questions.ask.whereLive);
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
  screen.getByText(words.questions.ask.whereLive);
  await press(words.toChoice);
  // It stands where they decide, and it is money: one of the questions was about that.
  screen.getByText("$12.50");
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

it("asks one question on a page, about money where it costs any, and never needs an answer", async () => {
  const { ask } = words.questions;
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  await press(placeLabels.shop.label);
  await press("Continue");
  screen.getByText(ask.whereLive);
  await press(words.spot.choices.yes.label);
  screen.getByLabelText(words.spot.spotLabel);
  screen.getByText(ask.replacesLost);
  await press("Continue");
  screen.getByText(ask.alreadyHave);
  expect(screen.queryByText(ask.useSoon)).toBeNull();
  await press("Continue");
  screen.getByText(ask.useSoon);
  await press("No");
  await press("Continue");
  screen.getByText(ask.canPay);
  // One step back, with the answer still there.
  await fireEvent.press(screen.getByLabelText("Back"));
  screen.getByText(ask.useSoon);
  expect(screen.getByRole("radio", { name: "No" })).toBeChecked();
  await press("Continue");
  await press("No");
  await press("Continue");
  screen.getByText("Your answers go both ways");
  screen.getByText(words.verdict.reasons.cantPay);
});

it("asks which room, and shows what they want it for on the page that asks if it helps", async () => {
  const room = (id: string, name: string, purpose: string) =>
    put("rooms", { id, createdAt: 1, name, purpose, archived: false } as Room);
  await commit([room("k", "Kitchen", "Cook at the stove"), room("d", "Den", "Read by the window")]);
  await render(<PauseScreen />);
  await answerSpot();
  await press(lengthLabels.full.label);
  while (!screen.queryByText(words.questions.ask.whichRoom)) await press("Continue");
  await press("Den");
  await press("Continue");
  screen.getByText(words.questions.ask.helpsGoal);
  screen.getByText("“Read by the window”");
  await fireEvent.press(screen.getByLabelText("Back"));
  await press(words.questions.noRoom);
  await press("Continue");
  // Then there is nothing to ask whether it helps with.
  screen.getByText(outcomeLabels.left.label);
});

it("stops at the choice once the answers are in, and goes on to the pull only when asked", async () => {
  await render(<PauseScreen />);
  await press(lengthLabels.full.label);
  while (!screen.queryByText(words.choice.title)) await press("Continue");
  screen.getByText(outcomeLabels.took.label);
  await press(words.toTalk);
  screen.getByText(words.urge.title);
  await press(words.toChoice);
  // The second time round there is nothing further to go on to.
  expect(screen.queryByText(words.toTalk)).toBeNull();
});

it("shows the two glasses side by side where they decide, and only once there are two", async () => {
  const draft: PauseDraft = {
    ...newPauseDraft(mockNow, "boots", { length: "full" }),
    talk: true,
    urgeBefore: 8,
    trail: ["item", "choice", "urge", "ride", "urgeAgain"],
  };
  const decide = async (urgeAfter: PauseDraft["urgeAfter"]) => {
    await store.commit(
      keepDraft(store.getData(), "pause", { ...draft, urgeAfter, item: `${urgeAfter}` }, mockNow),
    );
    const shown = await render(<PauseScreen />);
    await press(words.start.carryOn);
    await press("Continue");
    return shown;
  };
  const { before, now, eased } = words.urgeAgain;
  const one = await decide(null);
  expect(screen.queryByLabelText(`${before}: 8`)).toBeNull();
  await one.unmount();
  await decide(3);
  screen.getByLabelText(`${before}: 8`);
  screen.getByLabelText(`${now}: 3`);
  screen.getByText(eased);
});

it("buys or doesn’t buy what is online, and offers one rule after the second time, once", async () => {
  const again = async () => {
    const shown = await render(<PauseScreen />);
    await press(lengthLabels.full.label);
    await press(placeLabels.online.label);
    await press(words.toChoice);
    screen.getByText("Buy it");
    expect(screen.queryByText(outcomeLabels.left.label)).toBeNull();
    await press("Don’t buy it");
    await press(words.choice.save);
    screen.getByText("You didn’t buy it");
    return shown;
  };
  const { save, said, rules } = words.ruleOffer;
  const first = await again();
  expect(screen.queryByText(save)).toBeNull();
  await first.unmount();
  mockNow += 60_000;
  const second = await again();
  await press(save);
  screen.getByText(said);
  expect(ownRules(store.getData()).map((rule) => rule.text)).toEqual([rules.online]);
  await second.unmount();
  mockNow += 60_000;
  await again();
  expect(screen.queryByText(save)).toBeNull();
});

it("asks what could leave when there is no spot, and puts that on the plan", async () => {
  await render(<PauseScreen />);
  await answerSpot();
  await choose("took");
  screen.getByText("It’s coming home");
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
  screen.getByText(words.spot.lostSaid);
  await press("No");
  expect(screen.queryByText(words.spot.lostSaid)).toBeNull();
});

it("has their hope over the choice once, and only to read", async () => {
  await commit([patchMain(store.getData(), "profile", { why: "Have people over" }, mockNow)]);
  await render(<PauseScreen />);
  await answerSpot();
  screen.getByText("“Have people over”");
  expect(screen.queryByText(hopeWords.change)).toBeNull();
  await press(lengthLabels.full.label);
  await press(words.toChoice);
  screen.getByText(outcomeLabels.left.label);
  expect(screen.queryByText("“Have people over”")).toBeNull();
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
  screen.getByText(/It comes back today after \d+:00 PM\./);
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
  screen.getByText(waitingWords.inTheWay({ noSpot: true }));
  screen.getByText(waitingWords.gone);
  // It can wait until tomorrow, as on Today, and that can be taken back.
  await press(waitingWords.notToday);
  screen.getByText(waitingWords.done.notToday);
  expect(pauses()[0]).toMatchObject({ waitUntil: "2027-01-06", waitResult: null });
  await press(waitingWords.undo);
  screen.getByText(waitingWords.ask);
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

it("has what is leaving and the Maybe boxes on the same page, and another day for what leaves", async () => {
  const plan = { way: "return", when: "2027-01-06" } as const;
  const dress = { id: "dress", what: "The dress", goes: "letGo", plan, belief: "paid" } as const;
  await commit(saveOneThing(store.getData(), dress, mockNow));
  const box = { id: "box", label: "Cables", where: "", revisitOn: "2027-02-05" };
  await commit(createMaybeBox(store.getData(), box, mockNow));
  await render(<WaitingScreen />);
  screen.getByText(waitingWords.leavingTitle);
  screen.getByText(waitingWords.boxesTitle);
  await press("Cables");
  expect(mockRouter.push).toHaveBeenCalledWith("/maybe/box");

  const planNow = () => leavingPlanOf(store.getData(), { from: "sort", id: "dress" });
  await press("The dress");
  const answers = leavingWords.answers(false);
  await press(answers.another);
  await press(leavingWords.anotherDay.week);
  expect(planNow()?.when).toBe("2027-01-12");
  screen.getByText(leavingWords.said.moved("2027-01-12", "2027-01-05"));
  await press(waitingWords.undo);
  expect(planNow()).toMatchObject(plan);
  await press(answers.gone);
  expect(planNow()).toMatchObject({ done: true, leftOn: "2027-01-05" });
});

it("has the price beside the thing on the list, and says buy where it is online", async () => {
  const coat = waitingSince({ item: "Winter coat", price: 89, place: "online" });
  await commit(savePause(store.getData(), coat, mockNow));
  mockNow = new Date("2027-01-06T10:00:00").getTime();
  await render(<WaitingScreen />);
  screen.getByText("Winter coat, $89");
  await press(waitingWords.online.left);
  expect(pauses()).toMatchObject([{ waitResult: "left" }]);
});
