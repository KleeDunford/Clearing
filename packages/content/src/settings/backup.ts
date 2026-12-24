/** Words for Settings > Backup. Files first: they need no account and no connection. */

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const backup = {
  title: "Backup",
  lede: {
    phone:
      "What you write lives on this device. A backup is a second copy, in case the device is lost or replaced.",
    browser:
      "What you write lives in this browser, and some browsers clear it after a week or so without a visit. A backup is a second copy.",
  },
  /**
   * For someone in a browser who has never made a file (`needsCopy`), wherever it is said: on Today
   * and in Settings. Safari clears a site's storage after seven days of use without a visit.
   */
  browser: {
    title: "Keep a copy of your words",
    detail: "Some browsers clear what you wrote after a week or so without a visit.",
  },
  save: {
    heading: "Save a backup file",
    body: "Everything you’ve written goes into one file. Anyone who opens it can read it, so keep it somewhere private.",
    /** Added for whoever can have some here. */
    photos: "Photos aren’t in it, so keep the ones that matter in your phone’s photo album too.",
    button: "Save a backup file",
    /** Under the button. */
    where: {
      phone: "You’ll choose where it goes, such as your files or an email to yourself.",
      browser: "It goes to your downloads.",
    },
    /** "Made", because no phone says whether the file was then kept. */
    last: (date: string) => `Last file made ${date}`,
    /** The same doubt: the share menu may have been closed without picking a place. */
    done: {
      phone:
        "If you picked a place for it, your backup file is there now. If you didn’t, save it again.",
      browser: "Look for it in your downloads. Its name starts with “clearing-backup”.",
    },
    failed: "The file wasn’t saved. Please try again.",
    /** Dull on purpose: it may sit in a shared folder. */
    fileName: (date: string) => `clearing-backup-${date}.json`,
  },
  /** Over the rest of the page while something saved can't be read. The title is `kitWords.unreadable`. */
  unreadable: {
    body: "It hasn’t been deleted. It’s still on this device, but the app can’t read it.",
    /** Left out when there is nothing to save. */
    save: "Save a backup file now. It will hold everything the app can still read. Keep your older files too.",
    bring:
      "If you have an older backup file, bring it back. It fills in what’s missing and keeps what’s here.",
  },
  restore: {
    heading: "Bring back a backup",
    body: "Choose a file you saved before. You’ll see what’s in it before anything changes.",
    button: "Choose a file",
    confirmTitle: "Bring this backup in?",
    from: (date: string) => `This file was made on ${date}. In it:`,
    /** What the file has, down to the last kind of thing. Entries they wrote, never a count of things. */
    holds: (has: {
      hopes?: boolean;
      /** Their page in the helping part, and what they wrote after a visit or a week. */
      visitPage?: boolean;
      townNumbers?: boolean;
      lookBacks?: number;
      practice?: number;
      maybeBoxes?: number;
      rooms?: number;
      safety?: boolean;
      letter?: boolean;
      checkIns?: number;
      notes?: number;
      lessons?: number;
      glade?: boolean;
      settings?: boolean;
    }): string[] =>
      [
        has.hopes && "Your hopes, and your habits in the order you gave them",
        has.visitPage && "Your page for a visit or a week, and what you wrote afterwards",
        has.townNumbers && "The numbers you saved for their town",
        has.lookBacks && count(has.lookBacks, "evening look-back", "evening look-backs"),
        has.practice && "What tempted you, and what you sorted",
        has.maybeBoxes && count(has.maybeBoxes, "Maybe box", "Maybe boxes"),
        has.rooms &&
          `${count(has.rooms, "room", "rooms")}, with the steps and what you said about ${has.rooms === 1 ? "it" : "them"}`,
        has.safety && "Your safety list",
        has.letter && "Letters about your home, with their days",
        has.checkIns && count(has.checkIns, "monthly check", "monthly checks"),
        has.notes && count(has.notes, "notebook page", "notebook pages"),
        has.lessons && count(has.lessons, "lesson", "lessons"),
        has.glade && "The clearing, as it was",
        has.settings && "Your text size, and how you like Clearing to look",
      ].filter((line) => typeof line === "string"),
    /** What it means for this device. Nothing is said when there is nothing here yet. */
    into: {
      /** Clearing was set up here a day or two ago, or a minute. */
      new: "What’s in the file comes back the way it was. What you’ve written here since stays too. If your answers differ, the ones in the file lead, and yours from here are kept in your notebook.",
      lived:
        "It will be added to what’s on this device. Where both have the same entry, the newer one stays. A room that is in both is there once.",
    },
    confirmButton: "Bring it in",
    cancel: "Go back",
    /** A page of its own, so nobody has to wonder whether it worked. */
    doneTitle: "Your backup is in",
    done: "Everything from the file is here.",
    /** Some records in the file could not be read (`dropped` in core/backup). */
    donePartly: "Part of the file couldn’t be read, so that part was left out. The rest is here.",
    /** In their place while saving fails. `kitWords.notSaved` has the button that tries again. */
    notSavedTitle: "Your backup isn’t saved here yet",
    notSaved:
      "You can see what’s in it, but this device hasn’t kept it. Make some space, then try saving again. Hold on to the file until then.",
    /** On a phone that was new or empty, for someone who can have them. */
    reminders: "Reminders don’t come with a backup. You can turn them on again in Settings.",
    today: "Go to Today",
    nothingNew: "Everything in that file was already here.",
    /** Named after core/backup's BackupProblem. */
    problems: {
      notClearing: "That isn’t a Clearing backup file. Nothing has changed.",
      newerVersion:
        "That file comes from a newer version of Clearing. Update the app, then try again. Nothing has changed.",
      damaged: "That file is damaged and can’t be read. Nothing has changed.",
      /** The phone or browser couldn't open it at all. */
      cantOpen: "That file couldn’t be opened. Nothing has changed.",
    },
  },
  online: {
    heading: "Keep a copy online",
    body: "This is optional and needs an email address. It keeps two devices the same, and a copy safe if you lose one.",
    button: "Set up an account",
    on: "Your online copy is on.",
    manage: "Open Account",
  },
};
