/**
 * Words for someone who cares about a person who finds it hard to let go (S12, B2, B13).
 * Their lessons are in course/supporter.ts. Nothing here links two people's phones: messages
 * leave through the phone's own share sheet, after the sender has read them.
 */
import { fightWords } from "./fight";
import { homeWords } from "./home";
import { showingWords } from "./showing";
import { visitWords } from "./visit";

export * from "./fight";
export * from "./home";
export * from "./showing";
export * from "./visit";

/** The supporter's whole Today screen: a lesson or their next visit, and the pages behind it. */
export const supporterToday = {
  title: "Today",
  lede: "A few minutes for you, and for someone you care about.",
  lesson: {
    heading: "Today’s lesson",
    start: "Start",
    resume: "Keep going",
    minutes: (n: number) => `About ${n} minutes`,
    /** After today's lesson, over the page for the next visit, which then leads. */
    tomorrow: (next: string) =>
      `That’s today’s lesson done. Next is “${next}”, tomorrow or whenever you like.`,
  },
  /** The page for the next visit, when it leads. */
  visit: {
    /** With something on it already, and with nothing. */
    detail: "What you’ve written down, and a line or two to say.",
    empty: "Think of one thing to do together, and one small offer.",
    open: "Open my page",
    start: "Make my page",
  },
  /** The rows. Each has the name of the page it opens. */
  fight: { title: fightWords.title, detail: "For you tonight, and a few words to send" },
  before: { title: visitWords.title, detail: "Your own page to read in the car" },
  say: { title: "What can I say?", detail: "Words for the hard moments" },
  home: { title: homeWords.title, detail: "What to look at, and what you can do" },
  showing: { title: showingWords.title, detail: "Whether to, and how" },
};

/* ------------------------------------------------------------- what can I say */

export const supporterSay = {
  title: "What can I say?",
  lede: "Make the words sound like you.",
  /** Two parts of the same screen. */
  tabs: { phrases: "In the moment", messages: "Send a message" },
  instead: "Instead of",
  say: "You could say",
  /** At the end of a moment, before the title of the next one. */
  next: "Next",
  /** Over the pages of Help that go with the safety steps. */
  calls: "Who to call",
  messagesLede: "Pick one, change it if you like, then send it.",
  /** In a browser that can't send. */
  messagesCopy: "Pick one, change it if you like, then copy it.",
  /** Opens the same message box as sharing an update; its words are in content/share. */
  use: "Use this message",
};

export interface PhrasePair {
  instead: string;
  say: string;
}
export type MomentId = "seeing" | "safety" | "danger" | "no" | "sorting" | "newThing" | "badDay";
export interface Moment {
  id: MomentId;
  title: string;
  /** One line on why these words work. */
  tip: string;
  pairs: PhrasePair[];
}

