import {
  formatDate,
  list,
  newSortDraft,
  sortedInAll,
  startedPlaces,
  stillLeaving,
} from "@clearing/core";
import type { SortDraft } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { beliefLabels, reframeWords } from "@clearing/content/reframes";
import { roomWords } from "@clearing/content/rooms";
import { safetyWords } from "@clearing/content/safety";
import { pileLabels, sortWords, startedWords } from "@clearing/content/sort";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { store } from "@/data";
import { fillGlass } from "@/testing/glass";
import { SortScreen } from "./index";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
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

const mockChime = jest.fn();
jest.mock("@/services/chime", () => ({ chime: () => mockChime(), readyChime: () => {} }));

const words = sortWords;
const minutes = (n: number) => (mockNow += n * 60_000);
const press = (label: string) => fireEvent.press(screen.getByText(label));
const rate = fillGlass;
const draft = () => store.getData().drafts.sort?.value as SortDraft;

beforeEach(async () => {
  jest.clearAllMocks();
  mockNow = new Date("2027-01-05T10:00:00").getTime();
  mockParams = { area: "Kitchen drawer" };
  await store.erase();
});

const goOn = () => press(kitWords.next);
const goBack = () => fireEvent.press(screen.getByLabelText(kitWords.back));
const pickPile = (name: RegExp) => fireEvent.press(screen.getByRole("checkbox", { name }));
const sorts = () => list(store.getData(), "sorts");

async function startSorting(guess: number) {
  await goOn();
  await rate(words.guess.ratingLabel, guess);
  await press(words.guess.next);
}

it("saves what they said, with the plan and the box, in one record", async () => {
  await render(<SortScreen />);
  await startSorting(7);
  expect(mockAwake.on).toHaveBeenCalled();
  expect(mockAwake.off).not.toHaveBeenCalled();
  minutes(12);
  // Stuck on one thing: that they can keep it is said first, and a card that helped is remembered.
  await press(words.sorting.stuck);
  await press(kitWords.skip);
  screen.getByText(words.stuck.keep.title);
  await press(reframeWords.another);
  await press(reframeWords.helps);
  await press(words.sorting.done);
  expect(mockAwake.off).toHaveBeenCalled();

  // Where the piles go comes first, and then how it was.
  await pickPile(/^Let go/);
  await pickPile(/^Maybe/);
  await goOn();
  // How it leaves is theirs to say.
  await press(words.plan.next);
  screen.getByText(words.plan.missing);
  await press("Post it for free, or put it out with a sign");
  await fireEvent.changeText(screen.getByLabelText(words.plan.whatLabel), "Two torn towels");
  await press(words.plan.next);
  await press(words.maybe.next);
  await rate(words.after.peakLabel, 5);
  await rate(words.after.endLabel, 2);
  await press(words.after.write.title);
  // They didn't say which room.
  screen.getByText(words.notes.helpNoRoom);
  await fireEvent.changeText(screen.getByLabelText(words.notes.hardestLabel), "The blue bowl");
  await press(words.notes.save);
  screen.getByText("That’s this one done");
  // The numbers are in the glasses, and in a sentence only for someone who listens.
  screen.getByLabelText(/You guessed 7. The hardest moment was 5/);
  expect(screen.queryByText(/You guessed/)).toBeNull();
  await press(words.done.stop);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);

  const data = store.getData();
  const [saved] = sorts();
  expect(sorts()).toHaveLength(1);
  expect(saved).toMatchObject({
    area: "Kitchen drawer",
    category: "mixed",
    actualSeconds: 720,
    predicted: 7,
    peak: 5,
    end: 2,
    hardest: "The blue bowl",
    letGoPlan: { way: "putOut", done: false },
    letGoWhat: "Two torn towels",
    piles: ["letGo", "maybe"],
    unfinished: false,
  });
  expect(saved!.reframeHelped).toBeTruthy();
  expect(data.maybeBoxes[saved!.maybeBoxId!]).toMatchObject({ label: "Kitchen drawer" });
  expect(data.drafts).toEqual({});
});

