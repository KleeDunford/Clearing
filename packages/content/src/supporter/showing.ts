/** Something to show the other person (B21): one page for their eyes, and one day the app itself. */

/**
 * Where somebody can get Clearing. It is empty while nobody can, and then no supporter is given a
 * message that names it (G8): the other person would look for it and not find it. Fill it in on that
 * day, and the page about showing it, its row on Learn and the message are there.
 */
export const CLEARING_ADDRESS: string = "";

const moment = {
  title: "Is it a good moment?",
  body: [
    "It’s a good moment when they’ve said, even once, that they’d like things to be different.",
    "After a fight it can sound like a complaint. Wait for a calm day.",
  ],
};
const no = {
  title: "If they say no",
  body: "That’s their answer, so leave it there. What you’re learning helps either way.",
};

export const showingWords = {
  /** While there is no address: one short page, on this phone. */
  title: "Something to show them",
  row: "One short page, for their eyes",
  lede: "Nobody else can get Clearing yet. What you can show them is one short page about why letting go can be hard. Nothing you wrote is on it.",
  when: moment,
  say: {
    title: "What to say",
    instead: "You need this.",
    say: "I found one page about why letting go can be hard. Want to read it?",
  },
  open: "Open the page for them",
  phone: {
    title: "On this phone",
    body: [
      "Your own notes are in here. Stay beside them while they read, and close the page yourself.",
    ],
  },
  no,

  /**
   * The page itself. The other person reads it, so it stands on its own: no name, no note, no way to
   * anything else, and nothing about them that nobody has said.
   */
  page: {
    title: "Why letting go can be hard",
    body: [
      "Some people decide about an old magazine in a second. For others each one is a hard decision, and letting go of it hurts.",
      "The reasons to keep things are good ones. A thing can hold a memory. Somebody could still use it. Or it’s part of who you are.",
      "Deciding is tiring, too. A person can be worn out by it and still care very much.",
    ],
    key: "Your things are yours. You’re the one who decides what stays and what goes.",
    end: "Nothing has to be decided today, and you don’t have to talk about it.",
  },

  /** From the day there is an address. */
  app: {
    title: "Showing them Clearing",
    row: "Whether to, and how",
    when: moment,
    say: {
      title: "What to say",
      instead: "You need this.",
      say: "I found an app for people who find it hard to let things go. You do all the deciding. Want the name?",
    },
    find: (address: string) => `They can get Clearing at ${address}.`,
    /** The message, and the button that opens it in the message box. It names the app: they need it. */
    message: (address: string) =>
      `I came across an app called Clearing. It’s for anyone who finds it hard to let things go. You decide everything, and nobody else can see what you write, me included. No need to answer. I wanted you to have the name: ${address}`,
    send: "Send it as a message",
    phone: {
      title: "On their phone, not yours",
      body: [
        "Your own notes are in here, so keep this phone in your pocket. On theirs, they choose “For me” at the start.",
        "Clearing doesn’t connect you. Neither of you can see the other’s app.",
      ],
    },
    no,
  },
};