export const PHRASEBOOK: Moment[] = [
  {
    id: "seeing",
    title: "When you walk in",
    tip: "Say hello to the person before you look at the room.",
    pairs: [
      {
        instead: "How can you live like this?",
        say: "Hi, Mom. It’s good to see you. How’s your week been?",
      },
      {
        instead: "It’s even worse than last time.",
        say: "I brought coffee. Want to sit outside for a bit?",
      },
      {
        instead: "What happened in here?",
        say: "I’ve been thinking about you. How are you doing?",
      },
      {
        instead: "I can’t bring the kids here.",
        say: "The kids are asking about you. Could you come to us on Sunday?",
      },
    ],
  },
  {
    id: "safety",
    title: "When it isn’t safe",
    tip: "Name one danger, and ask to move things, not to lose them.",
    pairs: [
      {
        instead: "This place is a death trap.",
        say: "I’d sleep better if you could get to the door in the dark. Can we clear that part of the hall together?",
      },
      {
        instead: "You’re going to burn the house down.",
        say: "Can we move the papers off the stove? You tell me where they go.",
      },
      {
        instead: "You’ll break your neck on those stairs.",
        say: "I worry about you on the stairs. Where would you like these to live?",
      },
      {
        instead: "They’re going to throw you out, you know.",
        say: "That letter looks scary. Want to open it together and see what they need first?",
      },
    ],
  },
  {
    id: "danger",
    title: "When they say no to something dangerous",
    tip: "You can leave a lamp alone. Fire, a blocked door or full stairs are different. Stay kind, and ask again.",
    pairs: [
      {
        instead: "Fine. Don’t say I didn’t warn you.",
        say: "It’s yours, and it stays yours. It can’t stay next to the heater. Where can it go for tonight?",
      },
      {
        instead: "I’m moving it, whether you like it or not.",
        say: "I’ll leave everything else where it is. Can we clear this door, so you can get out in a fire?",
      },
      {
        instead: "When you fall down those stairs, don’t call me.",
        say: "Can I carry these up for you? I’ll put them where you say.",
      },
      {
        instead: "I give up.",
        say: "I’m worried about the stove, so I’m going to ask for advice. I wanted you to hear it from me.",
      },
    ],
  },
  {
    id: "no",
    title: "When they say no",
    tip: "A no today isn’t a no forever. Taking it well keeps the door open.",
    pairs: [
      {
        instead: "Fine. I won’t ask again.",
        say: "OK. The offer’s still there if you ever want it.",
      },
      {
        instead: "But I drove all this way.",
        say: "No problem. Let’s go get some lunch.",
      },
      {
        instead: "I’m trying to help you here.",
        say: "Got it, I’ll leave it alone. Is there something that would help?",
      },
      {
        instead: "You obviously don’t want to change.",
        say: "It’s your call. I’m on your side either way.",
      },
    ],
  },
  {
    id: "sorting",
    title: "While they’re sorting",
    tip: "One thing at a time, and leave long gaps. The quiet is where the deciding happens.",
    pairs: [
      {
        instead: "You don’t need that.",
        say: "Keep, let go, or not sure yet?",
      },
      {
        instead: "You’ve already got six of these.",
        say: "Would it help to see them all side by side?",
      },
      {
        instead: "Come on, it’s a pen.",
        say: "Take your time. I’m not in a rush.",
      },
      {
        instead: "You do that pile and I’ll do this one.",
        say: "You choose, I’ll carry.",
      },
      {
        instead: "Don’t stop now, we’re finally getting somewhere.",
        say: "OK, let’s stop there. Thanks for letting me help. Want some tea?",
      },
    ],
  },
  {
    id: "newThing",
    title: "When something new comes in",
    tip: "It’s already here, so there’s nothing to win. Be curious instead.",
    pairs: [
      {
        instead: "What did you buy now?",
        say: "Oh, where did you find that?",
      },
      {
        instead: "And where is that going to go?",
        say: "Do you have a spot in mind for it?",
      },
      {
        instead: "You promised you’d stop.",
        say: "Rough day? Come and sit down. Tell me about it.",
      },
      {
        instead: "I saw this and got it for you.",
        say: "Can I take you out for your birthday instead of wrapping something?",
      },
    ],
  },
  {
    id: "badDay",
    title: "When they’ve had a bad day",
    tip: "Nothing needs solving tonight.",
    pairs: [
      {
        instead: "And you were doing so well.",
        say: "One rough day doesn’t undo anything. Want some company?",
      },
      {
        instead: "See, this is why we need to clear this place.",
        say: "Let’s leave the house alone tonight. What do you want to watch?",
      },
      {
        instead: "Well, whose fault is that?",
        say: "That sounds hard. I’m glad you told me.",
      },
    ],
  },
];

/**
 * Messages to send. They thank the person for trying or telling, never for how much went, and
 * the ones for a slip are as warm as the ones for a win (P12).
 */
export interface MessageGroup {
  id: string;
  title: string;
  messages: string[];
}
export const ENCOURAGEMENT: MessageGroup[] = [
  {
    /** Also on the page for the evening after a fight. */
    id: "fight",
    title: "After a fight",
    messages: [
      "I’m sorry about today. I love you.",
      "I’m sorry I raised my voice. You didn’t deserve that.",
      "I’m sorry I kept on about the house. Next time I’d like to come and see you, and leave it alone.",
      "Today was hard on both of us. Can we try again soon?",
    ],
  },
  {
    id: "sorted",
    title: "After they sorted",
    messages: [
      "I know today’s sorting took some nerve. I’m proud of you for doing it.",
      "Thanks for letting me sit with you while you sorted. I liked hearing the stories.",
    ],
  },
  {
    id: "told",
    title: "After they told you about something new",
    messages: [
      "Thanks for telling me about today. It means a lot that you can.",
      "You noticed it and you said it out loud. That’s the hard part.",
    ],
  },
  {
    id: "left",
    title: "After they left something behind",
    messages: [
      "I know how much you wanted that one today. That can’t have been easy. How are you feeling?",
    ],
  },
  {
    id: "hardDay",
    title: "On a hard day",
    messages: [
      "Sounds like today was rough. Nothing needs fixing tonight. I’m around if you want to talk.",
      "Thinking of you. No need to write back.",
    ],
  },
  {
    id: "anyDay",
    title: "Any day",
    messages: [
      "I’m free Saturday morning if you’d like company while you sort. No is a fine answer too.",
      "Coffee this week? I promise not to ask about the house.",
      "If there’s anything you’ve decided to give away, I can drop it off for you. Tell me what day works.",
    ],
  },
];
