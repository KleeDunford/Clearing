import type { CourseDay } from "./types";

export const me9: CourseDay = {
  id: "me-9",
  audience: "me",
  number: 9,
  title: "Getting support",
  summary: "Ask for the kind of help you’d welcome, and turn down the other kind.",
  minutes: 6,
  closing: "You get to say what kind of help you’d welcome. None of it has to happen today.",
  required: false,
  habit: null,
  cards: [
    {
      id: "me-9-c1",
      kind: "insight",
      title: "Whoever is in your life",
      spot: "chairs",
      blocks: [
        {
          type: "text",
          text: "Someone may help you. Someone may yell at you. You may have told no one at all.",
        },
        {
          type: "text",
          text: "Help from other people can make a real difference with this, when it’s the right sort. Today is about working out what sort you’d want, and from whom.",
        },
      ],
      button: "Continue",
      evidence: ["F12", "F18"],
    },
    {
      id: "me-9-c2",
      kind: "practice",
      title: "Help that isn’t sorting",
      spot: "cup",
      blocks: [
        {
          type: "text",
          text: "Nobody has to touch your things to be useful. They could drive a bag to the donation place. They could sit with you for ten minutes while you sort. They could call on Sunday and talk about something else.",
        },
        {
          type: "write",
          id: "who",
          label: "Who comes to mind?",
          help: "If nobody does, leave it blank. Help has people whose job this is.",
          placeholder: "My neighbor with the truck",
        },
        {
          type: "write",
          id: "what",
          label: "What’s one small thing you’d let them do?",
          placeholder: "Take a bag to the donation place",
        },
        { type: "tool", route: "/help", label: "Open Help" },
      ],
      button: "Continue",
      evidence: ["F18"],
    },
    {
      id: "me-9-c3",
      kind: "howTo",
      title: "What to tell them first",
      spot: "page",
      blocks: [
        {
          type: "text",
          text: "People who care about you are often worried and worn out, and may not know what helps. You can tell them.",
        },
        {
          type: "items",
          items: [
            "Ask before you pick anything up.",
            "Show me one thing at a time. I’ll decide.",
            "Don’t argue for letting it go. Ask me what I want.",
            "When I say stop, we stop, and we have lunch.",
          ],
        },
      ],
      button: "Continue",
      evidence: ["F17", "F18"],
    },
    {
      id: "me-9-c4",
      kind: "practice",
      title: "“Why don’t you throw it all out?”",
      spot: "hands",
      blocks: [
        {
          type: "text",
          text: "You may have heard this one. It helps to have an answer ready, so you don’t have to find one while you’re upset.",
        },
        {
          type: "pick",
          id: "answer",
          question: "Which of these could you say out loud?",
          options: [
            { value: "shelf", label: "“I’m doing the kitchen, one shelf at a time.”" },
            { value: "setback", label: "“When it’s done without me, it sets me back.”" },
            {
              value: "lift",
              label:
                "“I’d love a ride to the donation place. I don’t need an opinion on the lamp.”",
            },
            { value: "later", label: "“I don’t want to talk about it today.”" },
          ],
          reply: "Try it once in an empty room. You don’t owe anyone a longer answer than that.",
        },
      ],
      button: "Continue",
      evidence: ["F17", "F18"],
    },
    {
      id: "me-9-c5",
      kind: "howTo",
      title: "Showing someone how it’s going",
      spot: "phone",
      blocks: [
        {
          type: "text",
          text: "If you’d like someone to know what you’re doing, Clearing can start a short update for you. You read it, change what you want, and send it yourself.",
        },
        {
          type: "text",
          text: "Nobody can look inside your app. They see what you send them, and that’s all they see.",
        },
      ],
      button: "Continue",
      evidence: ["F18"],
    },
    {
      id: "me-9-c6",
      kind: "insight",
      title: "People who know about this",
      spot: "call",
      blocks: [
        {
          type: "text",
          text: "Some therapists work with exactly this. They’ll talk with you, and practice deciding and letting go alongside you. It helps many people, more often part of the way than all of it.",
        },
        {
          type: "text",
          text: "There are also groups where people meet each week and work through it together. Some are run by people who’ve had the same trouble themselves, and those have helped too.",
        },
        { type: "tool", route: "/help", label: "See where to look" },
      ],
      button: "Continue",
      evidence: ["F9", "F10", "F12"],
    },
    {
      id: "me-9-c7",
      kind: "insight",
      title: "If you’re low as well",
      spot: "shoulder",
      blocks: [
        {
          type: "text",
          text: "Many people who struggle with their things also have low mood or worry. You don’t have to fix the house first. A doctor is a good place to start.",
        },
        {
          type: "text",
          text: "If you’re thinking about ending your life or hurting yourself, please talk to someone now. The same goes if you’re letting things go because you don’t plan to live.",
        },
        {
          type: "text",
          text: "In the US, call or text 988 any time. Help has other numbers.",
        },
        { type: "tool", route: "/help", label: "Open Help" },
      ],
      button: "Continue",
      evidence: ["F6", "F24"],
    },
    {
      id: "me-9-c8",
      kind: "practice",
      title: "Today",
      spot: "letter",
      blocks: [
        {
          type: "text",
          text: "Send one message to one person. It doesn’t have to mention any of this. “Are you around this weekend?” will do.",
        },
        { type: "wrote", answer: "who", before: "You thought of:" },
        {
          type: "text",
          text: "If you’d like them to know how it’s going, start with an update. You’ll see it first.",
        },
        {
          type: "text",
          text: "If there’s nobody to send it to, that’s all right. Help has people you can talk to today.",
        },
        { type: "tool", route: "/help", label: "Open Help" },
        { type: "tool", route: "/share", label: "Write an update" },
      ],
      button: "Finish",
      evidence: ["F18"],
    },
  ],
};
