import { EVERY_DAY, patchMain, put, settingsOf } from "@clearing/core";
import type { Reflection } from "@clearing/core";
import { WINDOW_DAYS } from "./reminder-plan";

/** A pretend phone: what it holds, and what it says about permission. */
const mockPhone = {
  held: new Map<string, { body: string; at: number }>(),
  granted: true,
  /** What the person answers when the phone asks. */
  answer: true,
  asked: 0,
  /** Android keeps saying it could ask, even after notifications were switched off in its settings. */
  canAskAgain: undefined as boolean | undefined,
  requestFails: false,
  tap: (_response: unknown) => {},
  openedBy: null as unknown,
};
jest.mock("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: "date" },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => null),
  dismissAllNotificationsAsync: jest.fn(async () => {}),
  clearLastNotificationResponse: jest.fn(),
  getLastNotificationResponse: () => mockPhone.openedBy,
  addNotificationResponseReceivedListener: (listener: () => void) => (mockPhone.tap = listener),
  getPermissionsAsync: async () => ({
    granted: mockPhone.granted,
    canAskAgain: mockPhone.canAskAgain ?? !mockPhone.asked,
  }),
  requestPermissionsAsync: async () => {
    if (mockPhone.requestFails) throw new Error("ERR_PERMISSIONS_REQUEST_NOTIFICATIONS");
    mockPhone.asked++;
    mockPhone.granted = mockPhone.answer;
    return { granted: mockPhone.granted };
  },
  getAllScheduledNotificationsAsync: async () =>
    [...mockPhone.held.keys()].map((identifier) => ({ identifier })),
  scheduleNotificationAsync: async (r: {
    identifier: string;
    content: { body: string };
    trigger: { date: number };
  }) => void mockPhone.held.set(r.identifier, { body: r.content.body, at: r.trigger.date }),
  cancelScheduledNotificationAsync: async (id: string) => void mockPhone.held.delete(id),
  cancelAllScheduledNotificationsAsync: async () => mockPhone.held.clear(),
}));
const mockNavigate = jest.fn();
const mockDismissTo = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    navigate: (to: string) => mockNavigate(to),
    dismissTo: (to: string) => mockDismissTo(to),
  },
}));

const words = {
  title: "Clearing",
  evening: ["one", "two", "three"],
  daytime: ["breathe"],
  actions: { later: "In an hour", off: "Turn off" },
  channel: "Reminders",
};
const tonight = "2027-01-05";

let bringToFront: () => void;
/** A fresh app each time: the service keeps its state for as long as the app runs. */
async function openApp() {
  jest.resetModules();
  const { AppState, Linking } = jest.requireActual<typeof import("react-native")>("react-native");
  jest.spyOn(Linking, "openSettings").mockResolvedValue();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_event, listener) => {
    bringToFront = () => listener("active");
    return { remove() {} };
  });
  const { store } = jest.requireActual<typeof import("@/data/store")>("@/data/store");
  const service = jest.requireActual<typeof import("./reminders")>("./reminders");
  await store.erase();
  service.startReminders(words);
  await settle();
  return { store, ...service };
}
/** Lets the queued work finish. */
async function settle() {
  for (let i = 0; i < 400; i++) await Promise.resolve();
}
const held = () => [...mockPhone.held.keys()];
const reflection = (date: string) =>
  put("reflections", { id: date, createdAt: 1, updatedAt: 1 } as Reflection);
const tapOn = (identifier: string, actionIdentifier = "open") => ({
  actionIdentifier,
  notification: { request: { identifier, content: { body: "one" } } },
});

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ["queueMicrotask", "nextTick"] });
  jest.setSystemTime(new Date(2027, 0, 5, 9));
  Object.assign(mockPhone, {
    granted: false,
    answer: true,
    asked: 0,
    canAskAgain: undefined,
    requestFails: false,
    openedBy: null,
  });
  mockPhone.held.clear();
  mockNavigate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("opening the app never asks for permission", async () => {
  await openApp();
  expect(mockPhone.asked).toBe(0);
  expect(held()).toEqual([]);
});

test("turning it on asks, saves the choice and fills the phone; turning it off empties it", async () => {
  const { setReminder, store } = await openApp();
  expect(await setReminder("reminder", { on: true, time: "21:00" })).toEqual({ status: "on" });
  await settle();
  expect(mockPhone.asked).toBe(1);
  expect(settingsOf(store.getData()).reminder).toEqual({
    on: true,
    time: "21:00",
    weekdays: EVERY_DAY,
  });
  expect(held()).toHaveLength(WINDOW_DAYS);

  expect(await setReminder("reminder", { on: false })).toEqual({ status: "off" });
  await settle();
  expect(held()).toEqual([]);
  expect(mockPhone.asked).toBe(1);
});

test("a no from the phone leaves it off, and allowing it in the phone's settings turns it on", async () => {
  mockPhone.answer = false;
  const { setReminder, store } = await openApp();
  const result = await setReminder("nudge", { on: true, weekdays: [6] });
  await settle();
  expect(result.status).toBe("denied");
  expect(settingsOf(store.getData()).nudge).toMatchObject({ on: false, weekdays: [6] });
  expect(held()).toEqual([]);

  if (result.status === "denied") await result.openSettings();
  mockPhone.granted = true;
  bringToFront();
  await settle();
  expect(settingsOf(store.getData()).nudge.on).toBe(true);
  expect(held()).toHaveLength(4);
});

