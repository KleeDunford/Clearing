import type { TextSize } from "@clearing/core";

const APP = "Clearing";

/** Words built into the shared parts of the app: the header, sheets, the day picker, the Help link. */
export const kitWords = {
  back: "Back",
  close: "Close",
  goBack: "Go back",
  /** The main button of a step, and the plain words under it when the step can be left empty. */
  next: "Continue",
  skip: "Skip",
  /** Over a pale sample on an empty page. */
  example: "An example",
  /** The glass that says how something feels. */
  glass: {
    /** In place of the number, until it is touched. */
    hint: "Tap the glass",
    /** For screen readers. `end` is the word for the bottom or the top, at 0 and at 10. */
    none: "Not answered yet",
    of: (level: number, end = "") => `${level} of 10${end && `, ${end}`}`,
  },
  progress: "Progress",
  /** Said after the title of a step, to someone who listens to the app. */
  step: (at: number, of: number) => `Step ${at} of ${of}`,
  /** What a browser shows in its tab and keeps in its history. */
  pageTitle: (page: string) => (page && page !== APP ? `${page} · ${APP}` : APP),
  /** Pages whose own title holds the person's words, which stay out of the browser's history. */
  pages: { room: "A room", maybe: "Maybe box", thought: "Stuck on one thing" },
  /** The five tabs together, as a place to jump to. */
  mainPages: "Main pages",
  help: "Help",
  tabs: {
    today: "Today",
    learn: "Learn",
    rooms: "Rooms",
    notebook: "Notebook",
    glade: "Clearing",
  },
  /** In Settings, and at the top of the welcome's pages. */
  textSize: {
    title: "Text size",
    options: [
      { value: "normal", label: "Regular" },
      { value: "large", label: "Large" },
      { value: "larger", label: "Larger" },
    ] satisfies { value: TextSize; label: string }[],
    sample: "This is how words will look.",
    done: "Done",
  },
  notSaved: {
    title: "Your last change isn’t saved yet",
    body: "It’s still here while the app is open. This device may be out of space.",
    button: "Try saving again",
    /** After another try, in place of `body`. */
    again:
      "It still didn’t save. Keep the app open and make some space on this device, then try again. You can also save a backup file, in Settings.",
  },
  notDurable: {
    title: "This browser won’t keep what you write",
    body: "It may be a private window. You can look around, and what you write is gone when you close the page.",
  },
  /** Some records couldn't be read when the app opened. */
  unreadable: {
    title: "Some of what you saved can’t be opened",
    body: "Nothing has been deleted. It’s still on this device, and everything else works as before.",
    /** On the first page of the welcome, which comes back when the first answers are what's lost. */
    welcome:
      "Nothing has been deleted. You may need to answer the first questions again. Everything the app can read will be there after that.",
    button: "See what you can do",
    hide: "Hide this note",
  },
  broken: {
    title: "Something went wrong on this screen",
    body: "What you saved is still on this device. Try again, and if it keeps happening, close the app and open it again.",
    button: "Try again",
  },
  notFound: {
    title: "That page isn’t here",
    body: "The link may be old. Nothing you saved is affected.",
    button: "Go to Today",
  },
  days: {
    earlier: "Earlier month",
    later: "Later month",
  },
};
