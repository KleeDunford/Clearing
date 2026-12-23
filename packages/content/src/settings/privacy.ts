/**
 * DRAFT for a lawyer to review before launch. Written to be true of the app as built, in plain
 * words. Still needed for a published policy: who runs Clearing, how to contact them, the age it is
 * for, and how long the database company's own backups keep a deleted copy.
 *
 * A test fails when something new is stored and "What Clearing keeps" doesn't say so.
 */
export interface PrivacySection {
  heading: string;
  body?: string[];
  items?: string[];
  after?: string[];
}

export const privacy: {
  title: string;
  lede: string;
  sections: PrivacySection[];
  updated: string;
} = {
  title: "Privacy",
  lede: "What you write stays on this device unless you choose to copy it or share it. There are no ads and no tracking.",
  sections: [
    {
      heading: "What Clearing keeps",
      items: [
        "What you said when you started, and your answers in the lessons",
        "Your evening look-backs: what came in, what went out, and how the day felt",
        "Your pauses, sort sessions and Maybe boxes",
        "Your rooms and how well you can use them",
        "Your safety list and monthly check-ins",
        "Your notebook: memories, your own words, and thank-you notes",
        "Photos you add",
        "The glade, its seeds and its visitors",
        "Anything you started and left half-way, until you finish it",
        "Your settings",
      ],
    },
    {
      heading: "Where it is kept",
      body: [
        "On this device, in Clearing's own storage. In a browser, it's in that browser. Clearing the browser's data erases it, and some browsers do that themselves when you haven't opened a site for a week or so.",
        "Clearing has no lock of its own. Anyone who can unlock this device and open the app can read what's in it.",
      ],
    },
    {
      heading: "What leaves this device",
      body: ["Clearing sends nothing, until you do one of these:"],
      items: [
        "You share a message. The words in the box go to the person you pick, and nothing else does.",
        "You save a backup file. It goes where you put it.",
        "You sign in to an account and turn on the online copy. Your entries are then copied to it.",
      ],
      after: [
        "Clearing never sends your photos anywhere. They aren't in shared messages, backup files or the online copy.",
        "Reminders are set on the phone itself. Nothing is sent to make them appear.",
        "If someone you know uses Clearing too, your app and theirs aren't connected. Nobody can look in.",
      ],
    },
    {
      heading: "Your phone's own backups",
      body: [
        "Many phones make their own backups of the apps on them. Depending on your phone, that can include what's in Clearing, photos too. You can change it in your phone's settings.",
      ],
    },
    {
      heading: "If you use a browser",
      body: [
        "As with any website, the company that hosts the page can see that a device opened it. It can't see what you write.",
      ],
    },
    {
      heading: "If you make an account",
      body: [
        "We keep your email address, to send you sign-in codes, and a copy of your entries. They are stored by Supabase, the company that runs our database.",
        "Your copy is protected on its way there and while it's stored, and other people who use Clearing can't open it. It isn't locked with a key of your own, so the people who run Clearing could open it. We don't read it, sell it or share it.",
      ],
    },
    {
      heading: "How to delete everything",
      items: [
        "On this device: go to Settings and choose Erase everything. Deleting the app from a phone does it too.",
        "Online: go to Settings, then Account. You can delete the online copy, or the whole account with your email address.",
        "Backup files, messages you sent, and any backup your phone made are out of Clearing's reach. You'd need to delete those yourself.",
      ],
    },
  ],
  updated: "Last changed December 23, 2026",
};
