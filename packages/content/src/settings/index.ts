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
  detail?: string;
}

const themes: Choice<ThemeChoice>[] = [
  { value: "system", label: "Same as this device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const sizes: Choice<TextSize>[] = [
  { value: "normal", label: "Regular" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
];
const audiences: Choice<Audience>[] = [
  { value: "me", label: "For me", detail: "Letting go and bringing less in, at my own pace" },
  {
    value: "supporter",
    label: "For someone I care about",
    detail: "Short lessons on how to help them",
  },
];

export const settings = {
  title: "Settings",
  look: {
    heading: "How it looks",
    theme: { label: "Colors", options: themes },
    size: { label: "Text size", options: sizes, sample: "This is how words will look." },
    lessMovement: {
      title: "Less movement",
      detail: "Screens change without sliding, and the glade stays still.",
    },
    taps: { title: "Small vibrations", detail: "A light tap from the phone when you press." },
  },
  lookBack: {
    heading: "Your evening look-back",
    /** Settings.shortLookBack. Core's needless/ offers it once the habit has settled. */
    short: {
      title: "Shorter look-back",
      detail: "Three things: what came in, what went out, and how the day felt.",
    },
  },
  home: {
    heading: "At home",
    discreet: {
      title: "Hide details on Today",
      detail:
        "Names of things and your notes stay off the Today screen. Good if other people see your screen.",
    },
  },
  /** Profile.audience, so a wrong choice in the first run can be undone. */
  who: {
    heading: "Who Clearing is for",
    options: audiences,
    help: "You can switch any time. Everything you've written stays.",
  },
  more: {
    heading: "More",
    reminders: { title: "Reminders", off: "Off" },
    backup: { title: "Backup", detail: "Keep a copy of what you've written" },
    account: { title: "Account", signedOut: "Optional. You don't need one." },
    privacy: { title: "Privacy", detail: "What is kept, where, and who can see it" },
    about: { title: "About Clearing", detail: "What it is, and what it isn't" },
    help: { title: "Help", detail: "People to call, and what to do if a home isn't safe" },
  },
  erase: {
    heading: "Start over",
    button: "Erase everything",
    title: "Erase everything on this device?",
    body: "This deletes all you've written, your photos, your rooms, the glade and your settings. It can't be undone. Backup files you saved elsewhere are not touched.",
    /** Added when they are signed in. Erasing signs them out first, or the copy would come back. */
    signedIn:
      "You'll be signed out here. Your online copy stays, and signing in again brings it back. To delete that too, go to Account first.",
    backupFirst: "Save a backup file first",
    confirm: "Erase everything",
    cancel: "Keep it all",
    done: "Everything on this device is erased.",
    failed: "That didn't work, so some of it may still be here. Please try again.",
  },
};
