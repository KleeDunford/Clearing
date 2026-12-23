/**
 * DRAFT for a lawyer to review before launch. Written to be true of the app as built, in plain
 * words. Still needed for a published policy: who runs Clearing, how to contact them, and how long
 * the database company's own backups keep a deleted copy.
 *
 * `covers` ties each line of "What Clearing keeps" to the stored records it describes. A test
 * fails when something new is stored and this page doesn't say so.
 */
import type { CollectionName } from "@clearing/core";

export interface PrivacySection {
  heading: string;
  body?: string[];
  items?: string[];
  after?: string[];
}

export const KEPT: { text: string; covers: CollectionName[] }[] = [
  {
    text: "What you said when you started, and your answers in the lessons",
    covers: ["profile", "course"],
  },
  {
    text: "Your evening look-backs: what came in, what went out, and how the day felt",
    covers: ["reflections"],
  },
  { text: "Your pauses, sort sessions and Maybe boxes", covers: ["pauses", "sorts", "maybeBoxes"] },
  { text: "Your rooms and how well you can use them", covers: ["rooms", "roomRatings"] },
  { text: "Your safety list and monthly check-ins", covers: ["safety", "checkIns"] },
  {
    text: "Your notebook: memories, your own words, and thank-you notes",
    covers: ["memories", "ownWords", "thankYous"],
  },
  { text: "Photos you add", covers: [] },
  { text: "The glade, its seeds and its visitors", covers: ["glade", "ledger", "visits"] },
  { text: "Your settings", covers: ["settings"] },
];

export const privacy: {
  title: string;
  lede: string;
  sections: PrivacySection[];
  updated: string;
} = {
  title: "Privacy",
  lede: "What you write stays on this device unless you choose to copy it or share it. There are no ads and no tracking.",
  sections: [
    { heading: "What Clearing keeps", items: KEPT.map((k) => k.text) },
    {
      heading: "Where it is kept",
      body: [
        "On this device, in Clearing's own storage. In a browser, it's in that browser, and clearing the browser's data erases it.",
        "Clearing has no lock of its own. Anyone who can unlock this device and open the app can read what's in it.",
      ],
    },
    {
      heading: "What leaves this device",
      body: ["Nothing, until you do one of these:"],
      items: [
        "You share a message. The words in the box go to the person you pick, and nothing else does.",
        "You save a backup file. It goes where you put it.",
        "You sign in to an account and turn on the online copy. Your entries are then copied to it.",
      ],
      after: [
        "Clearing never sends your photos anywhere. They aren't in shared messages, backup files or the online copy.",
        "Reminders are set on the phone itself. Nothing is sent to make them appear.",
      ],
    },
    {
      heading: "Your phone's own backups",
      body: [
        "Some phones back up their apps, for example to iCloud or Google. That can include what's in Clearing. You can change it in your phone's settings.",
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
        "Your copy is protected on its way there and while it's stored, and other people who use Clearing can't open it. It isn't locked in a way that makes it impossible for us to open. We don't read it, sell it or share it.",
      ],
    },
    {
      heading: "How to delete everything",
      items: [
        "On this device: go to Settings and choose Erase everything. Deleting the app from a phone does it too.",
        "Online: go to Settings, then Account. You can delete the online copy, or the whole account with your email address.",
        "Backup files and messages you sent are wherever you put them. Clearing can't reach those.",
      ],
    },
  ],
  updated: "Last changed December 23, 2026",
};
