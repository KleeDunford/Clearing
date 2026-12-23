import { addDays, blankDay, journalDateFor, put, unfinishedDay } from "@clearing/core";
import type { Collections } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { now } from "@/services/clock";
import { closeDays } from "./close-days";
import { ReflectScreen } from "./index";
import { opening } from "./opening";

const mockRouter = {
  back: jest.fn(),
  canGoBack: () => true,
  dismissTo: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
};
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock("expo-crypto", () => ({ randomUUID: () => "a-random-id" }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

let mockTime = new Date("2027-01-05T20:00:00").getTime();
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => (mockTime += 1000),
}));

const today = journalDateFor(now());
const saved = () => store.getData().reflections[today];
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));

beforeEach(async () => {
  await store.erase();
  jest.clearAllMocks();
});

test("a quiet day is saved with one tap, and the spring fills", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Nothing came in or went out");
  expect(saved()).toMatchObject({ cameIn: [], wentOut: [], dayRating: null });

  await press("Good");
  await press("Continue");
  expect(saved()!.dayRating).toBe(5);
  expect(screen.getByText(/the spring is full, and the robin has come to drink/)).toBeTruthy();
  await press("Listen to the robin");
  // Their story opens there and then, and the end of it leads to Today.
  expect(store.getData().visits[`${today}:robin`]!.seenAt).toBeNull();
  await press("Done");
  expect(store.getData().visits[`${today}:robin`]!.seenAt).not.toBeNull();
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
});

test("what a visitor says first is a sentence or two, and never half of something quoted", () => {
  expect(opening("Good evening. This is my wood. It goes to the far oak.")).toBe(
    "Good evening. This is my wood.",
  );
  const says = "It says, 'Dark, quiet, mouse. Dark, windy, no mouse.' It's all true, but it drags.";
  expect(opening(`I read back over last month. ${says}`)).toBe("I read back over last month.");
  expect(opening(says)).toBe("It says, 'Dark, quiet, mouse. Dark, windy, no mouse.'");
});

test("the second half of a double tap doesn't skip the ending", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Bought");
  setDoubleTap(450);
  await press("Save and stop here");
  await press("That’s all for now");
  expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  setDoubleTap(0);
  await press("That’s all for now");
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
});

test("a line taken off by a slip of the finger can be put back where it was", async () => {
  await render(<ReflectScreen date="today" />);
  for (const [way, what] of [
    ["Bought", "Yarn"],
    ["Free", "Mugs"],
  ] as const) {
    await press(way);
    await fireEvent.changeText(screen.getByLabelText("What was it?"), what);
    await press("Add another");
  }
  await press("Take off the list: Yarn");
  expect(screen.queryByLabelText("Yarn. Bought")).toBeNull();
  await fireEvent.press(screen.getByText("Put it back"));
  await press("Save and stop here");
  expect(saved()!.cameIn.map((t) => [t.what, t.route])).toEqual([
    ["Yarn", "bought"],
    ["Mugs", "free"],
  ]);
});

test("something that came in brings the same reward, and is saved as it was written", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Free");
  await fireEvent.changeText(screen.getByLabelText("What was it?"), " A lamp ");
  await press("Save and stop here");
  expect(saved()!.cameIn).toMatchObject([{ what: "A lamp", route: "free", pauseId: null }]);
  expect(screen.getByText(/the spring is full, and the robin has come to drink/)).toBeTruthy();
});

test("closing part of the way asks first, and what was left unfinished is there again", async () => {
  const first = await render(<ReflectScreen date="today" />);
  await press("Bought");
  await fireEvent.changeText(screen.getByLabelText("What was it?"), "Yarn");
  await press("Close");
  await press("Finish it later");
  expect(mockRouter.back).toHaveBeenCalled();
  await first.unmount();
  expect(saved()).toBeUndefined();

  const second = await render(<ReflectScreen date="today" />);
  expect(screen.getByText("Yarn")).toBeTruthy();
  await press("Close");
  await press("Leave without saving");
  await second.unmount();
  expect(store.getData().drafts).toEqual({});
});

