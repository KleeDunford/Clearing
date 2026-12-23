import type { CourseDay } from "./types";

export const me4: CourseDay = {
  id: "me-4",
  audience: "me",
  number: 4,
  title: "Bringing less in",
  summary: "Take a Pause when something tempts you.",
  minutes: 7,
  closing:
    "You have a few questions to ask the next thing that tempts you. Taking it is still allowed.",
  required: false,
  habit: "pause",
  cards: [
    {
      id: "me-4-c1",
      kind: "insight",
      title: "Free things count too",
      spot: "table",
      blocks: [
        {
          type: "text",
          text: "Shopping gets most of the blame, but a lot arrives with no price on it: a box on the curb, a giveaway table, a cousin who’s moving.",
        },
        {
          type: "text",
          text: "Many people who find letting go hard also find it hard to walk past something good. A free chair takes up as much floor as one you paid for.",
        },
      ],
      button: "Continue",
      evidence: ["F4"],
    },
    {
      id: "me-4-c2",
      kind: "practice",
      title: "How things reach you",
      spot: "door",
      blocks: [
        {
          type: "pick",
          id: "routes",
          question: "How do most things get into your home? Pick any that fit.",
          again: "You’ve said how things mostly get in. Is that still right?",
          many: true,
          savesTo: "profile.acquires",
          options: [
            { value: "bought", label: "I buy them" },
            { value: "free", label: "They’re free" },
            { value: "gift", label: "People give them to me" },
            { value: "found", label: "I find them" },
          ],
          reply: "Good to know. A Pause works the same way for all four.",
        },
      ],
      button: "Continue",
      evidence: ["F4"],
    },
    {
      id: "me-4-c3",
      kind: "practice",
      title: "The last thing that came home",
      spot: "notebook",
      blocks: [
        {
          type: "text",
          text: "Think of the last thing that came home without being planned. You’re not in trouble. You’re looking for what was going on around it.",
        },
        {
          type: "write",
          id: "last-where",
          label: "Where were you?",
          placeholder: "The thrift store, after the dentist",
        },
        {
          type: "pick",
          id: "last-feeling",
          question: "How were you feeling?",
          options: [
            { value: "calm", label: "Calm" },
            { value: "hopeful", label: "Hopeful" },
            { value: "bored", label: "Bored" },
            { value: "lonely", label: "Lonely" },
            { value: "tired", label: "Tired" },
            { value: "forgot", label: "I can’t remember" },
          ],
          reply:
            "If the same place or feeling keeps turning up in what you write down, Patterns will show you.",
        },
      ],
      button: "Continue",
      evidence: ["F10"],
    },
    {
      id: "me-4-c4",
      kind: "howTo",
      title: "What a Pause asks",
      spot: "bag",
      blocks: [
        {
          type: "text",
          text: "A Pause is a few questions for the moment something tempts you, before it comes home.",
        },
        {
          type: "items",
          items: [
            "Do I have something like it already?",
            "Will I use it in the next month?",
            "Where exactly will it live?",
            "Could I get one later, if I needed to?",
            "Does it help the room I care about?",
          ],
        },
        {
          type: "text",
          text: "Then you choose: leave it, wait on it, or take it. All three are allowed.",
        },
      ],
      button: "Continue",
      evidence: ["F16"],
    },
    {
      id: "me-4-c5",
      kind: "insight",
      title: "Where will it live?",
      spot: "shelf",
      blocks: [
        {
          type: "text",
          text: "With a free thing there’s no price to think about, so this is the question to lean on.",
        },
        {
          type: "text",
          text: "“Somewhere” is easy to say in a parking lot. At home the closet may be full, and the chair may have a job already. If you can name the exact spot, good. If something else has to move first, it helps to know that before you’re carrying it.",
        },
      ],
      button: "Continue",
      evidence: ["F4", "F16"],
    },
    {
      id: "me-4-c6",
      kind: "insight",
      title: "The pull often eases",
      spot: "wave",
      blocks: [
        {
          type: "text",
          text: "Wanting a thing can feel as if it will go on until you have it. For many people it comes down by itself, even when they do nothing about it. Some of it may hang around, and that’s all right.",
        },
        {
          type: "text",
          text: "So give it some time. Walk around the block. Get a coffee. If you’re not sure, choose to wait. Clearing keeps the thing on a list and asks you again another day.",
        },
      ],
      button: "Continue",
      evidence: ["F10", "F11"],
    },
    {
      id: "me-4-c7",
      kind: "practice",
      title: "The lamp on the curb",
      spot: "lamp",
      blocks: [
        {
          type: "text",
          text: "You’re walking home. There’s a lamp on the curb with a sign that says Free. The shade is torn. You like it.",
        },
        {
          type: "pick",
          id: "lamp",
          question: "What would you do?",
          options: [
            {
              value: "leave",
              label: "Leave it",
              reply:
                "You liked it and you walked on. It may nag at you for a while. For many people that fades.",
            },
            {
              value: "wait",
              label: "Go home and think about it",
              reply:
                "That works. If it’s still there tomorrow and you can name a spot for it, you can decide then. If it’s gone, someone has a lamp.",
            },
            {
              value: "take",
              label: "Take it",
              reply:
                "Then it’s yours. Write it down tonight, and say where it lives now. That look-back counts the same as any other.",
            },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F10", "F16"],
    },
    {
      id: "me-4-c8",
      kind: "howTo",
      title: "A practice trip",
      spot: "path",
      blocks: [
        {
          type: "text",
          text: "When you feel steady, go somewhere that tempts you a little. Look as long as you like. Come home with nothing. Feeling uncomfortable is part of the practice. Start a Pause before you go in, and pick “Practice trip”.",
        },
        {
          type: "example",
          title: "Someone like Denise, 58",
          text: "She tried it at the yarn store on her lunch break. The first time, she lasted four minutes and came out with something blue. She’s going back on Thursday.",
        },
      ],
      button: "Continue",
      evidence: ["F10"],
    },
    {
      id: "me-4-c9",
      kind: "practice",
      title: "Today",
      spot: "phone",
      blocks: [
        {
          type: "text",
          text: "Next time something tempts you, start a Pause before it comes home with you.",
        },
        {
          type: "text",
          text: "If nothing does today, try it on something you saw this week and are still thinking about.",
        },
        { type: "tool", route: "/pause", label: "Start a Pause" },
      ],
      button: "Finish",
      evidence: ["F16"],
    },
  ],
};