it('makes no box after "No box this time", however they go on from there', async () => {
  await render(<SortScreen />);
  await startSorting(4);
  await press(words.sorting.done);
  await pickPile(/^Maybe/);
  await goOn();
  await press(words.maybe.skip);
  for (let i = 0; i < 2; i++) await goBack();
  screen.getByText(words.piles.title);
  await goOn();
  await press(words.maybe.skip);
  await press(kitWords.skip);
  expect(store.getData().maybeBoxes).toEqual({});
  expect(sorts()).toMatchObject([{ maybeBoxId: null }]);
});

it("goes from too much straight to the end, asks nothing, and keeps the spot where they pick one", async () => {
  const shown = await render(<SortScreen />);
  await startSorting(6);
  minutes(3);
  await press(words.sorting.tooMuch.open);
  await press(words.sorting.tooMuch.stop);
  screen.getByText("That’s enough for today");
  screen.getByText("You stopped when you needed to. The piles can wait.");
  expect(screen.queryByText(words.done.another)).toBeNull();
  // The piles are still there. There is nothing to decide about the spot: Today doesn't bring it up.
  await press(words.done.piles.title);
  expect(screen.queryByText(words.piles.unfinished)).toBeNull();
  await press(kitWords.skip);
  await press(kitWords.skip);
  await press(words.done.button);
  expect(sorts()).toMatchObject([
    { unfinished: true, leaveAlone: "tooMuch", peak: null, actualSeconds: 180 },
  ]);
  await shown.unmount();

  mockParams = {};
  await render(<SortScreen />);
  screen.getByText(startedWords.title);
  await press("Kitchen drawer");
  screen.getByText(words.guess.title);
  // One button, with a guess or without.
  await press(words.guess.next);
  expect(draft()).toMatchObject({ area: "Kitchen drawer", predicted: null, minutes: 2 });
});

it("takes a spot off the list when they say it is finished, with a way back", async () => {
  const shown = await render(<SortScreen />);
  await startSorting(2);
  await press(words.sorting.done);
  await press(words.piles.unfinished);
  await press(kitWords.skip);
  await press(kitWords.skip);
  await press(words.done.stop);
  expect(startedPlaces(store.getData())).toHaveLength(1);
  await shown.unmount();

  minutes(60);
  mockParams = {};
  await render(<SortScreen />);
  await fireEvent.press(screen.getByLabelText(startedWords.finished("Kitchen drawer")));
  expect(startedPlaces(store.getData())).toEqual([]);
  await press(startedWords.putBack);
  expect(startedPlaces(store.getData())).toHaveLength(1);
});

