/**
 * Words for someone who cares about a person who finds it hard to let go (S12, B2, B13).
 * Their lessons are in course/supporter.ts. Nothing here links two people's phones: messages
 * leave through the phone's own share sheet, after the sender has read them.
 */

/** The supporter's whole Today screen: a lesson, the phrasebook, Help. */
export const supporterToday = {
  title: "Today",
  lede: "A few minutes for you, and for someone you care about.",
  lesson: {
    heading: "Today's lesson",
    start: "Start",
    resume: "Carry on",
    minutes: (n: number) => `About ${n} minutes`,
    /** After today's lesson, when the next one opens tomorrow. */
    tomorrow: {
      title: "That's today's lesson done",
      detail: (nextTitle: string) => `“${nextTitle}” opens tomorrow.`,
    },
    /** After the last lesson. */
    finished: {
      title: "You've done all four lessons",
      detail: "They stay here. Go back to any of them when it helps.",
      button: "See the lessons",
    },
  },
  say: { title: "What can I say?", detail: "Words for the hard moments" },
  help: { title: "Help", detail: "If someone isn't safe, or it's too much for you" },
  apart:
    "Clearing doesn't connect you to anyone. You can't see their app, and they can't see yours.",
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
  messagesLede: "Pick one, change it if you like, then choose who gets it.",
  /** Opens the same message box as sharing an update; its words are in content/share. */
  use: "Use this message",
};

export interface PhrasePair {
  instead: string;
  say: string;
}
export type MomentId = "seeing" | "sorting" | "newThing" | "badDay" | "safety" | "no";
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
        say: "Hi, Mom. It's good to see you. How's your week been?",
      },
      {
        instead: "It's even worse than last time.",
        say: "I brought coffee. Want to sit outside for a bit?",
      },
      {
        instead: "What happened in here?",
        say: "I've been thinking about you. How are you doing?",
      },
      {
        instead: "I can't bring the kids here.",
        say: "The kids are asking about you. Could you come to us on Sunday?",
      },
    ],
  },
  {
    id: "sorting",
    title: "While they're sorting",
    tip: "One thing at a time, and leave long gaps. The quiet is where the deciding happens.",
    pairs: [
      {
        instead: "You don't need that.",
        say: "Keep, let go, or not sure yet?",
      },
      {
        instead: "You've already got six of these.",
        say: "Would it help to see them all side by side?",
      },
      {
        instead: "Come on, it's a pen.",
        say: "Take your time. I'm not in a rush.",
      },
      {
        instead: "You do that pile and I'll do this one.",
        say: "You choose, I'll carry.",
      },
      {
        instead: "Don't stop now, we're finally getting somewhere.",
        say: "OK, let's stop there. Thanks for letting me help. Want some tea?",
      },
    ],
  },
  {
    id: "newThing",
    title: "When something new comes in",
    tip: "It's already here, so there's nothing to win. Be curious instead.",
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
        instead: "You promised you'd stop.",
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
    title: "After a bad day",
    tip: "Nothing needs solving tonight.",
    pairs: [
      {
        instead: "And you were doing so well.",
        say: "One rough day doesn't undo anything. Want some company?",
      },
      {
        instead: "See, this is why we need to clear this place.",
        say: "Let's leave the house alone tonight. What do you want to watch?",
      },
      {
        instead: "Well, whose fault is that?",
        say: "That sounds hard. I'm glad you told me.",
      },
    ],
  },
  {
    id: "safety",
    title: "When it isn't safe",
    tip: "Name one danger, and ask to move things, not to lose them.",
    pairs: [
      {
        instead: "This place is a death trap.",
        say: "I'd sleep better if you could get to the door in the dark. Can we clear that part of the hall together?",
      },
      {
        instead: "You're going to burn the house down.",
        say: "Can we move the papers off the stove? You tell me where they go.",
      },
      {
        instead: "You'll break your neck on those stairs.",
        say: "I worry about you on the stairs, honey. Where would you like these to live?",
      },
      {
        instead: "They're going to throw you out, you know.",
        say: "That letter looks scary. Want to open it together and see what they need first?",
      },
    ],
  },
  {
    id: "no",
    title: "When they say no",
    tip: "A no today isn't a no forever. Taking it well keeps the door open.",
    pairs: [
      {
        instead: "Fine. I won't ask again.",
        say: "OK. The offer's still there if you ever want it.",
      },
      {
        instead: "But I drove all this way.",
        say: "No problem. Let's go get some lunch.",
      },
      {
        instead: "I'm trying to help you here.",
        say: "Got it, I'll leave it alone. Is there something that would help?",
      },
      {
        instead: "You obviously don't want to change.",
        say: "It's your call. I'm on your side either way.",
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
    id: "sorted",
    title: "After they sorted",
    messages: [
      "I know today's sorting took some nerve. I'm proud of you for doing it.",
      "Thanks for letting me sit with you while you sorted. I liked hearing the stories.",
    ],
  },
  {
    id: "told",
    title: "After they told you about something new",
    messages: [
      "Thanks for telling me about today. It means a lot that you can.",
      "You noticed it and you said it out loud. That's the hard part.",
    ],
  },
  {
    id: "left",
    title: "After they left something behind",
    messages: [
      "I know how much you wanted that one today. That can't have been easy. How are you feeling?",
    ],
  },
  {
    id: "hardDay",
    title: "On a hard day",
    messages: [
      "Sounds like today was rough. Nothing needs fixing tonight. I'm around if you want to talk.",
      "Thinking of you. No need to write back.",
    ],
  },
  {
    id: "anyDay",
    title: "Any day",
    messages: [
      "I'm free Saturday morning if you'd like company while you sort. No is a fine answer too.",
      "Coffee this week? I promise not to ask about the house.",
      "If there's anything you've decided to give away, I can drop it off for you. Tell me what day works.",
    ],
  },
];
