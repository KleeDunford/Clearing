import { safetyWords } from "@clearing/content/safety";
import { supporterToday } from "@clearing/content/supporter";
import { today as words } from "@clearing/content/today";
import { DAY_MS, patchMain, profileOf, put, safetyOf } from "@clearing/core";
import type { SortSession } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { TodayScreen } from "./index";

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const NOW = new Date("2027-01-08T15:00:00").getTime();
const stamp = (id: string) => ({ id, createdAt: NOW - 1, updatedAt: NOW - 1 });
const pile: SortSession = {
  ...stamp("shelf"),
  journalDate: "2027-01-07",
  area: "Hall shelf",
  roomId: null,
  category: "mixed",
  plannedMinutes: 10,
  actualSeconds: 600,
  predicted: 6,
  peak: 6,
  end: 3,
  counts: null,
  beliefs: [],
  hardest: "",
  easier: "",
  reframeHelped: null,
  // It was to leave yesterday. A pile for today is not asked about before the evening.
  letGoPlan: { way: "donate", when: "2027-01-07", done: false },
  maybeBoxId: null,
  stoppedEarly: false,
  firstTry: false,
};
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const plan = () => store.getData().sorts.shelf!.letGoPlan;

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  await store.erase();
  await store.commit([
    patchMain(
      store.getData(),
      "profile",
      { onrampDoneAt: NOW - 3 * DAY_MS, roadmap: ["pause", "sort", "place", "reflect", "safe"] },
      NOW,
    ),
    put("course", { ...stamp("me-1"), cardIndex: 0, furthest: 3, answers: {}, completedAt: NOW }),
    put("sorts", pile),
  ]);
});
afterEach(() => jest.useRealTimers());

it("answers the let-go pile in place, and takes an answer back", async () => {
  await render(<TodayScreen />);
  setDoubleTap(450);
  await press(words.letGo.kept);
  // The second tap of an unsteady hand lands on whatever took the question's place.
  await press(words.helpNow.items.tempted.title);
  expect(mockRouter.push).not.toHaveBeenCalled();
  setDoubleTap(0);
  expect(plan()).toBeNull();
  expect(screen.getByText(words.letGo.said.kept)).toBeTruthy();
  expect(screen.queryByText(words.letGo.left)).toBeNull();

  await press(words.undo);
  expect(plan()).toEqual(pile.letGoPlan);
  expect(screen.queryByText(words.letGo.said.kept)).toBeNull();
  expect(mockRouter.push).not.toHaveBeenCalled();
});

it("keeps the three doors for right now, whatever else is going on", async () => {
  await render(<TodayScreen />);
  const { tempted, sort, stuck } = words.helpNow.items;
  for (const [{ title }, route] of [
    [tempted, "/pause"],
    [sort, "/sort"],
    [stuck, "/reframes"],
  ] as const) {
    await press(title);
    await act(async () => jest.advanceTimersByTime(500));
    expect(mockRouter.push).toHaveBeenLastCalledWith(route);
  }
});

/** The let-go pile is out of the way, and something at home isn't safe. */
const unsafe = () =>
  store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    patchMain(store.getData(), "safety", { answers: { paths: "problem" } }, NOW),
  ]);

it("keeps the safety step in sight, one step at a time, with a way to put it off", async () => {
  await unsafe();
  await render(<TodayScreen />);
  const [first, second] = safetyWords.items.paths.fixes;
  // It leads when nothing else does, and its answers are right there.
  expect(screen.getByText(first!)).toBeTruthy();
  await press(words.safety.how);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety?item=paths");

  await press(words.safety.did);
  expect(screen.getByText(second!)).toBeTruthy();
  await press(words.undo);
  expect(screen.getByText(first!)).toBeTruthy();
  expect(safetyOf(store.getData()).stepsDone).toEqual({ paths: [] });

  await press(words.safety.later);
  expect(screen.queryByText(first!)).toBeNull();
  expect(screen.getByText(words.safety.said.later)).toBeTruthy();
});

it("offers the short questions as one row, and puts them away for good with one tap", async () => {
  await store.commit([put("sorts", { ...pile, letGoPlan: null })]);
  await render(<TodayScreen />);
  const { title } = words.questions.home;
  expect(screen.getByText(title)).toBeTruthy();
  await press(words.putAway(title));
  expect(screen.queryByText(title)).toBeNull();
  expect(profileOf(store.getData()).asked).toEqual({ home: "2027-01-08" });
  await press(words.undo);
  expect(screen.getByText(title)).toBeTruthy();
});

describe("for a supporter", () => {
  const plan = (answers: Record<string, string>) =>
    store.commit([patchMain(store.getData(), "profile", { audience: "supporter", answers }, NOW)]);
  const { visit, after, fight, say } = supporterToday;

  it("has the head and the foot of everybody's Today, without the tools", async () => {
    await plan({});
    await render(<TodayScreen />);
    expect(screen.getByText(/^Friday, January.8$/)).toBeTruthy();
    expect(screen.getByText(supporterToday.line.lesson)).toBeTruthy();
    expect(screen.getByText(say.title)).toBeTruthy();
    expect(screen.getByText(words.links.settings)).toBeTruthy();
    expect(screen.queryByText(words.links.tools)).toBeNull();
    // Nothing says there will be a fight.
    expect(screen.queryByText(fight.title)).toBeNull();
  });

  it("leads with the visit on its day, and then asks how it went", async () => {
    await plan({ "visit:when": "2027-01-08", "visit:part": "midday", "visit:together": "Lunch" });
    const noon = await render(<TodayScreen />);
    expect(screen.getByText(visit.title)).toBeTruthy();
    expect(screen.getByText("Lunch")).toBeTruthy();
    // It has begun, and it may be going badly.
    expect(screen.getByText(fight.title)).toBeTruthy();
    await noon.unmount();

    jest.setSystemTime(new Date("2027-01-08T20:30:00"));
    await render(<TodayScreen />);
    expect(screen.queryByText("Lunch")).toBeNull();
    expect(screen.getByText(fight.title)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: after.skip }));
    expect(screen.queryByText(after.title)).toBeNull();
    // Pressed by mistake: it is all there again.
    await fireEvent.press(screen.getByRole("button", { name: words.undo }));
    expect(screen.getByText(after.title)).toBeTruthy();
  });

  it("hides what they planned from other people's eyes, if they like", async () => {
    await plan({ "visit:when": "2027-01-08", "visit:together": "Lunch" });
    await store.commit([patchMain(store.getData(), "settings", { discreet: true }, NOW)]);
    await render(<TodayScreen />);
    expect(screen.getByText(visit.title)).toBeTruthy();
    expect(screen.queryByText("Lunch")).toBeNull();
  });
});
