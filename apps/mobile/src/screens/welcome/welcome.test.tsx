import { onramp } from "@clearing/content/onramp";
import { keepOnramp, newOnramp, onrampStarted, openOnramp, profileOf } from "@clearing/core";
import type { OnrampDraft } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { WelcomeScreen } from "./index";

const mockRouter = { dismissTo: jest.fn(), replace: jest.fn(), push: jest.fn() };
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  Redirect: ({ href }: { href: string }) => `to ${href}`,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
const mockSetReminder = jest.fn();
jest.mock("@/services/reminders", () => ({
  setReminder: (...asked: unknown[]) => mockSetReminder(...asked),
}));

const press = async (name: string, role = "button") => {
  await fireEvent.press(screen.getByRole(role as "button", { name }));
};
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

/** As if they had come this far, closed Clearing and opened it again. */
async function resumeAt(draft: Partial<OnrampDraft>) {
  const kept = { ...newOnramp(true), audience: "me" as const, ...draft };
  await store.commit(keepOnramp(store.getData(), kept, Date.now()));
  await render(<WelcomeScreen />);
}

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date("2027-01-05T10:00:00") });
  jest.clearAllMocks();
  await store.erase();
});
afterEach(() => jest.useRealTimers());

it("asks one question at a time, and opens again where they were", async () => {
  const { unmount } = await render(<WelcomeScreen />);
  expect(onrampStarted(store.getData())).toBe(false);
  await press(onramp.who.me);
  await wait(1000);
  expect(screen.getByText(onramp.about.me.title)).toBeTruthy();

  await unmount();
  await resumeAt({ step: "sticking" });
  expect(screen.getByText("Question 1 of 6")).toBeTruthy();
  // A second tap from an unsteady hand doesn't answer the next question too.
  await press("Often", "radio");
  await wait(450);
  await press("Often", "radio");
  await wait(1000);
  expect(screen.getByText("Question 2 of 6")).toBeTruthy();
  expect(openOnramp(store.getData()).sticking).toEqual({ incoming: "often" });
});

it("asks the phone for a reminder only when pressed, and ends well if the phone says no", async () => {
  mockSetReminder.mockResolvedValue({ status: "denied" });
  await resumeAt({ step: "reminder" });
  expect(mockSetReminder).not.toHaveBeenCalled();

  await press(onramp.reminder.yes("8:00 PM"));
  expect(mockSetReminder).toHaveBeenCalledWith("reminder", { on: true, time: "20:00" });
  expect(screen.getByText(onramp.reminder.blocked)).toBeTruthy();
  expect(mockRouter.dismissTo).not.toHaveBeenCalled();

  await press(onramp.nav.continue);
  expect(profileOf(store.getData()).onrampDoneAt).not.toBeNull();
  expect(store.getData().settings.main?.reminder.on ?? false).toBe(false);
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/");
});