test("after the one tap, what is added is saved without asking", async () => {
  const shown = await render(<ReflectScreen date="today" />);
  await press("Nothing came in or went out");
  await fireEvent.changeText(
    screen.getByLabelText("Anything you want to remember about today?"),
    "Rain all day",
  );
  await press("Close");
  expect(mockRouter.back).toHaveBeenCalled();
  await shown.unmount();
  expect(saved()!.learned).toBe("Rain all day");
  expect(store.getData().drafts).toEqual({});
});

test("a day saved in another tab meanwhile is joined, and never replaced by the one tap", async () => {
  await render(<ReflectScreen date="today" />);
  const theirs = {
    ...blankDay(today),
    cameIn: [{ id: "k", what: "Kettle", route: "free", pauseId: null }],
    learned: "Carol called",
    createdAt: 1,
    updatedAt: 1,
  } as Collections["reflections"];
  await act(() => store.commit([put("reflections", theirs)]));
  // The other tab's words are here now, so there is nothing quiet left to tap.
  expect(screen.queryByLabelText("Nothing came in or went out")).toBeNull();
  await press("Free");
  await fireEvent.changeText(screen.getByLabelText("What was it?"), "Mugs");
  await press("Save and stop here");
  expect(saved()!.cameIn.map((t) => t.what)).toEqual(["Kettle", "Mugs"]);
  expect(saved()!.learned).toBe("Carol called");
});

test("left unfinished, it is saved when its day closes, and not while it is being written", async () => {
  const shown = await render(<ReflectScreen date="today" />);
  await press("Bought");
  await fireEvent.changeText(screen.getByLabelText("What was it?"), "Yarn");
  await shown.unmount();
  expect(unfinishedDay(store.getData(), today)!.draft.cameIn[0]!.what).toBe("Yarn");

  const before = mockTime;
  const again = await render(<ReflectScreen date="today" />);
  mockTime = new Date(`${addDays(today, 2)}T09:00:00`).getTime();
  await act(() => closeDays());
  expect(saved()).toBeUndefined();
  await again.unmount();
  expect(saved()!.cameIn[0]!.what).toBe("Yarn");
  expect(store.getData().drafts).toEqual({});
  mockTime = before;
});

test("a line can be taken out of a closed day, and put back", async () => {
  const date = "2026-12-01";
  await store.commit([
    put("reflections", {
      ...blankDay(date),
      cameIn: [{ id: "k", what: "Kettle", route: null, pauseId: null }],
      learned: "Carol called",
      reframe: "I am a silly old woman",
      createdAt: 1,
      updatedAt: 1,
    }),
  ]);
  await render(<ReflectScreen date={date} />);
  await press("Take out a line");
  await press("Take out: I am a silly old woman");
  const day = () => store.getData().reflections[date]!;
  expect(day()).toMatchObject({ reframe: "", learned: "Carol called" });
  await press("Take out: Kettle");
  await press("Put it back");
  expect(day()).toMatchObject({ reframe: "", cameIn: [{ what: "Kettle" }] });
});

test("a day that is written opens to read, and changing it says nothing about rewards", async () => {
  const day = { id: today, cameIn: [], wentOut: [], pauseIds: [], sortIds: [], urgesRidden: 0 };
  const words = { feelings: ["calm"], beliefs: [], reframe: "Slowly", learned: "", dayRating: 4 };
  const stamps = { createdAt: 1, updatedAt: 1 };
  const changes = [
    put("reflections", { ...day, ...words, ...stamps } as Collections["reflections"]),
    put("ledger", { id: `jg:${today}`, ...stamps } as Collections["ledger"]),
  ];
  await store.commit(changes);

  await render(<ReflectScreen date={today} />);
  expect(screen.getByText("Slowly")).toBeTruthy();
  await press("Change what you wrote");
  await press("Something went out");
  await press("Donated");
  await press("Save and stop here");
  expect(saved()!.wentOut).toHaveLength(1);
  expect(screen.getByText("Your day is saved")).toBeTruthy();
  expect(screen.queryByText(/spring/)).toBeNull();
});

test("a day that has closed says so, and offers today", async () => {
  await render(<ReflectScreen date="2020-01-01" />);
  await press("Look back on today");
  expect(mockRouter.replace).toHaveBeenCalledWith("/reflect/today");
});
