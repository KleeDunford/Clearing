import { reflect } from "@clearing/content/reflect";
import {
  addDays,
  blankDay,
  journalDateFor,
  profileOf,
  put,
  rewardReflection,
  unfinishedDay,
} from "@clearing/core";
import type { Collections, PauseRecord } from "@clearing/core";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { now } from "@/services/clock";
import { closeDays } from "./close-days";
import { ReflectScreen } from "./index";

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

test("a quiet day is saved with one tap, and its page is there with who came by", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Nothing today");
  expect(saved()).toMatchObject({ cameIn: [], wentOut: [], dayRating: null });

  await press("Good");
  expect(saved()!.dayRating).toBe(5);
  await press("Done");
  screen.getByText(/^Tuesday, January\s5 is written down\.$/);
  expect(screen.getByText("Nothing came in or went out.")).toBeTruthy();
  expect(screen.queryByText("I’d like to talk to someone")).toBeNull();
  expect(store.getData().visits[`${today}:robin`]!.seenAt).toBeNull();
  // Their story opens there and then. Closed halfway, the page is there again.
  await press("Read the robin’s story");
  await fireEvent.press(screen.getAllByLabelText("Close").at(-1)!);
  expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  screen.getByText("Nothing came in or went out.");
  // The end of it leads to Today.
  await press("Read the robin’s story");
  await fireEvent.press(screen.getAllByLabelText("Done").at(-1)!);
  expect(store.getData().visits[`${today}:robin`]!.seenAt).not.toBeNull();
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
});

test("the second half of a double tap doesn't skip the ending", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Bought");
  setDoubleTap(450);
  await press("Save and stop here");
  await press("Done");
  expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  setDoubleTap(0);
  await press("Done");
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
  // The page they wrote is on the last page, and the robin comes for this day too.
  expect(screen.getByText("A lamp")).toBeTruthy();
  expect(screen.getByLabelText("Read the robin’s story")).toBeTruthy();
});

test("the fourteenth evening says what it brought to the woods", async () => {
  for (let i = 1; i <= 13; i++) {
    const id = addDays(today, -i);
    const then = new Date(`${id}T20:00:00`).getTime();
    await store.commit([
      put("reflections", { ...blankDay(id), createdAt: then, updatedAt: then }),
      ...rewardReflection(store.getData(), id, then),
    ]);
  }
  await render(<ReflectScreen date="today" />);
  await press("Bought");
  await press("Save and stop here");
  expect(screen.getByText(/^You’ve looked back on 14 evenings\. In the woods, /)).toBeTruthy();
});

test("after a hard day nothing more is asked, and somebody to talk to is there", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Something went out");
  // Somebody else's doing: it is on the list, and no form asks about it.
  await press("Someone else took it");
  expect(screen.queryByLabelText("What was it?")).toBeNull();
  await press("Continue");
  await press("Hard");
  await fireEvent.changeText(
    screen.getByLabelText("Anything you want to remember about today?"),
    "They took her coats",
  );
  await press("Continue");
  // The heavy ones first, and then the end.
  const names = screen.getAllByRole("checkbox").map((chip) => chip.props.accessibilityLabel);
  expect(names.slice(0, 3)).toEqual(["Sad", "Angry", "Ashamed"]);
  await press("Angry");
  await press("Save");
  expect(saved()).toMatchObject({
    dayRating: 1,
    feelings: ["angry"],
    learned: "They took her coats",
  });
  expect(saved()!.wentOut).toMatchObject([{ way: "others" }]);
  expect(screen.getByText("They took her coats")).toBeTruthy();
  await press("I’d like to talk to someone");
  expect(mockRouter.push).toHaveBeenCalledWith("/help?need=talk");
});

test("what they told the app they left is there already, and nothing is answered for them", async () => {
  const lamp = { id: "lamp", journalDate: today, item: "blue lamp", waitResult: null };
  const stamps = { beliefs: [], route: null, createdAt: 1, updatedAt: 1 };
  await store.commit([
    put("pauses", { ...lamp, ...stamps, outcome: "left" } as unknown as PauseRecord),
    put("pauses", {
      ...{ ...lamp, ...stamps, id: "saw", item: "Bandsaw", outcome: "waiting" },
    } as unknown as PauseRecord),
  ]);
  await render(<ReflectScreen date="today" />);
  screen.getByText("Blue lamp");
  screen.getByText("Bandsaw");
  screen.getByText("Still waiting");
  await press("I left something there");
  await press("Nothing else");
  expect(saved()!.urgesRidden).toBe(2);
});

/** A sort whose let-go pile is planned to leave today, and something they ordered on Sunday. */
const jarsAndJacket = () =>
  store.commit([
    put("sorts", {
      ...{ id: "jars", journalDate: "2027-01-04", area: "the stove", firstTry: false },
      ...{ letGoWhat: "jars and lids", counts: null, beliefs: [], actualSeconds: 0 },
      letGoPlan: { way: "recycle", when: today, done: false },
      ...{ hardest: "", easier: "", createdAt: 1, updatedAt: 1 },
    } as unknown as Collections["sorts"]),
    put("pauses", {
      ...{ id: "jacket", journalDate: "2027-01-03", item: "jacket", place: "online" },
      ...{ outcome: "took", waitResult: null, route: "bought", beliefs: [] },
      ...{ createdAt: 1, updatedAt: 1 },
    } as unknown as PauseRecord),
  ]);

