/** Words for Settings > Reminders, and the notifications themselves. */
import type { DayPart } from "@clearing/core";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "20:00" becomes "8:00 PM". */
export function clockLabel(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/**
 * Weekday numbers (0 is Sunday) in words: "Every day", "Weekdays", "Monday and Friday", "Mon, Tue
 * and Sat".
 */
export function daysLabel(weekdays: readonly number[]): string {
  const on = [0, 1, 2, 3, 4, 5, 6].filter((d) => weekdays.includes(d));
  const set = on.join("");
  if (set === "") return "No days picked";
  if (set === "0123456") return "Every day";
  if (set === "12345") return "Weekdays";
  if (set === "06") return "Weekends";
  const names = on.map((d) => (on.length > 2 ? SHORT : DAYS)[d]);
  return names.length === 1
    ? `${names[0]}s`
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const PARTS: Record<DayPart, string> = {
  morning: "in the morning",
  midday: "around midday",
  afternoon: "in the afternoon",
  evening: "in the evening",
  night: "late at night",
};

export const reminders = {
  title: "Reminders",
  lede: "Quiet notes from your phone, if you want them.",
  evening: {
    title: "Evening reminder",
    detail: "A quiet nudge to look back at your day",
  },
  nudge: {
    title: "Daytime nudge",
    detail: "For the time when things tempt you most",
    /**
     * What stands out in their own notes (core `whenItComesIn`): a weekday, a part of the day, or
     * both. Those are counted apart, so this never claims "Saturday mornings". It is an offer:
     * nothing is on until they say yes.
     */
    suggestion: (weekday: number | null, part: DayPart | null) => {
      const day = weekday === null ? "" : `on ${DAYS[weekday]}s`;
      const when = [day, part ? PARTS[part] : ""].filter(Boolean).join(" and ");
      return `From what you’ve written down, things tempt you most ${when}. Would a nudge help then?`;
    },
    accept: "Yes, remind me then",
    decline: "No, thank you",
  },
  /** Opens the time and the days, under the line that says them. */
  change: "Change time or days",
  time: {
    label: "Time",
    hourLater: "One hour later",
    hourEarlier: "One hour earlier",
    minutesLater: "15 minutes later",
    minutesEarlier: "15 minutes earlier",
    am: "AM",
    pm: "PM",
    /** Read out in place of the letters. */
    morning: "AM, before noon",
    evening: "PM, after noon",
  },
  days: {
    label: "Days",
    short: SHORT,
    names: DAYS,
    every: "Every day",
  },
  noDays: "Pick at least one day, or turn this off.",
  /** One line for the Settings list: "8:00 PM, every day". */
  summary: (time: string, weekdays: readonly number[]) =>
    `${clockLabel(time)}, ${lowerFirst(daysLabel(weekdays))}`,
  preview: {
    heading: "What it might say",
    detail: "Reminders can show on your lock screen, so they never say what Clearing is about.",
  },
  permission: {
    /** Shown until the phone has asked its own question. */
    ask: "The first time you turn one on, your phone will ask about notifications. Choose Allow.",
    blockedTitle: "Notifications are off for Clearing",
    blocked: "Your phone won’t show a reminder until you turn them on in its settings.",
    open: "Open phone settings",
  },
  /** All there is to say in a browser: the row in Settings, and the page for whoever ends up there. */
  browser: "A browser can’t remind you. A daily alarm on your phone can.",
};

function lowerFirst(text: string): string {
  // Day names keep their capital; "Every day" and the like join a sentence.
  return SHORT.some((d) => text.startsWith(d)) ? text : text[0]!.toLowerCase() + text.slice(1);
}

/**
 * The notification texts. They show on a lock screen in front of family, so they never mention
 * things, sorting, rooms or letting go, and never hint that anything was missed.
 */
export const notifications = {
  title: "Clearing",
  evening: [
    "A few quiet minutes, if you’d like them.",
    "How was today? Two minutes is plenty.",
    "Kettle on, feet up, a look back at the day.",
    "Any kind of day is worth a line.",
    "There’s a light on, if you’d like to look in.",
    "One small moment from today. Any moment will do.",
    "Time to put today to bed.",
    "What will you remember from today?",
    "Before you sleep: a breath, and a look back.",
    "Good day, hard day, plain day. All welcome here.",
  ],
  daytime: [
    "A minute to breathe, if you’d like one.",
    "Your pause is one tap away.",
    "How are you feeling right now?",
    "Slow is a fine speed today.",
    "A good moment for a glass of water and a slow breath.",
  ],
  /** Buttons on the notification: snooze and off are one tap. */
  actions: { later: "In an hour", off: "Turn off" },
};
