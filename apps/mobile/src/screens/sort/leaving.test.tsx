/** What leaves the house, on every page that asks about it: Today, What's waiting, the look-backs. */
import { history } from "@clearing/content/history";
import { lastDayLine, leavingWords, wayLabels } from "@clearing/content/sort";
import { formatDate, leavingPlanOf, patchMain, saveOneThing } from "@clearing/core";
import type { LeavingPlan } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { HistoryScreen } from "@/screens/history";
import { WaitingScreen } from "@/screens/pause/waiting";
import { ReflectScreen } from "@/screens/reflect";
import { TodayScreen } from "@/screens/today";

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
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
let mockNow = 0;
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));

const at = (time: string) => new Date(`2027-01-${time}:00`).getTime();
const BOOTS = { from: "sort", id: "boots" } as const;
const LAST = "2027-01-14";
const plan = () => leavingPlanOf(store.getData(), BOOTS);
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const pressText = (text: string) => fireEvent.press(screen.getByText(text));
const answers = leavingWords.answers(true);
const { anotherDay, otherWay, lastDay } = leavingWords;

/** Green boots that go back to the store, planned on January 5. */
async function boots(how: Pick<LeavingPlan, "when"> & Partial<LeavingPlan>) {
  await store.commit([
    patchMain(
      store.getData(),
      "profile",
      { onrampDoneAt: at("01T09:00"), roadmap: ["sort", "pause", "place", "reflect", "safe"] },
      mockNow,
    ),
  ]);
  const thing = { id: BOOTS.id, what: "Green boots", goes: "letGo", belief: null } as const;
  await store.commit(
    saveOneThing(store.getData(), { ...thing, plan: { way: "return", ...how } }, mockNow),
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockNow = at("05T10:00");
  await store.erase();
});

test("“Not today” on the last day says that it is, and the day after it can go another way", async () => {
  await boots({ when: LAST, backBy: LAST });
  mockNow = at("14T19:30");
  const evening = await render(<TodayScreen />);
  screen.getByText("Are the green boots gone?");
  screen.getByText("Back to the store. Today is the last day.");
  await press(answers.notToday);
  screen.getByText(
    "That’s fine. The green boots will be here tomorrow. Today is the last day they can go back.",
  );
  await evening.unmount();

  mockNow = at("15T09:00");
  const morning = await render(<TodayScreen />);
  screen.getByText("The last day to return the green boots was yesterday");
  screen.getByText("Some stores still take them, or they can go another way.");
  await press(answers.otherWay);
  await press(otherWay.save);
  screen.getByText(otherWay.missing);
  await pressText(wayLabels.donate.label);
  await press(otherWay.save);
  screen.getByText("The green boots: to donate, tomorrow.");
  // It is said, and nothing on the page says it again.
  expect(screen.queryByText(/going out today/i)).toBeNull();
  expect(plan()).toMatchObject({ way: "donate", when: "2027-01-16", done: false });
  await press("Undo");
  expect(plan()).toMatchObject({ way: "return", backBy: LAST });
  await morning.unmount();
});

test("the last day is on What’s waiting, can be added there, and a later day says so", async () => {
  await boots({ when: "2027-01-06" });
  await render(<WaitingScreen />);
  await pressText("Green boots");
  await press(lastDay.add);
  await fireEvent.press(screen.getByLabelText(formatDate(LAST)));
  await press(lastDay.save);
  expect(plan()).toMatchObject({ when: "2027-01-06", backBy: LAST });
  screen.getByText("Back to the store, tomorrow. They can go back until Thursday, January 14.");
  await press(lastDay.change);
  await press(lastDay.remove);
  expect(plan()?.backBy).toBeUndefined();
  await press(lastDay.add);
  await fireEvent.press(screen.getByLabelText(formatDate("2027-01-08")));
  await press(lastDay.save);

  await press(answers.another);
  // A week from now is too late, so the last day is offered instead.
  expect(screen.queryByText(anotherDay.week)).toBeNull();
  screen.getByText(anotherDay.lastDay("2027-01-08"));
  await press(anotherDay.own);
  await fireEvent.press(screen.getByLabelText(formatDate("2027-01-20")));
  screen.getByText(leavingWords.afterLastDay(true));
  await press(anotherDay.save);
  screen.getByText("Moved to Wednesday, January 20. That’s after the last day they can go back.");
  expect(plan()).toMatchObject({ when: "2027-01-20", backBy: "2027-01-08" });
  expect(lastDayLine(plan()!, "2027-01-08", true)).toBe("Today is the last day.");
});

test("what left stands on its day without a look-back, and can be taken off it", async () => {
  await boots({ when: "2027-01-06" });
  mockNow = at("06T19:00");
  const evening = await render(<TodayScreen />);
  await press(answers.gone);
  screen.getByText("The green boots: written down.");
  await evening.unmount();

  mockNow = at("10T12:00");
  const list = await render(<HistoryScreen />);
  expect(screen.queryByText(history.quietDay)).toBeNull();
  await press("Wednesday, January 6. Out: Green boots");
  expect(mockRouter.push).toHaveBeenCalledWith("/reflect/2027-01-06");
  await list.unmount();

  await render(<ReflectScreen date="2027-01-06" />);
  screen.getByText("Wednesday, January 6");
  screen.getByText(/^Green boots/);
  await press(history.takeOut.button);
  await press(history.takeOut.one("Green boots"));
  expect(plan()?.done).toBe(false);
  await press(history.takeOut.putBack);
  expect(plan()).toMatchObject({ done: true, leftOn: "2027-01-06" });
  await press(history.takeOut.one("Green boots"));
  await press(history.takeOut.done);
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/history");
  // It waits again, and the day it was planned for has gone by.
  expect(plan()).toMatchObject({ done: false, when: "2027-01-06" });
});

test("a way to sell has no line about a day that isn’t on the page", async () => {
  await boots({ when: "2027-01-06" });
  await render(<WaitingScreen />);
  await pressText("Green boots");
  await press(answers.otherWay);
  screen.getByText(wayLabels.sell.label);
  expect(screen.queryByText(wayLabels.sell.detail!)).toBeNull();
});
