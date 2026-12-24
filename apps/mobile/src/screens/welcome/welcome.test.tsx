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
import { act, fireEvent, render, screen } from "@testing-library/react-native";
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

const { who, about, tryThing, tryGuess, tryDecide, tryResult, hope, room, safety } = onramp;

it("goes from hello to Today, with something tried and three questions answered", async () => {
  await render(<WelcomeScreen />);
  await press(who.me);
  await press(about.me.button);
  await press(tryThing.button);
  await fillGlass(tryGuess.title, 6);
  await press(kitWords.next);
  await press(tryDecide.options.keep, "radio");
  await fillGlass(tryDecide.question, 2);
  expect(levelOf(tryDecide.question)).toBe(2);
  await press(kitWords.next);
  expect(screen.getByText(tryResult.easier(6, 2).title)).toBeTruthy();
  await press(kitWords.next);
  await press(hope.options[1]!, "radio");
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

it("asks six questions on the second day, one to a page, and shows the order they make", async () => {
  await store.commit(
    finishOnramp(store.getData(), { ...newOnramp(), audience: "me" }, Date.now() - DAY_MS),
  );
  mockParams = { ask: "habits" };
  await render(<WelcomeScreen />);
  const { questions, answers } = onramp.habits;
  await press(answers.rarely, "radio");
  // Saved at once, and the next one waits for them.
  expect(stickingOf(store.getData())).toEqual({ incoming: "rarely" });
  await wait(1000);
  expect(screen.getByText(questions.incoming)).toBeTruthy();
  await press(kitWords.next);
  expect(screen.getByText(questions.deciding)).toBeTruthy();
  await press(answers.often, "radio");
  await press(kitWords.next);
  for (let i = 0; i < 4; i++) await press(kitWords.skip);
  expect(profileOf(store.getData()).roadmap[0]).toBe("sort");
  expect(mockRouter.replace).toHaveBeenCalledWith("/roadmap?new=1");
});
