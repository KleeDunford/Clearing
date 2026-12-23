/** Words for Settings > Backup. Files first: they need no account and no connection. */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const backup = {
  title: "Backup",
  lede: "What you write lives on this device. A backup is a second copy, in case the device is lost or replaced.",
  save: {
    heading: "Save a backup file",
    body: "Everything you've written goes into one file, without your photos. You choose where to keep it, such as your files or an email to yourself.",
    /** Shown in a browser: Safari clears a site's storage after seven days of use without a visit. */
    browser:
      "You're using Clearing in a browser. Some browsers erase what a site keeps when you haven't opened it for a week or so, so a file is worth having.",
    careful: "Anyone who opens the file can read it, so keep it somewhere private.",
    button: "Save a backup file",
    /** "Made", because no phone says whether the file was then kept. */
    last: (date: string) => `Last file made ${date}`,
    done: "Your backup file is ready.",
    failed: "The file wasn't saved. Please try again.",
    /** Dull on purpose: it may sit in a shared folder. */
    fileName: (date: string) => `clearing-backup-${date}.json`,
  },
  restore: {
    heading: "Bring back a backup",
    body: "Choose a file you saved before. You'll see what it is before anything changes.",
    button: "Choose a file",
    confirmTitle: "Bring this backup in?",
    from: (date: string) => `This file was made on ${date}. In it:`,
    /** What the file has. Entries they wrote, never a count of things. */
    holds: (has: {
      lookBacks?: number;
      practice?: number;
      rooms?: number;
      notes?: number;
      lessons?: number;
      glade?: boolean;
    }): string[] =>
      [
        has.lookBacks && count(has.lookBacks, "evening look-back", "evening look-backs"),
        has.practice && count(has.practice, "Pause or Sort session", "Pauses and Sort sessions"),
        has.rooms && count(has.rooms, "room", "rooms"),
        has.notes && count(has.notes, "notebook page", "notebook pages"),
        has.lessons && count(has.lessons, "lesson", "lessons"),
        has.glade && "Your glade, as it was",
      ].filter((line) => typeof line === "string"),
    /** Shown when this device has entries of its own. */
    joins:
      "It will be added to what's on this device. Where both have the same entry, the newer one stays.",
    confirmButton: "Bring it in",
    cancel: "Go back",
    done: "Your backup is in. Everything from the file is here.",
    /** Some records in the file could not be read (`dropped` in core/backup). */
    donePartly: "Your backup is in. Part of the file couldn't be read, so that part was left out.",
    nothingNew: "Everything in that file was already here.",
    /** Named after core/backup's BackupProblem. */
    problems: {
      notClearing: "That isn't a Clearing backup file. Nothing has changed.",
      newerVersion:
        "That file comes from a newer version of Clearing. Update the app, then try again. Nothing has changed.",
      damaged: "That file is damaged and can't be read. Nothing has changed.",
      /** The phone or browser couldn't open it at all. */
      cantOpen: "That file couldn't be opened. Nothing has changed.",
    },
  },
  photos: {
    heading: "What happens to photos",
    body: "Photos stay on this device and are never part of a backup. On a new device, the words you wrote about a photo come back and the picture doesn't.",
    tip: "If a picture matters to you, keep one in your phone's own photo album too.",
  },
  online: {
    heading: "Keep a copy online",
    body: "This is optional and needs an email address. It keeps two devices the same, and a copy safe if you lose one.",
    button: "Set up an account",
    on: "Your online copy is on.",
    manage: "Open Account",
  },
};
