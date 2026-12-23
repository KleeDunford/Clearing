/** Words for Settings > Backup. Files first: they need no account and no connection. */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const backup = {
  title: "Backup",
  lede: "What you write lives on this device. A backup is a second copy, in case the device is lost or replaced.",
  save: {
    heading: "Save a backup file",
    body: "Everything you've written goes into one file, without your photos. Anyone who opens the file can read it, so keep it somewhere private.",
    button: "Save a backup file",
    /** Under the button. Safari clears a site's storage after seven days of use without a visit. */
    where: {
      phone: "You'll choose where it goes, such as your files or an email to yourself.",
      browser:
        "It goes to your downloads. Some browsers clear what a site keeps after a week or two without a visit, so a file is worth having.",
    },
    /** "Made", because no phone says whether the file was then kept. */
    last: (date: string) => `Last file made ${date}`,
    /** The same doubt: the share menu may have been closed without picking a place. */
    done: {
      phone:
        "If you picked a place for it, your backup file is there now. If you didn't, save it again.",
      browser: 'Look for it in your downloads. Its name starts with "clearing-backup".',
    },
    failed: "The file wasn't saved. Please try again.",
    /** Dull on purpose: it may sit in a shared folder. */
    fileName: (date: string) => `clearing-backup-${date}.json`,
  },
  /** Over the rest of the page while something saved can't be read. The title is `kitWords.unreadable`. */
  unreadable: {
    body: "It hasn't been deleted. It's still on this device, but the app can't read it.",
    /** Left out when there is nothing to save. */
    save: "Save a backup file now. It will hold everything the app can still read. Keep your older files too.",
    bring:
      "If you have an older backup file, bring it back. It fills in what's missing and keeps what's here.",
  },
  restore: {
    heading: "Bring back a backup",
    body: "Choose a file you saved before. You'll see what's in it before anything changes.",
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
        has.practice && count(has.practice, "Pause or sort", "Pauses and sorts"),
        has.rooms && count(has.rooms, "room", "rooms"),
        has.notes && count(has.notes, "notebook page", "notebook pages"),
        has.lessons && count(has.lessons, "lesson", "lessons"),
        has.glade && "The clearing, as it was",
      ].filter((line) => typeof line === "string"),
    /** Shown when this device has entries of its own. */
    joins:
      "It will be added to what's on this device. Where both have the same entry, the newer one stays.",
    confirmButton: "Bring it in",
    cancel: "Go back",
    /** A page of its own, so nobody has to wonder whether it worked. */
    doneTitle: "Your backup is in",
    done: "Everything from the file is here.",
    /** Some records in the file could not be read (`dropped` in core/backup). */
    donePartly: "Part of the file couldn't be read, so that part was left out. The rest is here.",
    /** In their place while saving fails. `kitWords.notSaved` has the button that tries again. */
    notSavedTitle: "Your backup isn't saved here yet",
    notSaved:
      "You can see what's in it, but this device hasn't kept it. Make some space, then try saving again. Hold on to the file until then.",
    /** On a device that had nothing before. */
    settings:
      "Text size, colors and reminders don't come with a backup. You can choose them again in Settings.",
    today: "Go to Today",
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
    body: "Clearing never sends your photos anywhere, and a backup file leaves them out. On a new device, the words you wrote about a photo come back and the picture doesn't.",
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
