/** Every word in Settings and the pages behind it, one file per page. */
import type { Audience, ThemeChoice } from "@clearing/core";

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

export const settings = {
  title: "Settings",
  /** Written inside each switch, so its state never rests on color. */
  switch: { on: "On", off: "Off" },
  pages: {
    /** Their hope. The detail is what they wrote, in their own hand. */
    hope: { title: "What you’d like to do at home", none: "Nothing written yet" },
    /** The detail is the times that are on: reminders.summary. */
    reminders: { title: "Reminders", off: "Off" },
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
  /** Text size is in the kit, and first on the page. These are folded away under it. */
  look: {
    title: "Colors and movement",
    theme: { label: "Colors", options: themes },
    lessMovement: {
      title: "Less movement",
      detail: "Pages fade, and pictures stay still.",
    },
    taps: { title: "Small vibrations", detail: "A light tap when you press." },
  },
  daily: {
    discreet: {
      title: "Hide details on Today",
      detail: "No names of things and nothing you wrote, in case others see your screen.",
    },
    /** Settings.shortLookBack. Core's needless/ offers it once the habit has settled. */
    short: {
      title: "Shorter look-back",
      detail: "What came in, what went out, and how the day felt.",
    },
  },
  /** Their hope, on a page of its own. Core's `changeHope`. */
  hope: {
    title: "What would you like to be able to do at home?",
    placeholder: "Such as having my sister to stay",
    needs: "Write a few words",
    save: "Save",
    remove: "Take it away",
    /** In place of the button, once it is gone. */
    removed: "It’s gone from everywhere in Clearing.",
    undo: "Put it back",
  },
  /** Profile.audience, so a wrong choice in the first run can be undone. */
  who: {
    title: "Who Clearing is for",
    now: { me: "You", supporter: "Someone you care about" } satisfies Record<Audience, string>,
    /** Asked before changing, named after what it changes to. */
    ask: {
      supporter: {
        title: "Change to helping someone else?",
        body: "You’ll see short lessons on how to help them. Your own tools and reminders are put away. Everything you’ve written stays, and you can change back any time.",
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
    button: "Erase everything",
    title: "Erase everything on this device?",
    body: {
      me: "Everything you’ve written goes, with your photos, the clearing and your settings. It can’t be undone. Backup files you saved stay where they are.",
      supporter:
        "Everything you’ve written goes, with your place in the lessons and your settings. It can’t be undone. Backup files you saved stay where they are.",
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