it("lets the end of the time be noticed once, and only as it goes by", async () => {
  jest.useFakeTimers();
  try {
    const shown = await render(<SortScreen />);
    await startSorting(4);
    const planned = draft().minutes;
    minutes(planned - 1);
    await act(() => jest.advanceTimersByTime(5000));
    expect(mockChime).not.toHaveBeenCalled();
    minutes(1);
    await act(() => jest.advanceTimersByTime(5000));
    screen.getByText(words.sorting.timeReached.title(planned));
    minutes(5);
    await act(() => jest.advanceTimersByTime(5000));
    expect(mockChime).toHaveBeenCalledTimes(1);
    // Coming back is a fresh start: the clock is new, and it is two minutes.
    await shown.unmount();
    minutes(60 * 24 * 8);
    await render(<SortScreen />);
    screen.getByText(words.sorting.timeSpoken(planned + 5));
    await press(words.resume.carryOnFor(2));
    screen.getByText(words.sorting.title);
    screen.getByText(words.sorting.timeSpoken(0));
    minutes(2);
    await act(() => jest.advanceTimersByTime(5000));
    screen.getByText(words.sorting.timeReached.title(2));
    expect(mockChime).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

it("has the piles as the page, and both buttons are quiet until the time is up", async () => {
  jest.useFakeTimers();
  try {
    await render(<SortScreen />);
    await startSorting(4);
    for (const { label, detail } of Object.values(pileLabels)) {
      screen.getByText(label);
      screen.getByText(detail!);
    }
    // White words are on the solid one.
    const look = () => StyleSheet.flatten(screen.getByText(words.sorting.done).props.style);
    const quiet = look().color;
    minutes(draft().minutes);
    await act(() => jest.advanceTimersByTime(5000));
    expect(look().color).not.toBe(quiet);
  } finally {
    jest.useRealTimers();
  }
});

it("answers the reason first when it would be a waste, with keeping it one press away", async () => {
  await render(<SortScreen />);
  await startSorting(4);
  const stuckOn = async (belief: keyof typeof beliefLabels) => {
    await press(words.sorting.stuck);
    await press(beliefLabels[belief].label);
  };
  await stuckOn("memory");
  screen.getByText(words.stuck.keep.title);
  await press(reframeWords.keep);
  await stuckOn("responsibility");
  // Two thoughts about waste, and then that they can keep it.
  for (let i = 0; i < 2; i++) {
    expect(screen.queryByText(words.stuck.keep.title)).toBeNull();
    await press(reframeWords.another);
  }
  screen.getByText(words.stuck.keep.title);
  await press(reframeWords.another);
  await press(reframeWords.keep);
  screen.getByText(words.sorting.title);
});

it("says what the row with the length does, to someone who listens", async () => {
  await render(<SortScreen />);
  const { minutes: picked } = newSortDraft(store.getData(), mockNow, "x");
  await fireEvent.press(
    screen.getByLabelText(new RegExp(`^${words.area.changeSize(`${picked} minutes`)}`)),
  );
  screen.getByText(words.area.sizeTitle);
});

it("adds a room that isn't on the list yet, without leaving the page", async () => {
  await render(<SortScreen />);
  await press(roomWords.picker.first);
  await fireEvent.press(screen.getByRole("radio", { name: "Garage or basement" }));
  await press(roomWords.picker.add);
  const [room] = list(store.getData(), "rooms");
  expect(room).toMatchObject({ name: "Garage or basement", kind: "garage" });
  expect(screen.getByRole("radio", { name: "Garage or basement" })).toBeChecked();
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
  screen.getByText(words.sorting.timeSpoken(3));
  await press(words.resume.carryOnFor(2));
  minutes(2);
  await fireEvent.press(screen.getByLabelText("Close"));
  await press(words.close.keep);
  expect(sortedInAll(draft(), mockNow)).toBe(5 * 60_000);
  expect(mockRouter.back).toHaveBeenCalled();
  await second.unmount();

  // Another spot: what they did in this one is saved, and it waits.
  await render(<SortScreen />);
  await press(words.resume.startOver);
  screen.getByText(words.area.title);
  expect(store.getData().drafts).toEqual({});
  expect(sorts()).toMatchObject([{ actualSeconds: 300, unfinished: true }]);
  screen.getByText(startedWords.title);
});

it("says what to do with a needle, a gun or a bottle of cleaner while the sorting is going on", async () => {
  await render(<SortScreen />);
  await startSorting(3);
  await press(words.sorting.helpWith.open);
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
  await press(words.done.piles.title);
  await press(kitWords.skip);
  await rate(words.after.peakLabel, 9);
  await rate(words.after.endLabel, 9);
  screen.getByText(words.after.stillHard);
  await goOn();
  screen.getByText("That was a hard one");
  await press(words.after.helpLink);
  expect(mockRouter.push).toHaveBeenCalledWith("/help");

  await goBack();
  await rate(words.after.endLabel, 6);
  await act(() => shown.unmount());
  expect(sorts()).toMatchObject([{ peak: 9, end: 6, stoppedEarly: true }]);
  expect(store.getData().drafts).toEqual({});
});

it("lets one pile leave in more than one way, and asks for the last day of what goes back", async () => {
  await render(<SortScreen />);
  await startSorting(3);
  await press(words.sorting.done);
  await pickPile(/^Let go/);
  await goOn();
  const { plan } = words;
  // One more way is offered once the pile has one.
  expect(screen.queryByText(plan.other.open)).toBeNull();
  await press("Donate it");
  await press(plan.other.open);
  await fireEvent.changeText(screen.getByLabelText(plan.other.whatLabel), "the blue dress");
  const last = <T,>(all: T[]) => all[all.length - 1]!;
  await fireEvent.press(
    last(screen.getAllByRole("radio", { name: "Send it back, or take it to the store" })),
  );
  await press(plan.backBy.add);
  await fireEvent.press(screen.getByLabelText(formatDate("2027-01-12")));
  // Kept while they are still saying it.
  await waitFor(() =>
    expect(draft().adding).toMatchObject({ what: "the blue dress", way: "return" }),
  );
  await press(plan.other.save);
  // Said right away: a closed tab loses none of it.
  screen.getByText("the blue dress");
  await press(plan.next);
  await press(kitWords.skip);
  expect(sorts()).toMatchObject([
    {
      letGoPlan: { way: "donate", when: "2027-01-05" },
      alsoLeaves: [
        {
          what: "the blue dress",
          plan: { way: "return", when: "2027-01-05", backBy: "2027-01-12", done: false },
        },
      ],
    },
  ]);
  expect(stillLeaving(store.getData())).toHaveLength(2);
});

it("puts what isn't theirs aside, and keeps every answer as it is given", async () => {
  jest.useFakeTimers();
  try {
    await render(<SortScreen />);
    await startSorting(3);
    await press(words.sorting.stuck);
    await press(words.stuck.notMine.label);
    screen.getByText(words.stuck.notMine.body);
    expect(screen.queryByText(reframeWords.another)).toBeNull();
    await press(words.stuck.notMine.done);
    await press(words.sorting.done);
    await pickPile(/^Let go/);
    await act(() => jest.advanceTimersByTime(400));
    expect(draft().piles).toEqual(["letGo"]);
  } finally {
    jest.useRealTimers();
  }
});

it("says once that it's an hour to someone who sorts until they stop", async () => {
  jest.useFakeTimers();
  try {
    await render(<SortScreen />);
    await fireEvent.press(screen.getByLabelText(new RegExp(`^${words.area.change}: `)));
    await press("Until I stop");
    await press(words.area.sizeDone);
    await startSorting(3);
    minutes(59);
    await act(() => jest.advanceTimersByTime(5000));
    screen.getByText(words.sorting.title);
    minutes(1);
    await act(() => jest.advanceTimersByTime(5000));
    screen.getByText(words.sorting.hourIn.title);
    minutes(30);
    await act(() => jest.advanceTimersByTime(5000));
    expect(mockChime).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});

it("starts another one in the same room, and late in the evening offers only the way home", async () => {
  await render(<SortScreen />);
  await press(roomWords.picker.first);
  await fireEvent.press(screen.getByRole("radio", { name: "Garage or basement" }));
  await press(roomWords.picker.add);
  await startSorting(3);
  await press(words.sorting.done);
  await press(kitWords.skip);
  await press(kitWords.skip);
  minutes(1);
  await press(words.done.another);
  screen.getByText(words.area.title);
  expect(screen.getByRole("radio", { name: "Garage or basement" })).toBeChecked();
  expect(screen.getByLabelText(words.area.areaLabel).props.value).toBe("");

  mockNow = new Date("2027-01-05T21:30:00").getTime();
  await startSorting(3);
  await press(words.sorting.done);
  await press(kitWords.skip);
  await press(kitWords.skip);
  expect(screen.queryByText(words.done.another)).toBeNull();
  await press(words.done.button);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  expect(sorts()).toHaveLength(2);
});
