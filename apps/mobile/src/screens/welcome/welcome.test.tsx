import { kitWords } from "@clearing/content/kit";
import { onramp } from "@clearing/content/onramp";
import {
  DAY_MS,
  finishOnramp,
  keepOnramp,
  newOnramp,
  onrampStarted,
  profileOf,
  safetyOf,
  stickingOf,
} from "@clearing/core";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { store } from "@/data";
import { fillGlass, levelOf } from "@/testing/glass";
import { WelcomeScreen } from "./index";

const mockRouter = { dismissTo: jest.fn(), replace: jest.fn(), push: jest.fn() };
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  Redirect: ({ href }: { href: string }) => `to ${href}`,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
let mockParams: { ask?: string } = {};

const press = async (name: string, role = "button") => {
  await fireEvent.press(screen.getByRole(role as "button", { name }));
};
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date("2027-01-05T10:00:00") });
  jest.clearAllMocks();
  mockParams = {};
  await store.erase();
});
afterEach(() => jest.useRealTimers());

const { who, about, hope, tryThing, tryDecide, tryResult, room, safety } = onramp;

it("goes from hello to Today, with something tried and three questions answered", async () => {
  await render(<WelcomeScreen />);
  await press(who.me);
  await press(about.me.button);
  // What they would like comes before any thing at home.
  await press(hope.options[1]!, "radio");
  await press(kitWords.next);
  await fillGlass(tryThing.question, 6);
  await press(kitWords.next);
  await press(tryDecide.options.keep, "radio");
  await fillGlass(tryDecide.question, 2);
  expect(levelOf(tryDecide.question)).toBe(2);
  await press(kitWords.next);
  expect(screen.getByText(tryResult.easier.title)).toBeTruthy();
  await press(kitWords.next);
  // No answer goes on by itself.
  await press("Kitchen", "radio");
  await wait(1000);
  expect(screen.getByText(room.title)).toBeTruthy();
  await press(kitWords.next);
  await press(safety.answers.problem, "radio");
  expect(screen.getByText(safety.note)).toBeTruthy();
  await press(kitWords.next);

  const data = store.getData();
  expect(profileOf(data)).toMatchObject({ why: hope.options[1], onrampDoneAt: Date.now() });
  expect(profileOf(data).roadmap[0]).toBe("safe");
  expect(Object.values(data.rooms)).toMatchObject([{ kind: "kitchen" }]);
  expect(safetyOf(data).answers).toEqual({ paths: "problem" });
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
});

it("keeps their own words in the list while they try a ready-made answer, and after", async () => {
  const mine = "Have my sister to stay";
  await render(<WelcomeScreen />);
  await press(who.me);
  await press(about.me.button);
  await fireEvent.changeText(screen.getByLabelText(hope.own.label), mine);
  await press(hope.options[0]!, "radio");
  await press(kitWords.next);
  await press(kitWords.back);
  expect(screen.getByLabelText(hope.own.label).props.value).toBe(hope.options[0]);
  await press(mine, "radio");
  await press(kitWords.next);
  // Nothing left at home to pick up is no failure: it goes on to the room.
  await press(tryThing.skip);
  expect(screen.getByText(room.title)).toBeTruthy();
  await press(kitWords.skip);
  await press(kitWords.skip);
  expect(profileOf(store.getData())).toMatchObject({ why: mine, values: [] });
  expect(store.getData().sorts).toEqual({});
});

it("lets them skip all of it, and keeps a way back", async () => {
  const { unmount } = await render(<WelcomeScreen />);
  await press(who.me);
  await press(about.skipAll);
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
  expect(profileOf(store.getData()).onrampDoneAt).not.toBeNull();
  await unmount();
  await render(<WelcomeScreen />);
  expect(screen.getByText(about.me.title)).toBeTruthy();
});

it("goes straight to a Pause when something is tempting them right now", async () => {
  await render(<WelcomeScreen />);
  await press(who.tempted);
  expect(mockRouter.replace).toHaveBeenCalledWith("/pause");
  expect(profileOf(store.getData()).onrampDoneAt).not.toBeNull();
  expect(onrampStarted(store.getData())).toBe(true);
});

it("opens again where they were after the app was closed", async () => {
  const kept = { ...newOnramp(), audience: "me" as const, step: "room" as const };
  await store.commit(keepOnramp(store.getData(), kept, Date.now()));
  await render(<WelcomeScreen />);
  expect(screen.getByText(room.title)).toBeTruthy();
});

it("asks six questions on the second day on two pages, and shows the order they make", async () => {
  await store.commit(
    finishOnramp(store.getData(), { ...newOnramp(), audience: "me" }, Date.now() - DAY_MS),
  );
  mockParams = { ask: "habits" };
  await render(<WelcomeScreen />);
  const { questions, answers } = onramp.habits;
  const answer = (question: string, name: string) =>
    fireEvent.press(within(screen.getByLabelText(question)).getByRole("radio", { name }));
  await answer(questions.incoming, answers.rarely);
  // Saved at once, and the others are on the same page.
  expect(stickingOf(store.getData())).toEqual({ incoming: "rarely" });
  await answer(questions.deciding, answers.often);
  // Pressed again, it stays.
  await answer(questions.deciding, answers.often);
  expect(stickingOf(store.getData())).toEqual({ incoming: "rarely", deciding: "often" });
  await press(kitWords.next);
  expect(screen.queryByLabelText(questions.incoming)).toBeNull();
  expect(screen.getByLabelText(questions.unaware)).toBeTruthy();
  await press(kitWords.skip);
  expect(profileOf(store.getData()).roadmap[0]).toBe("sort");
  expect(mockRouter.replace).toHaveBeenCalledWith("/roadmap?new=1");
});
