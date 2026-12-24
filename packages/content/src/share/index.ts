/**
 * Words for sharing an update with someone they trust, through the phone's own share sheet (B13).
 *
 * The message box is the whole of what is sent: no link, no picture, no item names, no amounts.
 * The day is the one thing the app fills in (core/share says which). Nothing is saved.
 * The messages are read by someone who may never have seen Clearing, so they use no app words.
 */
import type { DayPart } from "@clearing/core";
import type { ShareDay, ShareId } from "@clearing/core/share";

export const share = {
  title: "Share an update",
  lede: "Tell someone you trust how it’s going, or ask for what you need.",
  pick: {
    label: "What would you like to say?",
    /** Small tag on updates Clearing knows are true. */
    happened: (day: ShareDay) => (day === "today" ? "From today" : "From yesterday"),
    own: { title: "Something else", detail: "Start with an empty page." },
  },
  /** The message box. Also used by the supporter's messages. */
  edit: {
    title: "Write it your way",
    field: "Your message",
    help: "What you see here is all that gets sent.",
    send: "Choose who gets it",
    copy: "Copy the message",
    copied: "Copied. You can paste it into any message.",
    empty: "Write a few words first.",
    /** Under the box, once. True because the words are let go as soon as they are sent or copied. */
    notKept: "You send it yourself. Clearing doesn’t keep a copy.",
    failed: "The share menu didn’t open. You can copy the message instead.",
    copyFailed: "That didn’t copy. Press and hold the message to select it.",
  },
  /** After the share menu closes. Phones don't always say whether it was sent, so neither do we. */
  after: {
    title: "If you sent it, it’s with them now.",
    body: "If you changed your mind, that’s fine.",
    done: "Done",
  },
};

export interface ShareTemplate {
  title: string;
  /** `day` is the one it talks about, `now` the time of day at which it is sent. */
  message: (day: ShareDay, now?: DayPart) => string;
}

const callToday = "I’m having a hard time. Could you call me today?";
/** Whoever reads it knows when to call, also when they read it in the morning. */
const callMe: Record<DayPart, string> = {
  morning: callToday,
  midday: callToday,
  afternoon: callToday,
  evening: "Rough evening. Could you call me tonight?",
  night: "Rough night. Could you call me in the morning?",
};

export const SHARE_TEMPLATES: Record<ShareId, ShareTemplate> = {
  /** Also in Help, first thing under "I need someone to talk to". */
  badNight: {
    title: "Could you call me?",
    message: (_, now = "night") => callMe[now],
  },
  lookBack: {
    title: "I did my look-back",
    message: (day) =>
      `I took a few minutes ${day} to look back on my day. You don’t need to do anything. I wanted someone to know.`,
  },
  sorted: {
    title: "I sorted a small area",
    message: (day) =>
      `I spent some time sorting ${day}. That isn’t easy for me, and I did it. Ask me how it felt, if you like. Please don’t ask how much went.`,
  },
  leftBehind: {
    title: "I left something behind",
    message: (day) =>
      `There was something I really wanted, and ${day} I decided to leave it. I’m telling you because it wasn’t easy.`,
  },
  cameIn: {
    title: "Something came in",
    message: (day) =>
      `Something new came into my home ${day}, and I wanted to tell you. I don’t need advice. It helps to say it out loud.`,
  },
  company: {
    title: "I’d like company while I sort",
    message: () =>
      "I’m going to sort one small area this week, and I’d like some company. I’ll do all the deciding. You’d be there to talk to and have coffee with. Do you have an hour?",
  },
  notNow: {
    title: "I’d rather not talk about it now",
    message: () =>
      "I’d rather not talk about the house right now. I’ll bring it up when I’m ready, and I’d still love to see you.",
  },
  handsOff: {
    title: "Please don’t touch my things",
    message: () =>
      "Please don’t move or throw out any of my things, even to help. When that happens I stop feeling safe, and letting go gets harder. Here is what does help: ask me before you touch anything, keep me company while I sort, and help me carry out what I’ve chosen to let go.",
  },
};

/**
 * For someone whose home was cleared without them. They are on that page of Help, and not in the
 * list. Neither says it's all right, or asks for an answer.
 */
export const CLEARED_MESSAGES = {
  cleared:
    "My things were cleared out without me, and it hurts. Please don’t touch anything else. If any of it is still around, keep it for me and tell me where it is. I’ll talk about the rest when I’m ready.",
  clearedFriend:
    "Someone cleared out my home without asking me, and I’m having a hard time with it. Could you call me, or come by? You don’t have to fix anything.",
};
