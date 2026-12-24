/**
 * Words for someone who cares about a person who finds it hard to let go (S12, B2, B13).
 * Their lessons are in course/supporter.ts. Nothing here links two people's phones: messages
 * leave through the phone's own share sheet, after the sender has read them.
 *
 * Where someone who visits needs other words than someone who lives there, both stand side by side
 * (./either), and `wordsFor` picks: screens ask for the words and never for the answer.
 */
import type { SpotName } from "../course/types";
import { either, read } from "./either";
import type { Written } from "./either";
import { fightWords } from "./fight";
import { HOME_ITEMS, homeWords } from "./home";
import type { HomeItem } from "./home";
import { roomWords } from "./room";
import { CLEARING_ADDRESS, showingWords } from "./showing";
import { throwingWords } from "./throwing";
import { visitWords } from "./visit";

export * from "./either";
export * from "./fight";
export * from "./home";
export * from "./room";
export * from "./showing";
export * from "./throwing";
export * from "./visit";

/**
 * Their Today. The date, the greeting, the lesson's card and the foot are the ones everybody has, in
 * today/ and learn/. The rows have the names of the pages they open.
 */
export const supporterToday = {
  /** Asked once, on top. From then on it is in Settings. */
  liveTogether: {
    title: "Do you live together?",
    detail: "If you do, Clearing talks about your home and your week. If not, about visits.",
    yes: "Yes",
    no: "No",
    skip: "Skip",
    /** In its place, with a way back. */
    said: {
      yes: "It’s about the home you share from here on.",
      no: "It’s about your visits from here on.",
      skipped: "It’s in Settings if you’d like to say later.",
    },
  },
  /** As a row. The next one is there once today's is read. */
  lesson: { next: "The next lesson, tomorrow or whenever you like" },
  /** Their own page, on the card or as a row. */
  visit: {
    title: visitWords.title,
    been: visitWords.been,
    /** With nothing planned. */
    ask: either(
      "When are you going, and what would you like to do together?",
      "One thing to do together, one thing you won’t do, and something for you.",
    ),
    start: "Make my page",
    /** Its time is over, and this is on the card for the next one. */
    anew: visitWords.anew,
    open: "Open my page",
    detail: "Your own page",
  },
  after: {
    title: visitWords.after.title,
    detail: visitWords.after.detail,
    write: "Write it down",
    skip: visitWords.after.skip,
    /** In its place, with a way back. */
    skipped: "Your next page starts with what you had.",
  },
  /** In the evening. */
  lookBack: {
    title: "How was your day?",
    detail: "And how were you?",
    start: "Look back on today",
  },
  fight: { title: fightWords.title, detail: "For you, and a few words to send" },
  throwing: { title: throwingWords.title, detail: throwingWords.row },
  say: { title: "What can I say?", detail: "Words for the hard moments" },
  home: { title: homeWords.title, detail: "What to look at, and what you can do" },
  /** On Learn. The page about room is on Help and after a fight, too. */
  showing: CLEARING_ADDRESS
    ? { title: showingWords.app.title, detail: showingWords.app.row }
    : { title: showingWords.title, detail: showingWords.row },
  room: { title: roomWords.title, detail: roomWords.row },
  /** The way across to the other part, at the foot of Today: from here, and from there. */
  across: {
    own: either("I’d like this for myself, too", "Some of it is mine, too"),
    helping: either("I’m helping someone, too", "Someone I live with keeps things too"),
    /**
     * One row in the part they are in, when the other one has something for today. It never says
     * what. The detail stays off while names are hidden.
     */
    due: {
      own: { title: "Something of your own is waiting", detail: "In the part for you" },
      helping: {
        title: "Your other page has something for today",
        detail: "In the part for someone you care about",
      },
    },
  },
  /** Once, for two who live together. The button is the name of the switch in Settings. */
  hiding: {
    ask: "Someone at home may see this screen.",
    button: "Hide names on Today",
    said: "Names are hidden now. You can change it in Settings.",
  },
  /** In place of the titles while details are hidden: whoever looks on learns nothing from them. */
  quiet: {
    visit: visitWords.cover.title,
    lesson: "Today’s lesson",
    next: "The next lesson",
    fight: "After a hard day",
    throwing: "A minute for yourself",
    say: "Finding the words",
    home: "Safe at home",
  },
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
  | "seeing"
  | "voices"
  | "no"
  | "safety"
  | "danger"
  | "myNo"
  | "room"
  | "newThing"
  | "sorting"
  | "badDay";
export interface Moment {
  id: MomentId;
  title: string;
  /** One line on why these words work. */
  tip: string;
  pairs: PhrasePair[];
}

export const PHRASEBOOK: Written<Moment[]> = [
  {
    id: "seeing",
    title: either("When you walk in", "When you come home"),
    tip: "Say hello to the person before you look at the room.",
    pairs: either(
      [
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
      [
        {
          instead: "How can we live like this?",
          say: "Hi, I’m home. How was your day?",
        },
        {
          instead: "It’s even worse than this morning.",
          say: "I need to sit down first. Come and sit with me for a bit?",
        },
        {
          instead: "What did you do all day?",
          say: "I’ve been thinking about dinner. What do you feel like?",
        },
        {
          instead: "We can’t have anyone over.",
          say: "I’d love to have my sister here on Sunday. Can we clear two chairs together?",
        },
      ],
    ),
  },
  {
    id: "voices",
    title: "If voices go up",
    tip: either(
      "Nothing gets settled once you’re both shouting. Stop there, and go for a walk, or go home.",
      "Nothing gets settled once you’re both shouting. Stop there, and go for a walk, or sit somewhere else for a while.",
    ),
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
        say: either(
          "I’m going to head home now. I’ll call you tomorrow.",
          "I need some air. I’ll be back in an hour, and we don’t have to talk about it tonight.",
        ),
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
        instead: either("But I drove all this way.", "But you said we’d do it today."),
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
        say: either(
          "I’d sleep better if you could get to the door in the dark. Can we clear that part of the hall together?",
          "I’d sleep better if we could both get to the door in the dark. Can we clear that part of the hall together?",
        ),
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
        instead: either(
          "They’re going to throw you out, you know.",
          "They’re going to throw us out, you know.",
        ),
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
        say: either(
          "I’ll leave everything else where it is. Can we clear this door, so you can get out in a fire?",
          "I’ll leave everything else where it is. Can we clear this door, so we can both get out in a fire?",
        ),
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
        say: either(
          "I can’t lend money for this. I can take you shopping for groceries.",
          "I don’t want to spend our money on this. I’m glad to do the grocery shopping with you.",
        ),
      },
      either(
        {
          instead: "Fine, put it in my garage.",
          say: "I can’t store any more at my place. Want to look for a spot for it together?",
        },
        {
          instead: "Fine, put it on my side.",
          say: "I need my side for myself. Want to look for a spot for it together?",
        },
      ),
    ],
  },
  either(undefined, {
    id: "room" as const,
    title: "When you need room too",
    tip: "Ask for one place, and let them decide where each thing goes.",
    pairs: [
      {
        instead: "I can’t even sleep in my own bed.",
        say: "I’d like to sleep in our bed again. Can we clear my half together? You say where each thing goes.",
      },
      {
        instead: "There’s no room for me in this house.",
        say: "I’d like one chair that’s always free for me. Which one could it be?",
      },
      {
        instead: "Get your things off my desk.",
        say: "I need my desk back this week. Where would you like these to go?",
      },
      {
        instead: "I can’t stand it here.",
        say: "I’m going to stay at my sister’s for a few nights. I need the rest. I’ll call you tomorrow.",
      },
    ],
  }),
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
export const ENCOURAGEMENT: Written<MessageGroup[]> = [
  {
    /** Also on the page for after a fight. */
    id: "fight",
    title: "After a fight",
    messages: [
      "I’m sorry about today. I love you.",
      "I’m sorry I shouted. I love you, and I’m still worried about the stove.",
      either(
        "I’m sorry I kept on about the house. I’d like to see you again soon.",
        "I’m sorry I kept on about the house. Breakfast together tomorrow?",
      ),
      either(
        "Today was hard on both of us. Can we try again soon?",
        "Today was hard on both of us. Can we try again tomorrow?",
      ),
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
      "Coffee this week? We can leave the house out of it.",
      "If there’s anything you’ve decided to give away, I can drop it off for you. Tell me what day works.",
    ],
  },
];

/* ---------------------------------------------------------- one of the two readings */

const all = {
  today: supporterToday,
  visit: visitWords,
  say: supporterSay,
  fight: fightWords,
  home: homeWords,
  throwing: throwingWords,
  room: roomWords,
  showing: showingWords,
};
/** Two of the drawings go with the words. */
const ART = {
  visit: either<SpotName, SpotName>("door", "calendar"),
  room: either<SpotName, SpotName>("cup", "bed"),
};
const reading = (together: boolean) => ({
  together,
  ...read(all, together),
  moments: read(PHRASEBOOK, together) as Moment[],
  messages: read(ENCOURAGEMENT, together) as MessageGroup[],
  homeItems: read(HOME_ITEMS, together) as HomeItem[],
  art: read(ART, together),
});

export type SupporterWords = ReturnType<typeof reading>;
const readings = { visiting: reading(false), together: reading(true) };
/** Every word of the helping part, for someone who visits or for someone who lives there. */
export const wordsFor = (together: boolean): SupporterWords =>
  together ? readings.together : readings.visiting;
