import { supporterToday } from "@clearing/content/supporter";
import { today as words } from "@clearing/content/today";
import { DAY_MS, patchMain, put } from "@clearing/core";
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
  letGoPlan: { way: "donate", when: "2027-01-08", done: false },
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

  await press(words.letGo.undo);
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

it("offers a supporter help after a fight in the evening, and not in the afternoon", async () => {
  await store.commit([patchMain(store.getData(), "profile", { audience: "supporter" }, NOW)]);
  const fight = () => screen.queryByText(supporterToday.fight.title);
  const afternoon = await render(<TodayScreen />);
  expect(screen.getByText(supporterToday.say.title)).toBeTruthy();
  expect(fight()).toBeNull();
  await afternoon.unmount();
  jest.setSystemTime(new Date("2027-01-08T20:30:00"));
  await render(<TodayScreen />);
  expect(fight()).toBeTruthy();
});
