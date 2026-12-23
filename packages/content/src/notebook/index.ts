/** Every word on the Notebook screen: memories, own reframes, personal rules, thank-you notes. */
import type { OwnWords } from "@clearing/core";

/** Around any photo of a thing: a memory here, or a thing in a Pause. */
export const photoWords = {
  add: "Add a photo",
  take: "Take a photo",
  choose: "Choose one you have",
  remove: "Remove the photo",
  /** Always shown where a photo is added. */
  note: "Photos stay on this device. They aren't in your backups, so they won't move to a new phone.",
  label: (item: string) => (item ? `Your photo of ${item}` : "Your photo"),
  missing: "The photo isn't on this device.",
  denied:
    "The camera is turned off for Clearing. You can choose a photo you have, or turn the camera on in Settings.",
  openSettings: "Open Settings",
  full: "There's no room left here for the photo. Your words will still be saved.",
  unreadable: "That photo couldn't be added. You can try another, or go on without one.",
};

/** Asked when a page they were writing on is closed before it is saved: here, and for a Maybe box. */
export const unsavedWords = {
  title: "Leave without saving?",
  body: "What you changed on this page won't be kept.",
  leave: "Leave without saving",
  stay: "Keep writing",
};

const confirmDelete = {
  title: "Take this out?",
  body: "It will be gone from your notebook. You can't undo this.",
  yes: "Take it out",
  no: "Keep it",
};

export const notebookWords = {
  title: "Notebook",
  lede: "Things worth keeping that take up no room.",
  add: "Add",
  edit: "Change it",
  save: "Save",
  cancel: "Cancel",
  remove: "Take it out",
  /** Under a long list, for the next few. */
  older: "Turn to older pages",
  confirmDelete,

  memories: {
    title: "Memories",
    help: "A photo and a sentence can hold what a thing means to you, whether the thing stays or goes.",
    add: "Add a memory",
    itemLabel: "What is it?",
    itemPlaceholder: "For example, Mom's saucepan",
    sentenceLabel: "One sentence about it",
    sentencePlaceholder: "For example, soup every Sunday, windows steamed up",
    missing: "Add a photo or a few words to save this.",
    confirmDelete: {
      ...confirmDelete,
      body: "The words and the photo will be gone from this app. You can't undo this.",
    },
    empty:
      "No memories yet. Next time something is hard to decide about, take its picture and write what it brings back.",
  },
  reframe: {
    title: "In your own words",
    help: "Thoughts that have helped you. They'll come up first when you're stuck.",
    add: "Write a thought down",
    textLabel: "The thought",
    textPlaceholder: "For example, she'd laugh at me for keeping the lid",
    beliefLabel: "When does it help? Pick one, or none.",
    missing: "Write a few words to save this.",
    empty: "Nothing here yet. When a thought helps you decide, write it down the way you'd say it.",
  },
  rule: {
    title: "Your rules",
    help: "Small rules you make for yourself, so you don't have to decide the same thing twice.",
    add: "Make a rule",
    textLabel: "The rule",
    textPlaceholder: "For example, no spot at home, no coming home",
    /** Offered to tap, and to change. */
    ideas: [
      "If it has no spot at home, I wait a day.",
      "One comes in, one goes out.",
      "The let-go pile leaves the same day.",
      "I open the mail standing next to the recycling.",
      "Free things get the same questions as bought ones.",
    ],
    ideasLabel: "Some ideas to start from",
    missing: "Write a few words to save this.",
    empty: "No rules yet. One is plenty to start with, and you can change it any time.",
  },
  thankYous: {
    title: "Thank-you notes",
    help: "From visitors to your clearing.",
    empty:
      "No notes yet. When you pass something on in your clearing, a visitor may leave you one.",
  },
} satisfies Record<OwnWords["kind"], object> & Record<string, unknown>;
