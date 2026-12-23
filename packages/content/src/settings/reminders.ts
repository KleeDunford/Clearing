/** Words for Settings > Reminders, and the notifications themselves. */
import type { DayPart } from "@clearing/core";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "20:00" becomes "8:00 PM". */
export function clockLabel(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Weekday numbers (0 is Sunday) in words: "Every day", "Weekdays", "Monday and Friday". */
export function daysLabel(weekdays: readonly number[]): string {
  const on = [0, 1, 2, 3, 4, 5, 6].filter((d) => weekdays.includes(d));
  const set = on.join("");
  if (set === "") return "No days picked";
  if (set === "0123456") return "Every day";
  if (set === "12345") return "Weekdays";
  if (set === "06") return "Weekends";
  const names = on.map((d) => DAYS[d]);
  return names.length === 1
    ? `${names[0]}s`
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** "on Saturday mornings", "around midday on Saturdays". */
function dayAndPart(weekday: number, part: DayPart): string {
  const day = DAYS[weekday] ?? "";
  return part === "midday" ? `around midday on ${day}s` : `on ${day} ${part}s`;
}

export const reminders = {
  title: "Reminders",
  lede: "None are on unless you turn them on.",
  evening: {
    title: "Evening reminder",
    detail: "A quiet nudge to look back at your day",
  },
  nudge: {
    title: "Daytime nudge",
    detail: "For a time of day when wanting things is strongest",
    /** From their own look-backs. An offer: nothing is on until they say yes. */
    suggestion: (weekday: number, part: DayPart) =>
      `Your look-backs show you often want things ${dayAndPart(weekday, part)}. Would a nudge help then?`,
    accept: "Yes, remind me then",
    decline: "No, thank you",
  },
  time: "Time",
  days: { label: "Days", short: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], names: DAYS },
  noDays: "Pick at least one day, or turn this off.",
  /** One line for the Settings list: "8:00 PM, every day". */
  summary: (time: string, weekdays: readonly number[]) =>
    `${clockLabel(time)}, ${lowerFirst(daysLabel(weekdays))}`,
  preview: {
    heading: "What it might say",
    detail: "Reminders can show on your lock screen, so they never say what Clearing is about.",
  },
  permission: {
    /** Before the phone's own question. */
    ask: "Your phone will ask if Clearing can send notifications. Say yes to get this reminder.",
    blockedTitle: "Your phone is blocking this",
    blocked: "Notifications are off for Clearing. You can turn them on in your phone's settings.",
    open: "Open phone settings",
  },
  browser:
    "Reminders need the Clearing app on a phone. If you use a browser, a daily alarm on your phone works well too.",
  /** Offered once the evening habit has settled (P3). */
  fewer: {
    title: "You may not need this every day",
    body: "You've looked back on most evenings lately. That habit is yours now. Would you like fewer reminders?",
    some: "Three evenings a week",
    none: "Turn it off",
    keep: "Keep it as it is",
  },
};

function lowerFirst(text: string): string {
  // Day names keep their capital; "Every day" and the like join a sentence.
  return DAYS.some((d) => text.startsWith(d)) ? text : text[0]!.toLowerCase() + text.slice(1);
}

/**
 * The notification texts. They show on a lock screen in front of family, so they never mention
 * things, sorting, rooms or letting go, and never hint that anything was missed.
 */
export const notifications = {
  title: "Clearing",
  evening: [
    "A few quiet minutes, if you'd like them.",
    "How was today? Two minutes is plenty.",
    "Kettle on, feet up, a look back at the day.",
    "Any kind of day is worth a line.",
    "There's a light on in the glade.",
    "One small moment from today. Any moment will do.",
    "Time to put today to bed.",
    "How did today go? A few words is fine.",
    "Before you sleep: a breath, and a look back.",
    "Good day, hard day, plain day. All welcome here.",
  ],
  daytime: [
    "A minute to breathe, if you'd like one.",
    "Your pause is one tap away.",
    "How are you feeling right now?",
    "Slow is a fine speed today.",
    "A good moment for a glass of water and a slow breath.",
  ],
  /** Buttons on the notification: snooze and off are one tap. */
  actions: { later: "In an hour", off: "Turn off" },
};