test("two quick changes both count, and neither undoes turning it off", async () => {
  const { setReminder, store } = await openApp();
  await setReminder("reminder", { on: true });
  void setReminder("reminder", { weekdays: [1, 2] });
  void setReminder("reminder", { time: "19:15" });
  // At once, so a screen drawn between two taps already knows about the first.
  const choice = { on: true, time: "19:15", weekdays: [1, 2] };
  expect(settingsOf(store.getData()).reminder).toEqual(choice);
  await settle();
  expect(settingsOf(store.getData()).reminder).toEqual(choice);

  void setReminder("reminder", { time: "20:00" });
  void setReminder("reminder", { on: false });
  await settle();
  expect(settingsOf(store.getData()).reminder.on).toBe(false);
  expect(held()).toEqual([]);
});

test("a phone that can't even ask counts as a no", async () => {
  mockPhone.requestFails = true;
  const { setReminder, store } = await openApp();
  expect((await setReminder("reminder", { on: true })).status).toBe("denied");
  expect(settingsOf(store.getData()).reminder.on).toBe(false);
});

test("saving the look-back takes back tonight's only, and touches nothing else", async () => {
  const { setReminder, store } = await openApp();
  await setReminder("reminder", { on: true });
  await settle();
  const before = held();
  void store.commit([reflection(tonight)]);
  await settle();
  expect(held()).toEqual(before.slice(1));
  expect(before[0]).toContain(tonight);
});

test("a look-back that arrives from another device counts too", async () => {
  const { setReminder, store } = await openApp();
  await setReminder("reminder", { on: true });
  await settle();
  void store.commit([reflection(tonight)], { remote: true });
  await settle();
  expect(held()).toHaveLength(WINDOW_DAYS - 1);
});

test("opening the app days later moves the window on without setting anything twice", async () => {
  const { setReminder } = await openApp();
  await setReminder("reminder", { on: true });
  await settle();
  const before = held();
  mockPhone.held.delete(before[0]!); // It rang.
  mockPhone.held.delete(before[1]!);
  jest.setSystemTime(new Date(2027, 0, 7, 9));
  bringToFront();
  await settle();
  expect(held()).toHaveLength(WINDOW_DAYS);
  expect(held().slice(0, WINDOW_DAYS - 2)).toEqual(before.slice(2));
});

test("a tap opens tonight's look-back, or last night's the next morning", async () => {
  await openApp();
  mockPhone.tap(tapOn(`reminder/${tonight}/1/1`));
  expect(mockNavigate).toHaveBeenLastCalledWith(`/reflect/${tonight}`);
  mockPhone.tap(tapOn("reminder/2027-01-04/1/1"));
  expect(mockNavigate).toHaveBeenLastCalledWith("/reflect/2027-01-04");
  mockPhone.tap(tapOn("reminder/2026-12-20/1/1"));
  expect(mockNavigate).toHaveBeenLastCalledWith(`/reflect/${tonight}`);
  // Today itself, and not a second one on top of a page that was left open.
  mockPhone.tap(tapOn(`nudge/${tonight}/1/1`));
  expect(mockDismissTo).toHaveBeenLastCalledWith("/");
});

test("the tap that opened the app is answered once, though it arrives twice", async () => {
  mockPhone.openedBy = tapOn(`reminder/${tonight}/1/1`);
  await openApp();
  mockPhone.tap(mockPhone.openedBy);
  expect(mockNavigate).toHaveBeenCalledTimes(1);
});

test("'in an hour' keeps one more for tonight, until the look-back is saved", async () => {
  const { setReminder, store } = await openApp();
  await setReminder("reminder", { on: true });
  await settle();
  jest.setSystemTime(new Date(2027, 0, 5, 20, 5));
  mockPhone.tap(tapOn(held()[0]!, "later"));
  bringToFront();
  await settle();
  const later = held().filter((id) => id.endsWith("/later"));
  expect(later).toHaveLength(1);
  expect(mockPhone.held.get(later[0]!)!.at).toBe(new Date(2027, 0, 5, 21, 5).getTime());
  expect(mockNavigate).not.toHaveBeenCalled();

  void store.commit([reflection(tonight)]);
  await settle();
  expect(held().filter((id) => id.endsWith("/later"))).toEqual([]);
});

test("'turn off' on the reminder turns it off and shows where to change it", async () => {
  const { setReminder, store } = await openApp();
  await setReminder("reminder", { on: true });
  await settle();
  mockPhone.tap(tapOn(held()[0]!, "off"));
  await settle();
  expect(settingsOf(store.getData()).reminder.on).toBe(false);
  expect(held()).toEqual([]);
  expect(mockNavigate).toHaveBeenCalledWith("/settings/reminders");
});

test("a reminder that was on, on a phone that now blocks it, sets nothing and says so", async () => {
  const { store, reminderPermission } = await openApp();
  mockPhone.asked = 1;
  void store.commit([
    patchMain(
      store.getData(),
      "settings",
      { reminder: { on: true, time: "20:00", weekdays: EVERY_DAY } },
      1,
    ),
  ]);
  await settle();
  expect(held()).toEqual([]);
  expect(await reminderPermission()).toBe("blocked");

  mockPhone.canAskAgain = true;
  expect(await reminderPermission()).toBe("canAsk");
  expect(held()).toEqual([]);

  // They allow it in the phone's own settings, without going through Clearing.
  mockPhone.granted = true;
  bringToFront();
  await settle();
  expect(held()).toHaveLength(WINDOW_DAYS);
});

test("a browser says plainly that it can't", async () => {
  const web = jest.requireActual<typeof import("./reminders.web")>("./reminders.web");
  expect(await web.setReminder("reminder", { on: true })).toEqual({ status: "notSupported" });
});
