/**
 * The evening reminder and the daytime nudge: notifications the phone itself holds. No server and
 * no push. What should be set is worked out in reminder-plan.ts; this file asks for permission,
 * makes the phone match the plan, and answers a tap. (Browsers: reminders.web.ts.)
 */
import { addDays, HOUR_MS, journalDateFor, patchMain, settingsOf } from "@clearing/core";
import type { Settings } from "@clearing/core";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { router } from "expo-router";
import { AppState, Linking, Platform } from "react-native";
import { store } from "@/data/store";
import { now } from "./clock";
import { isWanted, LATER, planReminders, readReminderId, reminderId } from "./reminder-plan";
import type { PlannedReminder, ReminderKind, ReminderWords } from "./reminder-plan";

export type { ReminderKind, ReminderWords } from "./reminder-plan";
export type ReminderChoice = Settings["reminder"];

export type SetReminderResult =
  | { status: "on" }
  | { status: "off" }
  /** The phone says no. The reminder stays off, and turns on if they allow it in `openSettings`. */
  | { status: "denied"; openSettings: () => Promise<void> }
  /** A browser. */
  | { status: "notSupported" };

const CHANNEL = "reminders";
const CATEGORY = "reminder";
const TURN_OFF = "off";

let words: ReminderWords | undefined;
/** What to turn on if they allow it in the phone's settings. */
let afterSettings: ReminderKind | undefined;

/**
 * Changes a reminder and saves it in Settings. Turning one on is the only thing in Clearing that
 * asks for notification permission.
 */
export async function setReminder(
  kind: ReminderKind,
  change: Partial<ReminderChoice>,
): Promise<SetReminderResult> {
  afterSettings = undefined;
  const { on: wasOn } = settingsOf(store.getData())[kind];
  const wanted = change.on ?? wasOn;
  // Saved before asking the phone, so quick taps on the days add up. "On" waits for its yes.
  save(kind, { ...change, on: wanted && wasOn });
  if (!wanted) return { status: "off" };
  const allowed = await askPermission().catch(() => false);
  if (allowed !== wasOn) save(kind, { on: allowed });
  if (allowed) return { status: "on" };
  return {
    status: "denied",
    openSettings: () => {
      afterSettings = kind;
      return Linking.openSettings();
    },
  };
}

/**
 * For Settings, which shows the choice as saved. While a reminder is on, anything but "allowed"
 * means it can't ring, so say so. "canAsk" is not the same as never asked: Android still says it
 * after notifications were switched off in the phone's settings. Look again when the app comes back
 * to the front.
 */
export async function reminderPermission(): Promise<
  "allowed" | "canAsk" | "blocked" | "notSupported"
> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  return granted ? "allowed" : canAskAgain ? "canAsk" : "blocked";
}

/** Call once, after data has loaded. */
export function startReminders(reminderWords: ReminderWords) {
  words = reminderWords;
  // A reminder is an invitation to open Clearing. With the app already open, it stays quiet.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  Notifications.addNotificationResponseReceivedListener(answer);
  const openedBy = Notifications.getLastNotificationResponse();
  if (openedBy) answer(openedBy);

  // Watches the data, not only commits, so a look-back that arrives by sync counts too.
  let seen = store.getData();
  store.subscribe(() => {
    const data = store.getData();
    const same =
      data.settings === seen.settings &&
      data.reflections === seen.reflections &&
      data.profile === seen.profile;
    seen = data;
    if (!same) void refresh();
  });
  AppState.addEventListener("change", (state) => state === "active" && void opened());
  void opened();
}

/** Takes back everything, set or showing. */
export async function clearReminders() {
  afterSettings = undefined;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

/** The app came to the front: old reminders have done their job, and the window moves on. */
async function opened() {
  void Notifications.dismissAllNotificationsAsync().catch(() => {});
  const asked = afterSettings;
  afterSettings = undefined;
  if (asked && (await reminderPermission()) === "allowed") save(asked, { on: true });
  await refresh();
}

function save(kind: ReminderKind, change: Partial<ReminderChoice>) {
  const data = store.getData();
  const choice = { ...settingsOf(data)[kind], ...change };
  void store.commit([patchMain(data, "settings", { [kind]: choice }, now())]);
}

async function askPermission(): Promise<boolean> {
  // Android only asks once there is a channel to ask about.
  await setUp();
  if ((await Notifications.getPermissionsAsync()).granted) return true;
  const request = { ios: { allowAlert: true, allowSound: false, allowBadge: false } };
  return (await Notifications.requestPermissionsAsync(request)).granted;
}

async function setUp() {
  if (!words) return;
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: words.channel,
      importance: AndroidImportance.DEFAULT,
      sound: null,
      showBadge: false,
    });
  // Both open the app. A button that works in the background is lost when the app isn't running.
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: LATER, buttonTitle: words.actions.later },
    { identifier: TURN_OFF, buttonTitle: words.actions.off },
  ]);
}

let last = Promise.resolve();
let waiting = false;
/** One at a time, each with the newest data. A failure is left for the next time the app opens. */
function refresh(): Promise<void> {
  if (waiting) return last;
  waiting = true;
  last = last
    .then(() => {
      waiting = false;
      return matchPhoneToPlan();
    })
    .catch(() => {});
  return last;
}

async function matchPhoneToPlan() {
  if (!words) return;
  const data = store.getData();
  const missing = new Map(planReminders(data, words, now()).map((r) => [r.id, r]));
  for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) {
    if (missing.delete(identifier)) continue;
    const { kind, date, later } = readReminderId(identifier);
    if (!later || !isWanted(data, kind, date))
      await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (!missing.size || (await reminderPermission()) !== "allowed") return;
  await setUp();
  // One whose minute has just passed is refused. The others still count.
  for (const reminder of missing.values()) await hold(reminder).catch(() => {});
}

async function hold({ id, at, body }: PlannedReminder) {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: words?.title, body, sound: false, categoryIdentifier: CATEGORY },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: CHANNEL,
    },
  });
}

let answered = "";
/** A tap on a reminder or one of its buttons. */
function answer({ actionIdentifier, notification }: Notifications.NotificationResponse) {
  const { identifier, content } = notification.request;
  // The tap that opened the app can arrive twice: as the last response and as an event.
  const tap = `${identifier}/${actionIdentifier}`;
  if (tap === answered) return;
  answered = tap;
  Notifications.clearLastNotificationResponse();

  const { kind, date } = readReminderId(identifier);
  if (actionIdentifier === LATER) {
    const at = now() + HOUR_MS;
    void hold({ id: reminderId(kind, date, at, LATER), at, body: content.body ?? "" });
  } else if (actionIdentifier === TURN_OFF) {
    void setReminder(kind, { on: false });
    router.navigate("/settings/reminders");
  } else if (kind === "reminder") {
    // Last night's reminder, tapped the next morning, is still about last night.
    const today = journalDateFor(now());
    router.navigate(`/reflect/${date === addDays(today, -1) ? date : today}`);
  } else {
    // Back to Today, and not a second one on top: a page left open under it would keep what it
    // holds, even after everything is erased.
    router.dismissTo("/");
  }
}
