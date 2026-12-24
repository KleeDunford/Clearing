/**
 * DRAFT for a lawyer to review before launch. Written to be true of the app as built, in plain
 * words. Still needed for a published policy: who runs Clearing, how to contact them, the age it is
 * for, and how long the database company's own backups keep a deleted copy.
 *
 * A test fails when something new is stored and "What Clearing keeps" doesn't say so.
 */
export interface PrivacySection {
  heading: string;
  /** Shown in the order body, items, after. */
  body?: string[];
  items?: string[];
  after?: string[];
  /** In place of the same parts, for someone who is here to help another person. */
  supporter?: Pick<PrivacySection, "body" | "items" | "after">;
  /** About accounts: left out of a version that has none. */
  account?: true;
  /** One more item, for a version that has accounts. */
  accountItem?: string;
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
        "Your look-backs: what came in, what you had ordered that came, what went out, how the day was, how you were, and what you wrote",
        "What tempted you and what you chose, your sorting and your Maybe boxes",
        "Your rooms, the steps you chose for them, and how well you can use them",
        "Your safety list and your monthly checks",
        "A letter about your home: who it’s from, its day, what it names, and what you did about it",
        "Your notebook: memories, your own words, your rules, and thank you notes",
        "The thoughts you said help you",
        "Photos you add",
        "The woods: who came by, what grew there, and what you have to give",
        "Anything you started and left halfway, until you finish it",
        "What Clearing has shown or asked you already, so it doesn’t do it again",
        "Your settings",
      ],
      supporter: {
        items: [
          "Your place in the lessons, your answers, and whether you live together",
          "“Your next visit” or “This week”: when you’re going, what you’ll offer, what you can’t do, what you agreed, something for you, and what you wrote afterwards",
          "The police and fire numbers you saved for their town",
          "The day you last opened that page, or “If it turned into a fight”",
          "Your look-backs: how the day was, how you were, and a moment to keep",
          "Anything you started and left halfway, until you finish it",
          "What Clearing has shown or asked you already, so it doesn’t do it again",
          "Your settings",
          "What you wrote for yourself, if you ever used Clearing that way on this device",
        ],
      },
    },
    {
      heading: "Where it is kept",
      body: [
        "On this device, in Clearing’s own storage. In a browser, it’s in that browser. It goes if you delete the browser’s data. Some browsers do that themselves when you haven’t opened a site for a week or so.",
        "Clearing asks your browser not to. In Settings, “Keep a copy” says whether it agreed.",
        "Clearing has no lock of its own. Anyone who can unlock this device and open the app can read what’s in it. The page you had open last can also show in a phone’s list of open apps.",
      ],
    },
    {
      heading: "What leaves this device",
      body: ["Clearing sends nothing, until you do one of these:"],
      items: [
        "You share a message. The words in the box go to the person you pick, and nothing else does.",
        "You save a copy of your notes. The file goes where you put it.",
        "You call, text or open a website from Help. That can show in your phone’s own history.",
      ],
      accountItem: "You sign in to an account. Your entries are then copied online.",
      after: [
        "Your photos are never part of any of these.",
        "Reminders are set on the phone itself. Nothing is sent to make them appear.",
        "If someone you know uses Clearing too, your app and theirs aren’t connected. Nobody can look in.",
      ],
      supporter: {
        after: [
          "If they use Clearing too, your app and theirs aren’t connected. Neither of you can look in.",
        ],
      },
    },
    {
      heading: "Your phone’s own backups",
      body: [
        "What you write is left out of the backups your phone makes by itself, so a new phone starts empty. A copy you saved brings your words over.",
      ],
      after: [
        "On an iPhone, photos you add here can be in its iCloud backup. You can turn that off in the phone’s settings.",
      ],
      supporter: { after: [] },
    },
    {
      heading: "If you use a browser",
      body: [
        "As with any website, the company that hosts the page can see that a device opened it. It can’t see what you write.",
      ],
    },
    {
      heading: "If you make an account",
      account: true,
      body: [
        "We keep your email address, to send you the codes you sign in with, and a copy of your entries. They are stored by Supabase, the company that runs our database.",
        "Your copy is protected on its way there and while it’s stored, and other people who use Clearing can’t open it. It isn’t locked with a key of your own, so the people who run Clearing could open it. We don’t read it, sell it or share it.",
      ],
    },
    {
      heading: "How to delete everything",
      items: [
        "On this device: go to Settings and choose Erase everything. Deleting the app from a phone does it too.",
        "Copies you saved, messages you sent, and any backup your phone made are out of Clearing’s reach. You’d need to delete those yourself.",
      ],
      accountItem:
        "Online: go to Settings, then Account. You can delete the online copy, or the whole account with your email address.",
    },
  ],
  updated: "Last changed December 24, 2026",
};
