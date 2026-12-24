/**
 * Words for Settings > Keep a copy. Files first: they need no account and no connection. Somebody of
 * 76 whose daughter-in-law put this on the phone has to be able to do it, or to ask her.
 */

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const backup = {
  title: "Keep a copy",
  /** What is true of the place where their words are now. */
  lede: {
    phone:
      "What you write is kept on this device. If it breaks or gets lost, a copy brings your words back.",
    /** The browser has said that it won't clear it by itself (`navigator.storage.persisted`). */
    kept: "What you write is kept on this device, in your web browser. The browser has agreed not to clear it by itself. If the device breaks or gets lost, a copy brings your words back.",
    /** It hasn't. Safari clears a site after seven days of use without a visit. */
    mayClear:
      "What you write is kept on this device, in your web browser. Some browsers clear it when you haven’t opened Clearing for a week or so. A copy brings your words back.",
  },
  save: {
    heading: "Save a copy",
    body: "Everything you’ve written goes into one file, also what you started and left halfway. Anyone who opens it can read it.",
    /** Added for whoever has some here. */
    photos: "Your photos aren’t in it. Keep the ones that matter in your phone’s photo album too.",
    button: "Save a copy",
    /** Under the button. */
    where: {
      phone: "You’ll choose where it goes, such as an email to yourself.",
      browser: "It goes to your downloads. From there you can send it to yourself in an email.",
    },
    /** "Made", because no phone says whether the file was then kept. */
    last: (date: string) => `Last copy made ${date}`,
    /** The same doubt: the share menu may have been closed without picking a place. */
    done: {
      phone: "If you picked a place for it, your copy is there now. If you didn’t, save it again.",
      browser: "Look for it in your downloads. Its name starts with “clearing-backup”.",
    },
    failed: "The file wasn’t saved. Please try again.",
    /** Dull on purpose: it may sit in a shared folder. */
    fileName: (date: string) => `clearing-backup-${date}.json`,
  },
  /** For somebody who would rather not do this alone. They read the message before it goes. */
  help: {
    title: "Ask someone to help with this",
    message:
      "Could you help me keep a copy of my notes? They’re in an app called Clearing. Open Settings, then “Keep a copy”, and press “Save a copy”. That makes a file. Please send it to me in an email, so it’s in a second place.",
    send: "Send this message",
    copy: "Copy this message",
    copied: "Copied. You can paste it into a message.",
    failed: "That didn’t work. You can show them this page.",
  },
  /** Over the rest of the page while something saved can't be read. The title is `kitWords.unreadable`. */
  unreadable: {
    body: "It hasn’t been deleted. It’s still on this device, but the app can’t read it.",
    /** Left out when there is nothing to save. */
    save: "Save a copy now. It will hold everything the app can still read. Keep your older files too.",
    bring:
      "If you have an older file, bring it back. It fills in what’s missing and keeps what’s here.",
  },
  restore: {
    /** The whole page, for somebody who starts with a file. */
    heading: "Bring back what you wrote",
    body: "Choose the file you saved before. You’ll see what’s in it before anything changes.",
    button: "Choose a file",
    confirmTitle: "Bring this back?",
    from: (date: string) => `This file was made on ${date}. In it:`,
    /**
     * What the file has, down to the last kind of thing, and nothing that isn't in it. Entries they
     * wrote, never a count of things.
     */
    holds: (has: {
      hope?: boolean;
      habits?: boolean;
      /** Their page in the helping part, and what they wrote after a visit or a week. */
      visitPage?: boolean;
      afterVisits?: boolean;
      townNumbers?: boolean;
      lookBacks?: number;
      tempted?: number;
      sorted?: number;
      maybeBoxes?: number;
      rooms?: number;
      safety?: boolean;
      letter?: boolean;
      checkIns?: number;
      notes?: number;
      lessons?: number;
      halfway?: boolean;
      glade?: boolean;
      settings?: boolean;
    }): string[] =>
      [
        has.hope && "What you’d like to do at home",
        has.habits && "Your five habits, in your order",
        has.visitPage && "Your page for a visit or a week",
        has.afterVisits && "What you wrote after a visit or a week",
        has.townNumbers && "The numbers you saved for their town",
        has.lookBacks && count(has.lookBacks, "evening look-back", "evening look-backs"),
        has.tempted && "What tempted you",
        has.sorted && "What you sorted",
        has.maybeBoxes && count(has.maybeBoxes, "Maybe box", "Maybe boxes"),
        has.rooms &&
          `${count(has.rooms, "room", "rooms")}, with the steps and what you said about ${has.rooms === 1 ? "it" : "them"}`,
        has.safety && "Your safety list",
        has.letter && "Letters about your home, with their days",
        has.checkIns && count(has.checkIns, "monthly check", "monthly checks"),
        has.notes && count(has.notes, "notebook page", "notebook pages"),
        has.lessons && count(has.lessons, "lesson", "lessons"),
        has.halfway && "What you started and left halfway",
        has.glade && "The woods, the way they were",
        has.settings && "Your text size, and how you like Clearing to look",
      ].filter((line) => typeof line === "string"),
    /** What it means for this device. Nothing is said when there is nothing here yet. */
    into: {
      /** Clearing was set up here a day or two ago, or a minute. */
      new: "What’s in the file comes back the way it was. What you’ve written here since stays too. If your answers differ, the ones in the file lead, and yours from here are kept in your notebook.",
      lived:
        "It will be added to what’s on this device. Where both have the same entry, the newer one stays. A room that is in both is there once.",
    },
    confirmButton: "Bring it back",
    cancel: "Go back",
    /** A page of its own, so nobody has to wonder whether it worked. */
    doneTitle: "Your notes are back",
    done: "Everything from the file is here.",
    /** Some records in the file could not be read (`dropped` in core/backup). */
    donePartly: "Part of the file couldn’t be read, so that part was left out. The rest is here.",
    /** In their place while saving fails. `kitWords.notSaved` has the button that tries again. */
    notSavedTitle: "Your notes aren’t saved here yet",
    notSaved:
      "You can see what’s in it, but this device hasn’t kept it. Make some space, then try saving again. Hold on to the file until then.",
    /** On a phone that was new or empty, for someone who can have them. */
    reminders: "Reminders don’t come with a copy. You can turn them on again in Settings.",
    today: "Go to Today",
    nothingNew: "Everything in that file was already here.",
    /** Named after core/backup's BackupProblem. */
    problems: {
      notClearing: "That file isn’t from Clearing. Nothing has changed.",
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
