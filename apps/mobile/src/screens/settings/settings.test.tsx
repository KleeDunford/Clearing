import { backup, settings as words } from "@clearing/content/settings";
import { exportData, patchMain, profileOf, settingsOf } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import * as files from "@/services/backup-file";
import { BackupScreen } from "./backup";
import { contentsOf } from "./backup/contents";
import { HopeScreen } from "./hope";
import { SettingsScreen } from "./index";
import { PrivacyScreen } from "./privacy";
import { WhoScreen } from "./who";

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

it("doesn't say a backup is in while this device can't save it", async () => {
  const file = JSON.stringify(exportData(store.getData(), 1000, "1.0.0"));
  await act(() => store.erase());
  jest.spyOn(files, "pickBackupFile").mockResolvedValue({ status: "picked", text: file });
  jest.mocked(AsyncStorage).multiSet.mockRejectedValueOnce(new Error("no space left"));
  await render(<BackupScreen />);
  await press(backup.restore.button);
  await press(backup.restore.confirmButton);
  expect(await screen.findByText(backup.restore.notSavedTitle)).toBeTruthy();
  expect(screen.queryByText(backup.restore.done)).toBeNull();

  await act(() => store.retry());
  expect(await screen.findByText(backup.restore.done)).toBeTruthy();
});

it("shows a supporter only what is for them", async () => {
  await write({ audience: "supporter" });
  const settings = await render(<SettingsScreen />);
  // Their Today shows what they plan for a visit, so it can be hidden. They have no look-back.
  await fireEvent.press(
    screen.getByRole("switch", { name: new RegExp(words.daily.discreet.title) }),
  );
  expect(settingsOf(store.getData()).discreet).toBe(true);
  expect(screen.queryByText(words.daily.short.title)).toBeNull();
  expect(screen.queryByText(words.pages.reminders.title)).toBeNull();
  expect(screen.queryByText(words.pages.hope.title)).toBeNull();
  await settings.unmount();

  // They can't add photos here, or be reminded.
  await render(<PrivacyScreen />);
  expect(screen.queryByText(/photo|remind/i)).toBeNull();
  await render(<BackupScreen />);
  expect(screen.queryByText(/photo|remind/i)).toBeNull();
});

it("names in a file only what is there, for someone here for another person", async () => {
  const has = () => contentsOf(exportData(store.getData(), 1000, "1.0.0"));
  await write({ audience: "supporter", why: "", liveTogether: "yes", answers: {} });
  expect(has()).toMatchObject({ hopes: false, visitPage: false, townNumbers: false });
  await write({ theirTown: { police: "555-010-1234", fire: "" } });
  expect(has()).toMatchObject({ visitPage: false, townNumbers: true });
  await write({ answers: { "visit:together": "Breakfast" } });
  expect(has()).toMatchObject({ visitPage: true, townNumbers: true });
});

it("goes from one part to the other and back, and loses nothing on the way", async () => {
  const { parts, liveTogether } = words.who;
  const answers = { "visit:together": "Lunch" };
  await write({ roadmap: ["pause"], answers });
  const button = (title: string) => screen.getByRole("button", { name: new RegExp(`^${title}`) });
  const me = await render(<WhoScreen />);
  expect(screen.queryByText(liveTogether.title)).toBeNull();
  await fireEvent.press(button(parts.supporter.title));
  expect(profileOf(store.getData()).audience).toBe("supporter");
  expect(mockRouter.dismissTo).toHaveBeenLastCalledWith("/");
  await me.unmount();

  await render(<WhoScreen />);
  await fireEvent.press(screen.getByRole("radio", { name: liveTogether.yes }));
  expect(profileOf(store.getData()).liveTogether).toBe("yes");
  await fireEvent.press(button(parts.me.title));
  expect(profileOf(store.getData())).toMatchObject({
    audience: "me",
    roadmap: ["pause"],
    liveTogether: "yes",
    answers,
  });
  // They have a plan already, so there is no first run.
  expect(mockRouter.push).not.toHaveBeenCalledWith("/welcome");
});

it("changes their hope, takes it away and puts it back", async () => {
  const button = (name: string) => screen.getByRole("button", { name });
  const field = () => screen.getByLabelText(words.hope.title);
  await render(<SettingsScreen />);
  expect(screen.getByText("I'd like to have my sister to stay")).toBeTruthy();

  await render(<HopeScreen />);
  await fireEvent.press(button(words.hope.remove));
  expect(why()).toBe("");
  expect(field().props.value).toBe("");
  expect(screen.getByText(words.hope.removed)).toBeTruthy();
  await pause();
  await fireEvent.press(button(words.hope.undo));
  expect(why()).toBe("I'd like to have my sister to stay");
  expect(field().props.value).toBe("I'd like to have my sister to stay");

  await fireEvent.changeText(field(), "Cook again");
  await fireEvent.press(button(words.hope.save));
  expect(why()).toBe("Cook again");
  expect(mockRouter.back).toHaveBeenCalled();
});
