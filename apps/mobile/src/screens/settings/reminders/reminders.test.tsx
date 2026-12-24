import { clockLabel, reminders as words } from "@clearing/content/settings";
import { settingsOf } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";
import { Linking } from "react-native";
import { store } from "@/data";
import { RemindersScreen } from "./index";

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => ({ canGoBack: () => true, back: jest.fn() }),
}));

const phone = jest.mocked(Notifications);
type Answer = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;
const answer = (granted: boolean, canAskAgain: boolean) => ({ granted, canAskAgain }) as Answer;
const evening = () => screen.getByRole("switch", { name: new RegExp(words.evening.title) });
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));

beforeEach(async () => {
  jest.clearAllMocks();
  await act(() => store.erase());
  phone.getPermissionsAsync.mockResolvedValue(answer(false, true));
});

it("asks for permission when a reminder is turned on, not before, and then keeps its time", async () => {
  phone.requestPermissionsAsync.mockImplementation(async () => {
    phone.getPermissionsAsync.mockResolvedValue(answer(true, true));
    return answer(true, true);
  });
  await render(<RemindersScreen />);
  expect(await screen.findByText(words.permission.ask)).toBeTruthy();
  expect(phone.requestPermissionsAsync).not.toHaveBeenCalled();

  await fireEvent.press(evening());
  expect(await screen.findByText(words.time.label)).toBeTruthy();
  await press(words.time.hourLater);
  await press(words.time.minutesEarlier);
  await fireEvent.press(screen.getByRole("checkbox", { name: "Sunday" }));
  expect(settingsOf(store.getData()).reminder).toEqual({
    on: true,
    time: "20:45",
    weekdays: [1, 2, 3, 4, 5, 6],
  });
  expect(screen.getAllByText(new RegExp(clockLabel("20:45"))).length).toBeGreaterThan(0);
  expect(phone.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

it("stays off after a no, and shows the way to the phone's settings", async () => {
  phone.requestPermissionsAsync.mockResolvedValue(answer(false, false));
  const opened = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  await render(<RemindersScreen />);
  await screen.findByText(words.permission.ask);
  await fireEvent.press(evening());
  expect(await screen.findByText(words.permission.blockedTitle)).toBeTruthy();
  expect(evening()).not.toBeChecked();
  expect(settingsOf(store.getData()).reminder.on).toBe(false);
  await press(words.permission.open);
  expect(opened).toHaveBeenCalled();
});
