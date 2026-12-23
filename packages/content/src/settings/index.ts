/** Every word in Settings and the pages behind it, one file per page. */
import type { Audience, TextSize, ThemeChoice } from "@clearing/core";

export * from "./about";
export * from "./account";
export * from "./backup";
export * from "./privacy";
export * from "./reminders";

interface Choice<V extends string> {
  value: V;
  label: string;
}

const themes: Choice<ThemeChoice>[] = [
  { value: "system", label: "Same as device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const sizes: Choice<TextSize>[] = [
  { value: "normal", label: "Regular" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
];

export const settings = {
  title: "Settings",
  /** Written inside each switch, so its state never rests on color. */
  switch: { on: "On", off: "Off" },
  pages: {
    help: { title: "Help", detail: "People to call or text" },
    /** The detail is the times that are on: reminders.summary. */
    reminders: { title: "Reminders", off: "Off", browser: "Reminders work in the phone app" },
    /** The detail is when the last file was made: backup.save.last. */
    backup: { title: "Backup", never: "Keep a copy of your words" },
    account: {
      title: "Account",
      signedOut: "Optional. You don’t need one.",
      /** Signed in, and something stops the online copy. */
      attention: "Needs a look",
    },
    privacy: { title: "Privacy" },
    about: { title: "About Clearing" },
  },
  look: {
    heading: "How it looks",
    theme: { label: "Colors", options: themes },
    size: { label: "Text size", options: sizes, sample: "This is how words will look." },
    lessMovement: {
      title: "Less movement",
      detail: "Pages fade instead of sliding, and pictures stay still.",
    },
    taps: { title: "Small vibrations", detail: "A light tap from the phone when you press." },
  },
  daily: {
    heading: "Day to day",
    /** Settings.shortLookBack. Core's needless/ offers it once the habit has settled. */
    short: {
      title: "Shorter look-back",
      detail: "Three things: what came in, what went out, and how the day felt.",
    },
    discreet: {
      title: "Hide details on Today",
      detail:
        "Today won’t show names of things or your notes, in case other people see your screen.",
    },
  },
  /** Profile.audience, so a wrong choice in the first run can be undone. */
  who: {
    heading: "Who Clearing is for",
    now: {
      me: "It’s set up for you.",
      supporter: "It’s set up for helping someone you care about.",
    } satisfies Record<Audience, string>,
    /** The button that changes to the other one. */
    change: {
      me: "I’m here to help someone else",
      supporter: "I want to use it for myself",
    } satisfies Record<Audience, string>,
    /** Asked before changing, named after what it changes to. */
    ask: {
      supporter: {
        title: "Change to helping someone else?",
        body: "You’ll see short lessons on how to help them. Your own tools are put away and your reminders stop. Everything you’ve written stays, and you can change back any time.",
      },
      me: {
        title: "Change to using it for yourself?",
        body: "Your own tools and lessons come back, with everything you’ve written. You can change back any time.",
        /** The first time, there is no plan yet. */
        first:
          "There are a few questions first, so it fits you. Your lessons on helping someone stay, and you can change back any time.",
      },
    },
    confirm: "Change",
  },
  erase: {
    heading: "Start over",
    detail: "This deletes everything Clearing keeps on this device. You’ll be asked first.",
    button: "Erase everything",
    title: "Erase everything on this device?",
    body: {
      me: "This deletes all you’ve written, your photos, your rooms, the clearing and your settings. It can’t be undone. Backup files you saved stay where they are.",
      supporter:
        "This deletes your place in the lessons, all you’ve written and your settings. It can’t be undone. Backup files you saved stay where they are.",
    } satisfies Record<Audience, string>,
    /** Added when they are signed in. Erasing signs them out, or the copy would come back. */
    signedIn:
      "You’ll be signed out here. Your online copy stays, and signing in again brings it back. To delete that too, go to Account first.",
    backupFirst: "Save a backup file first",
    confirm: "Erase everything",
    cancel: "Keep it all",
    done: "Everything on this device is erased",
    doneButton: "Go to the start",
    failed: "That didn’t work, so some of it may still be here. Please try again.",
  },
};