test("what was ordered can arrive, and what waits to leave can go, each with one press", async () => {
  await jarsAndJacket();
  await render(<ReflectScreen date="today" />);
  await press("Jacket: it came today");
  await press("Continue");
  await press("Jars and lids");
  await press("Save and stop here");
  // It comes in on this day, and not on the one they bought it.
  expect(saved()).toMatchObject({ cameIn: [], arrived: [{ id: "jacket", what: "jacket" }] });
  expect(store.getData().sorts.jars!.letGoPlan).toMatchObject({ done: true, leftOn: today });
  screen.getByText("Jacket");
  screen.getByText("Jars and lids");
});

test("a line taken out that had left waits to leave again, and it says so", async () => {
  await jarsAndJacket();
  const { unmount } = await render(<ReflectScreen date="today" />);
  await press("Something went out");
  await press("Jars and lids");
  await press("Save and stop here");
  await unmount();
  await render(<ReflectScreen date={today} />);
  await press("Take out a line");
  await press("Take out: Jars and lids");
  screen.getByText("Taken out, and back under What’s waiting.");
  expect(store.getData().sorts.jars!.letGoPlan).toMatchObject({ done: false });
  await fireEvent.press(screen.getByText("Put it back"));
  expect(store.getData().sorts.jars!.letGoPlan).toMatchObject({ done: true, leftOn: today });
});

test("a line of something they had waited with, taken out, is a thing to decide again", async () => {
  await jarsAndJacket();
  const { jacket } = store.getData().pauses;
  const waited = { ...jacket!, outcome: "waiting", waitUntil: today, waitResult: "took" } as const;
  await store.commit([put("pauses", { ...waited, decidedOn: today })]);
  const { unmount } = await render(<ReflectScreen date="today" />);
  await press("Save and stop here");
  await unmount();
  await render(<ReflectScreen date={today} />);
  await press("Take out a line");
  await press("Take out: Jacket");
  screen.getByText("Taken out, and back under What’s waiting.");
  expect(store.getData().pauses.jacket!.waitResult).toBeNull();
  await fireEvent.press(screen.getByText("Put it back"));
  expect(store.getData().pauses.jacket!).toMatchObject({ waitResult: "took", decidedOn: today });
});

test("on the evening it was bought it is ordered, and nobody asks how it came in", async () => {
  await jarsAndJacket();
  const { jacket } = store.getData().pauses;
  await store.commit([put("pauses", { ...jacket!, journalDate: today })]);
  await render(<ReflectScreen date="today" />);
  screen.getByText("Ordered");
  await press("Jacket. Ordered");
  expect(screen.queryByText("How did it come in?")).toBeNull();
  await press("Take off the list: jacket");
  expect(screen.queryByText("Ordered")).toBeNull();
  await fireEvent.press(screen.getByText("Put it back"));
  // Something was ordered, and nothing came in.
  await press("Nothing came in");
  await press("Save and stop here");
  screen.getByText("Ordered");
  screen.getByText("Jacket");
  expect(screen.queryByText("In")).toBeNull();
});

test("with a letter it is one page: what they did, what goes out, and what is next", async () => {
  await jarsAndJacket();
  await store.commit([
    put("safety", {
      ...{ id: "main", answers: { housing: "problem" }, fixedAt: {}, createdAt: 1, updatedAt: 1 },
      letters: [
        {
          ...{ from: "landlord", day: "2027-01-06", about: "10 in the morning", savedAt: 1 },
          done: [{ step: "note", doneAt: new Date("2027-01-05T10:00:00").getTime() }],
        },
      ],
    } as unknown as Collections["safety"]),
  ]);
  await render(<ReflectScreen date="today" />);
  screen.getByText("What did you do today?");
  screen.getByText(/^For the letter: “/);
  // The first evening like this says why.
  screen.getByText(reflect.letter.short);
  // The day itself comes first.
  const tomorrow = screen.getAllByLabelText("Tomorrow").at(-1)!;
  expect(within(tomorrow).getAllByText(/./)[0]).toHaveTextContent(/^Inspection on .*January\s6$/);
  within(tomorrow).getByText("10 in the morning");
  await press("Jars and lids");
  await fireEvent.changeText(screen.getByLabelText("Anything else?"), "Called Ray");
  await press("Save");
  expect(saved()).toMatchObject({ learned: "Called Ray", wentOut: [{ id: "sort:jars" }] });
  screen.getByText(/^Tuesday, January\s5 is written down\.$/);
  // The day, and nothing else.
  expect(screen.queryByLabelText(/^Read the /)).toBeNull();
});

