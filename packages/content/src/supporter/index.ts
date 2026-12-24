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

/**
 * Their Today. The date, the greeting and the foot are the ones everybody has, in today/. One thing
 * is on the card, and the rows have the names of the pages they open.
 */
export const supporterToday = {
  /** The line under the greeting, by what leads. */
  line: {
    lesson: "A few minutes for you, and for someone you care about.",
    visit: "Go easy on yourself as well.",
    today: "You’re going today. One page is all you need.",
    after: "A visit can take a lot out of you.",
  },
  lesson: {
    heading: "Today’s lesson",
    start: "Start",
    resume: "Keep going",
    minutes: (n: number) => `About ${n} minutes`,
    /** As a row, when something else leads. */
    row: (title: string) => `Today’s lesson: ${title}`,
    /** Once today's is read. */
    next: (title: string) => `Next lesson: ${title}`,
    tomorrow: "Tomorrow, or whenever you like",
  },
  /** The page for the next visit, on the card. */
  visit: {
    /** With no day on it. */
    title: "Your next visit",
    ask: "When are you going, and what would you like to do together?",
    start: "Make my page",
    open: "Open my page",
  },
  after: {
    title: visitWords.after.title,
    detail: visitWords.after.detail,
    write: "Write it down",
    skip: visitWords.after.skip,
    /** In its place, with a way back. */
    skipped: "That visit is put away.",
  },
  fight: { title: fightWords.title, detail: "For you, and a few words to send" },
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
  /** Under "When something new comes in". */
  couldHurt: "If it could hurt someone",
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
export type MomentId =
  "seeing" | "voices" | "no" | "safety" | "danger" | "myNo" | "newThing" | "sorting" | "badDay";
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
        say: "Hi. It’s good to see you. How’s your week been?",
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
    id: "voices",
    title: "If voices go up",
    tip: "Nothing gets settled once you’re both shouting. Stop there, and go for a walk, or go home.",
    pairs: [
      {
        instead: "You always do this.",
        say: "Let’s leave it for today. I’m going for a walk.",
      },
      {
        instead: "Stop shouting at me.",
        say: "I don’t want to fight with you. Shall I make us some coffee?",
      },
      {
        instead: "Fine, I’m going.",
        say: "I’m going to head home now. I’ll call you tomorrow.",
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
    id: "myNo",
    title: "When you need to say no",
    tip: "Say what you can’t do, once, and something you can.",
    pairs: [
      {
        instead: "You don’t need another heater.",
        say: "I can’t get you another heater. I’d worry all night. Can I bring you a warm blanket?",
      },
      {
        instead: "I’m not paying for this again.",
        say: "I can’t lend money for this. I can take you shopping for groceries.",
      },
      {
        instead: "Fine, put it in my garage.",
        say: "I can’t store any more at my place. Want to look for a spot for it together?",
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
        say: "Has it been a rough week? Tell me about it.",
      },
      {
        instead: "I saw this and got it for you.",
        say: "Can I take you out for your birthday instead of wrapping something?",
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
    /** Also on the page for after a fight. */
    id: "fight",
    title: "After a fight",
    messages: [
      "I’m sorry about today. I love you.",
      "I’m sorry I shouted. I love you, and I’m still worried about the stove.",
      "I’m sorry I kept on about the house. I’d like to see you again soon.",
      "Today was hard on both of us. Can we try again soon?",
    ],
  },
  {
    id: "sorted",
    title: "After they sorted",
    messages: [
      "That can’t have been easy. Thanks for letting me help.",
      "Thanks for letting me sit with you while you sorted. I liked hearing the stories.",
    ],
  },
  {
    id: "told",
    title: "After they told you about something new",
    messages: ["Thanks for telling me. It means a lot that you can."],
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
