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
    /** The detail is when the last copy was made, or this. */
    backup: { title: "Keep a copy", none: "So your notes don’t get lost" },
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
      title: "Hide names on Today",
      detail: "No names of things and nothing you wrote, in case others see your screen.",
    },
    /** Core's `isShort`: theirs by itself with a letter about their home, until they choose. */
    short: {
      title: "Shorter look-back",
      detail: "One page: what you did, and what’s next tomorrow.",
      /** It is on by itself. */
      forLetter: "On while your letter is open. One page: what you did, and what’s next tomorrow.",
    },
  },
  /** Their hope, on a page of its own. Core's `changeHope`. */
  hope: {
    /** The same words as the row it is behind. */
    title: "What you’d like to do at home",
    placeholder: "Such as having my sister to stay",
    needs: "Write a few words",
    save: "Save",
    remove: "Remove this",
    /** In place of the button, once it is gone. */
    removed: "It’s gone from everywhere in Clearing.",
    undo: "Put it back",
  },
  /** Profile.audience, so a wrong choice in the first run can be undone. */
  who: {
    title: "Who Clearing is for",
    now: { me: "You", supporter: "Someone you care about" } satisfies Record<Audience, string>,
    /** What happens to what they wrote when they change. */
    lede: "Everything you write stays, in both parts. You can go back and forth.",
    parts: {
      me: {
        title: "You",
        detail: "Tools, lessons and a notebook for your own things",
        /** The first time, there is no plan yet. */
        first: "A few questions first. Then tools, lessons and a notebook for your own things",
      },
      supporter: {
        title: "Someone you care about",
        detail: "Lessons, words to say, and a page of your own",
        /** For someone who has a reminder on: it is quiet in this part. */
        reminders:
          "Lessons, words to say, and a page of your own. Your reminders wait until you’re back",
      },
    },
    /** For a screen reader, on the one that is open now. */
    here: "Open now",
    /** What `today.liveTogether` asks once. */
    liveTogether: { title: "Do you live together?", yes: "Yes", no: "No" },
  },
  erase: {
    button: "Erase everything",
    title: "Erase everything on this device?",
    body: {
      me: "Everything you’ve written goes, with your photos, the woods and your settings. It can’t be undone. Copies you saved stay where they are.",
      supporter:
        "Everything you’ve written goes, with your place in the lessons and your settings. It can’t be undone. Copies you saved stay where they are.",
    } satisfies Record<Audience, string>,
    /** Added when they are signed in. Erasing signs them out, or the copy would come back. */
    signedIn:
      "You’ll be signed out here. Your online copy stays, and signing in again brings it back. To delete that too, go to Account first.",
    backupFirst: "Save a copy first",
    confirm: "Erase everything",
    cancel: "Keep it all",
    done: "Everything on this device is erased",
    doneButton: "Go to the start",
    failed: "That didn’t work, so some of it may still be here. Please try again.",
  },
};
