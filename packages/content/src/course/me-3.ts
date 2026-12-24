import { beliefOptions } from "../reframes";
import type { CourseDay } from "./types";

export const me3: CourseDay = {
  id: "me-3",
  audience: "me",
  number: 3,
  title: "Why letting go is hard",
  summary: "Tell which kind of pull a thing has on you.",
  minutes: 5,
  closing: "You know the kinds of pull now. You may begin to notice them.",
  required: false,
  habit: null,
  cards: [
    {
      id: "me-3-c1",
      kind: "insight",
      title: "There are reasons",
      spot: "quilt",
      blocks: [
        { type: "text", text: "If this were easy, you’d have done it years ago." },
        {
          type: "text",
          text: "Researchers have looked at why letting go is so much harder for some people. Two things keep turning up. The ties to things are strong, and each decision takes a lot out of you.",
        },
        { type: "text", text: "Being told to try harder doesn’t change either one." },
      ],
      button: "Continue",
      evidence: ["F7", "F8"],
    },
    // The same labels as everywhere else the app asks what makes it hard, so people meet them once.
    {
      id: "me-3-c3",
      kind: "practice",
      title: "Which pull is yours?",
      spot: "photo",
      blocks: [
        {
          type: "text",
          text: "Think of something you’ve kept a long time and get asked about.",
        },
        {
          type: "pick",
          id: "pulls",
          question: "What holds you to it? Pick any that fit.",
          again: "These are the ones you’ve picked. Is that still so?",
          many: true,
          savesTo: "beliefs",
          options: beliefOptions("home"),
          reply: "None of these is foolish. A mother’s coat can have them all.",
        },
      ],
      button: "Continue",
      evidence: ["F7"],
    },
    {
      id: "me-3-c4",
      kind: "insight",
      title: "Deciding is work",
      spot: "scales",
      blocks: [
        {
          type: "text",
          text: "Every thing you pick up asks questions. Keep it? Where? What if I’m wrong?",
        },
        {
          type: "text",
          text: "For many people who find letting go hard, those questions take more effort than others can see. It’s hardest when the thing is their own.",
        },
        {
          type: "text",
          text: "So if an hour of sorting wipes you out, there’s a reason. It’s why everything in Clearing comes in small pieces.",
        },
      ],
      button: "Continue",
      evidence: ["F8"],
    },
    {
      id: "me-3-c5",
      kind: "practice",
      title: "Leaving it for later",
      spot: "calendar",
      blocks: [
        {
          type: "text",
          text: "Putting a decision off often feels better right away. The trouble is that the thing is still there tomorrow, and it has company. That’s how a chair disappears.",
        },
        {
          type: "write",
          id: "stepping-around",
          label: "Is there something you’ve been stepping around?",
          help: "Naming it is enough.",
          placeholder: "The bags by the back door",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F11"],
    },
    {
      id: "me-3-c6",
      kind: "insight",
      title: "When someone else clears it",
      spot: "chairByWindow",
      blocks: [
        {
          type: "example",
          title: "It happened to someone",
          text: "Her family cleared a room while she was away. Nobody asked her. There was one box she never got to look through, and she still thinks about it.",
        },
        {
          type: "text",
          text: "It hurts when that happens. Those things were hers to decide about, and nobody else’s.",
        },
        {
          type: "text",
          text: "If it has happened to you, these are here for you, today or later.",
        },
        {
          type: "tool",
          route: "/help?need=cleared",
          label: "Someone cleared my home without me",
        },
        {
          type: "tool",
          route: "/notebook/memories?entry=new",
          label: "Write down something you lost",
        },
      ],
      button: "Continue",
      evidence: ["F17"],
    },
    {
      id: "me-3-c7",
      kind: "insight",
      title: "There’s a name for this",
      spot: "chairs",
      blocks: [
        {
          type: "text",
          text: "Sometimes letting go is so hard that rooms can’t be used and life gets smaller. Doctors may call that hoarding disorder. People also use the word to be unkind. Here it’s the name of a health condition, and not a verdict on anyone.",
        },
        {
          type: "text",
          text: "Plenty of people have it, and there is help. Clearing can’t tell you whether you do.",
        },
        { type: "tool", route: "/help", label: "Read more, or ask someone" },
      ],
      button: "Continue",
      evidence: ["F1", "F2", "F9"],
    },
    {
      id: "me-3-c8",
      kind: "practice",
      title: "Today",
      spot: "hands",
      blocks: [
        {
          type: "text",
          text: "Once today, when you can’t decide about something, ask which pull it is. Then put it back where it was, if you like.",
        },
        { type: "text", text: "You can add it to your look-back tonight." },
        { type: "tool", route: "/reflect/today", label: "Look back on today" },
      ],
      button: "Finish",
      evidence: ["F7"],
    },
  ],
};
