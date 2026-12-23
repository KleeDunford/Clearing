import { backup, settings as words } from "@clearing/content/settings";
import { patchMain, profileOf } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import * as files from "@/services/backup-file";
import { BackupScreen } from "./backup";
import { SettingsScreen } from "./index";

const mockRouter = {
  canGoBack: () => true,
  back: jest.fn(),
  push: jest.fn(),
  dismissTo: jest.fn(),
};
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-notifications", () => ({
  cancelAllScheduledNotificationsAsync: async () => {},
  dismissAllNotificationsAsync: async () => {},
}));

const press = (name: string) => fireEvent.press(screen.getAllByRole("button", { name }).at(-1)!);
/** Longer than a shaky second tap, which is let go. */
const pause = () => act(() => new Promise((done) => setTimeout(done, 500)));
const why = () => profileOf(store.getData()).why;
const write = (patch: object) =>
  act(() => store.commit([patchMain(store.getData(), "profile", patch, 1000)]));

beforeEach(async () => {
  jest.restoreAllMocks();
  await act(() => store.erase());
  await write({ audience: "me", why: "I'd like to have my sister to stay" });
});

it("saves a file, erases everything, and brings it all back", async () => {
  let file = "";
  jest.spyOn(files, "saveBackupFile").mockImplementation(async (json) => {
    file = json;
    return "ready";
  });
  const { unmount } = await render(<SettingsScreen />);
  await press(words.erase.button);
  await press(words.erase.backupFirst);
  expect(await screen.findByText(backup.save.done.phone)).toBeTruthy();
  await pause();
  await press(words.erase.confirm);
  expect(await screen.findByText(words.erase.done)).toBeTruthy();
  expect(why()).toBe("");
  await unmount();

  jest.spyOn(files, "pickBackupFile").mockResolvedValue({ status: "picked", text: file });
  await render(<BackupScreen />);
  // Nothing is here to save, so that isn't offered.
  expect(screen.queryByText(backup.save.heading)).toBeNull();
  await press(backup.restore.button);
  expect(await screen.findByText(backup.restore.confirmTitle)).toBeTruthy();
  expect(why()).toBe("");
  await press(backup.restore.confirmButton);
  expect(await screen.findByText(backup.restore.doneTitle)).toBeTruthy();
  expect(why()).toBe("I'd like to have my sister to stay");
});

it("shows a supporter only what is for them", async () => {
  await write({ audience: "supporter" });
  await render(<SettingsScreen />);
  expect(screen.getByRole("button", { name: new RegExp(words.pages.help.title) })).toBeTruthy();
  expect(screen.queryByText(words.daily.heading)).toBeNull();
  expect(screen.queryByText(words.pages.reminders.title)).toBeNull();
});
