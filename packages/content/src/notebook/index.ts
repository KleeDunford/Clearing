/** Every word on the Notebook screen: memories, own reframes, personal rules, thank-you notes. */
import type { OwnWords } from "@clearing/core";

/** Around any photo of a thing: a memory here, or a thing in a Pause. */
export const photoWords = {
  add: "Add a photo",
  take: "Take a photo",
  choose: "Choose one you have",
  remove: "Remove photo",
  /** Always shown where a photo is added. */
  note: "Clearing never sends your photos anywhere. A backup file leaves them out, so they won’t move to a new phone.",
  label: (item: string) => (item ? `Your photo of ${item}` : "Your photo"),
  missing: "The photo isn’t on this device.",
  denied:
    "The camera is turned off for Clearing. You can choose a photo you have, or turn the camera on in your phone’s settings.",
  openSettings: "Open phone settings",
  full: "There’s no room left here for the photo. Your words will still be saved.",
  unreadable: "That photo couldn’t be added. You can try another, or go on without one.",
};

const confirmDelete = {
  title: "Delete this?",
  body: "It will be gone from your notebook. You can’t undo this.",
  yes: "Delete it",
  no: "Keep it",
};

export const notebookWords = {
  title: "Your notebook",
  /** On its first page, before there is anything in it. */
  blank: "Your days and memories go here, in your own words.",
  /** After a hard day, in the place of the words themselves: nobody walks into those. */
  covered: "What you wrote is on this page.",
  edit: "Change it",
  save: "Save",
  saved: "Saved.",
  remove: "Delete",
  removed: "Deleted.",
  /** Under a long list, for the next few. */
  older: "Turn to older pages",
  /** Over the empty part of the notebook. */
  nothing: "Nothing here yet",
  confirmDelete,

  memories: {
    title: "Memories",
    help: "A photo and a sentence can hold what a thing means to you, whether the thing stays or goes.",
    add: "Add a memory",
    itemLabel: "What is it?",
    itemPlaceholder: "Such as Mom’s pan",
    sentenceLabel: "One sentence about it",
    sentencePlaceholder: "For example, soup every Sunday, windows steamed up",
    missing: "Add a photo or a few words to save this.",
    confirmDelete: {
      ...confirmDelete,
      body: "The words and the photo will be gone from this app. You can’t undo this.",
    },
    empty:
      "Next time something is hard to decide about, take its picture and write what it brings back.",
    example: { item: "Mom’s gray coat", sentence: "She kept peppermints in the left pocket." },
  },
  reframe: {
    title: "In your own words",
    /** Those from the evenings are here too, and come back of an evening. */
    help: "Thoughts that help. Now and then one comes back, in the evening or when you’re stuck.",
    add: "Write a thought down",
    textLabel: "The thought",
    textPlaceholder: "For example, she’d laugh at me for keeping the lid",
    beliefLabel: "When does it help? Pick one, or none.",
    missing: "Write a few words to save this.",
    empty: "When a thought helps you decide, write it down the way you’d say it.",
    /** For one they asked not to see again, and the button that takes that back. */
    putAside: "You asked not to see this one again.",
    showAgain: "Show it again",
    example: "She’d laugh at me for keeping the lid.",
  },
  rule: {
    title: "Your rules",
    help: "Small rules you make for yourself, so you don’t have to decide the same thing twice.",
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
    empty: "One is plenty to start with, and you can change it any time.",
    example: "The let-go pile leaves the same day.",
  },
  thankYous: {
    title: "Thank you notes",
    help: "From visitors to the clearing.",
    empty: "When you pass something on to a visitor in the clearing, they’ll write you one.",
  },
} satisfies Record<OwnWords["kind"], object> & Record<string, unknown>;