test("somebody who is here for another person has a page of their own, and no visitor", async () => {
  await store.commit([
    put("profile", { ...profileOf(store.getData()), audience: "supporter", id: "main" }),
  ]);
  await render(<ReflectScreen date="today" />);
  screen.getByText("Look back on today");
  await press("A bit hard");
  await press("Tired");
  await fireEvent.changeText(screen.getByLabelText("A moment to keep"), "We laughed");
  await press("Save");
  expect(saved()).toMatchObject({ dayRating: 2, feelings: ["tired"], learned: "We laughed" });
  screen.getByText("We laughed");
  expect(store.getData().visits).toEqual({});
});

test("every letter is kept as it is typed, closing asks nothing, and it is there again", async () => {
  const first = await render(<ReflectScreen date="today" />);
  await press("Bought");
  await fireEvent.changeText(screen.getByLabelText("What was it?"), "Yarn");
  // No moment later, and no other press.
  expect(unfinishedDay(store.getData(), today)!.draft.cameIn[0]!.what).toBe("Yarn");
  await press("Close");
  expect(mockRouter.back).toHaveBeenCalled();
  await first.unmount();
  expect(saved()).toBeUndefined();

  await render(<ReflectScreen date="today" />);
  expect(screen.getByText("Yarn")).toBeTruthy();
  screen.getByText("What you wrote is here.");
  await press("Start over");
  expect(screen.queryByText("Yarn")).toBeNull();
  expect(store.getData().drafts).toEqual({});
  await press("Put it back");
  expect(screen.getByText("Yarn")).toBeTruthy();
});

test("under “Your day is saved” every letter is part of that day, with nothing to finish", async () => {
  await render(<ReflectScreen date="today" />);
  await press("Nothing today");
  await fireEvent.changeText(
    screen.getByLabelText("Anything you want to remember about today?"),
    "Rain all day",
  );
  expect(saved()!.learned).toBe("Rain all day");
  expect(store.getData().drafts).toEqual({});
  await press("Close");
  expect(mockRouter.back).toHaveBeenCalled();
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
  expect(screen.queryByLabelText("Nothing today")).toBeNull();
  await press("Free");
  await fireEvent.changeText(screen.getByLabelText("What was it?"), "Mugs");
  await press("Done");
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

const closed = "2026-12-01";
const closedDay = () => store.getData().reflections[closed]!;
const writeClosedDay = () =>
  store.commit([
    put("reflections", {
      ...blankDay(closed),
      cameIn: [{ id: "k", what: "Kettle", route: null, pauseId: null }],
      learned: "Carol called. It rained.",
      reframe: "I am a silly old woman",
      feelings: ["tired"],
      createdAt: 1,
      updatedAt: 1,
    }),
  ]);

test("each sentence of a closed day can be taken out, and each put back", async () => {
  await writeClosedDay();
  await render(<ReflectScreen date={closed} />);
  await press("Take out a line");
  await press("Take out: I am a silly old woman");
  await press("Take out: Kettle");
  await press("Take out: It rained.");
  await press("Take out: You felt tired.");
  expect(closedDay()).toMatchObject({ reframe: "", cameIn: [], learned: "Carol called." });
  expect(closedDay().feelings).toEqual([]);
  // In the order of the page: the sentence, the kettle, the feelings, the thought.
  expect(screen.getAllByText("Put it back")).toHaveLength(4);
  await fireEvent.press(screen.getAllByText("Put it back")[1]!);
  expect(closedDay()).toMatchObject({ reframe: "", cameIn: [{ what: "Kettle" }] });
  await press("Done");
  expect(screen.queryByText("Put it back")).toBeNull();
  screen.getByText("Carol called.");
});

test("their own words on a closed day can be changed, and what came in stays", async () => {
  await writeClosedDay();
  await render(<ReflectScreen date={closed} />);
  await press("Change this day");
  expect(screen.queryByText("Kettle")).toBeNull();
  await fireEvent.changeText(
    screen.getByLabelText("What you wrote"),
    "Carol called, and it rained.",
  );
  await fireEvent.changeText(screen.getByLabelText("Your thought"), "");
  await press("Save");
  expect(closedDay()).toMatchObject({
    learned: "Carol called, and it rained.",
    reframe: "",
    cameIn: [{ what: "Kettle" }],
  });
  screen.getByText("Carol called, and it rained.");
});

test("a day that is written opens to read, and a change to it can be undone", async () => {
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
  await press("Change this day");
  await press("Nothing came in");
  await press("Donated");
  expect(saved()!.wentOut).toHaveLength(1);
  await press("Done");
  // Back on its page, and nothing about rewards.
  screen.getByText("Your changes are saved.");
  expect(screen.queryByLabelText(/^Read the /)).toBeNull();
  await press("Put it back the way it was");
  expect(saved()).toMatchObject({ wentOut: [], reframe: "Slowly", dayRating: 4 });
  screen.getByText("It’s back the way it was.");
});

test("a day that has closed says so, and offers today", async () => {
  await render(<ReflectScreen date="2020-01-01" />);
  await press("Look back on today");
  expect(mockRouter.replace).toHaveBeenCalledWith("/reflect/today");
});
