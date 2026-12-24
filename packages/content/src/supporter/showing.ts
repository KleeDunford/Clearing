/** Whether to show Clearing to the other person, and how (B21). */

export const showingWords = {
  title: "Showing them Clearing",
  when: {
    title: "Is it a good moment?",
    body: [
      "It’s a good moment when they’ve said, even once, that they’d like things to be different.",
      "After a fight it can sound like a complaint. Wait for a calm day.",
    ],
  },
  say: {
    title: "What to say",
    instead: "You need this.",
    say: "I found an app for people who find it hard to let things go. You do all the deciding. Want the name?",
  },
  /** TO REPLACE with the address, here and in the message, on the day there is one. */
  find: "They can’t get Clearing for themselves yet. This page will say where to find it once they can.",
  /** The message, and the button that opens it in the message box. It names the app: they need it. */
  message:
    "I came across an app called Clearing. It’s for anyone who finds it hard to let things go. You decide everything, and nobody else can see what you write, me included. No need to answer. I wanted you to have the name.",
  send: "Send it as a message",
  phone: {
    title: "On their phone, not yours",
    body: [
      "Your own notes are in here, so keep this phone in your pocket. They can open Clearing on theirs and choose “For me”.",
      "Clearing doesn’t connect you. Neither of you can see the other’s app.",
    ],
  },
  no: {
    title: "If they say no",
    body: "That’s their answer, so leave it there. What you’re learning helps either way.",
  },
};
