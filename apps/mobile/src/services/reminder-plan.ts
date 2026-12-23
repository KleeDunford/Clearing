/**
 * Which reminders the phone should be holding right now. Pure, so it can be tested without a phone.
 *
 * Each reminder is set for its own date instead of one that repeats. That way the words change from
 * day to day, tonight's can be taken back once the look-back is done, and they stop by themselves
 * WINDOW_DAYS after the app was last opened: nobody is reminded for ever by an app they left.
 */
import {
  addDays,
  DAY_CUTOFF_HOUR,
  dayNumber,
  hash,
  journalDateFor,
  profileOf,
  settingsOf,
  weekdayOf,
} from "@clearing/core";
import type { Data, DateKey, Ms } from "@clearing/core";

/** The two reminders, named as they are in Settings. */
export type ReminderKind = "reminder" | "nudge";

/** The words for reminders. They come from packages/content/src/settings. */
export interface ReminderWords {
  title: string;
  /**
   * One short sentence each, for the evening reminder and the daytime nudge. They can show on a
   * locked screen in front of family, so they never say what Clearing is about.
   */
  evening: readonly string[];
  daytime: readonly string[];
  /** The buttons under a reminder: an hour later, and off for good. */
  actions: { later: string; off: string };
  /** What Android calls these in the phone's own notification settings. */
  channel: string;
}

export interface PlannedReminder {
  /** Says everything about the reminder, so one that is already set never needs setting again. */
  id: string;
  at: Ms;
  body: string;
}

/** iOS holds 64 waiting notifications for each app. Two kinds for 28 days is 56. (28 is a guess.) */
export const WINDOW_DAYS = 28;

const TEXTS = { reminder: "evening", nudge: "daytime" } as const;

export function planReminders(data: Data, words: ReminderWords, now: Ms): PlannedReminder[] {
  return [...plan("reminder", data, words, now), ...plan("nudge", data, words, now)];
}

function plan(kind: ReminderKind, data: Data, words: ReminderWords, now: Ms): PlannedReminder[] {
  const { time, weekdays } = settingsOf(data)[kind];
  const texts = words[TEXTS[kind]];
  const today = journalDateFor(now);
  const planned: PlannedReminder[] = [];
  for (let i = 0; i < WINDOW_DAYS; i++) {
    const date = addDays(today, i);
    const at = momentOf(date, time);
    const body = textFor(date, weekdays, texts);
    if (at > now && body && weekdays.includes(weekdayOf(date)) && isWanted(data, kind, date))
      planned.push({ id: reminderId(kind, date, at, hash(words.title, body)), at, body });
  }
  return planned;
}

/**
 * No reminder for an evening that already has its look-back, and none for a supporter, who has no
 * evening look-back. Asked again before an "in an hour" reminder is kept.
 */
export function isWanted(data: Data, kind: ReminderKind, date: DateKey): boolean {
  if (!settingsOf(data)[kind].on || profileOf(data).audience === "supporter") return false;
  return kind === "nudge" || !data.reflections[date];
}

export function reminderId(kind: ReminderKind, date: DateKey, at: Ms, tail: string | number) {
  return `${kind}/${date}/${at}/${tail}`;
}
export function readReminderId(id: string) {
  const [kind, date = "", , tail] = id.split("/");
  return { kind: kind as ReminderKind, date, later: tail === LATER };
}
/** Marks a reminder someone put off for an hour. */
export const LATER = "later";

/**
 * When the phone's clock reads `time` ("20:00") on a journal date. The hours before 4 am belong to
 * the night before, as they do everywhere in Clearing. Built from the calendar and never by adding
 * 24 hours, so it stays at 8 pm when the clocks change.
 */
function momentOf(date: DateKey, time: string): Ms {
  const [hour = NaN, minute = NaN] = time.split(":").map(Number);
  const day = hour < DAY_CUTOFF_HOUR ? addDays(date, 1) : date;
  const [y = NaN, m = NaN, d = NaN] = day.split("-").map(Number);
  return new Date(y, m - 1, d, hour, minute).getTime();
}

/**
 * The text for a date. It counts reminders and not days, so someone reminded only on Saturdays
 * still gets a new sentence every week.
 */
function textFor(date: DateKey, weekdays: readonly number[], texts: readonly string[]) {
  const days = [...new Set(weekdays)].sort((a, b) => a - b);
  const weekday = weekdayOf(date);
  const week = (dayNumber(date) - weekday + 4) / 7;
  return texts[(week * days.length + days.indexOf(weekday)) % texts.length];
}
