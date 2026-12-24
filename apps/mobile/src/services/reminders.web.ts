/**
 * A browser can't hold a reminder until this evening, so on the web nothing is set and Settings
 * says so.
 */
import type * as Phone from "./reminders";

export const setReminder: typeof Phone.setReminder = async () => ({ status: "notSupported" });
export const reminderPermission: typeof Phone.reminderPermission = async () => "notSupported";
export const startReminders: typeof Phone.startReminders = () => {};
export const clearReminders: typeof Phone.clearReminders = async () => {};
