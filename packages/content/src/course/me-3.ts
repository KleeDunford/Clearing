import type { CourseDay } from "./types";

export const me3: CourseDay = {
  id: "me-3",
  audience: "me",
  number: 3,
  title: "Why letting go is hard",
  summary: "Tell which kind of pull a thing has on you.",
  minutes: 6,
  closing: "You know the four kinds of pull now. You may begin to notice them.",
  required: false,
  habit: null,
  cards: [
    {
      id: "me-3-c1",
      kind: "insight",
      title: "There are reasons",
      spot: "cup",
      blocks: [
        {
          type: "text",
          text: "If this were easy, you’d have done it years ago, if for nothing else than some peace and quiet.",
        },
        {
          type: "text",
          text: "Researchers have looked at why letting go is so much harder for some people. Two things keep turning up. The ties to things are strong, and each decision takes a lot out of you.",
        },
        { type: "text", text: "Being told to try harder doesn’t change either one." },
      ],
      button: "Continue",
      evidence: ["F7", "F8"],
    },
    {
      id: "me-3-c2",
      kind: "insight",
      title: "Four kinds of pull",
      spot: "quilt",
      blocks: [
        { type: "text", text: "When it’s hard to let a thing go, it’s often one of these." },
        {
          type: "items",
          items: [
            "It feels like part of me, or it comforts me.",
            "It holds a memory. If it goes, I might forget.",
            "I want it to be my choice. Nobody else gets to decide.",
            "It would be a waste. It’s still good, or I might need it.",
          ],
        },
        {
          type: "text",
          text: "None of these is foolish. A mother’s coat can have all four.",
        },
      ],
      button: "Continue",
      evidence: ["F7"],
    },
    // The same four labels as the look-back, Pause and the reframes, so people meet them once.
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
          question: "What holds you to it? Pick any that fit, or none.",
          again: "These are the ones you’ve picked. Is that still so?",
          many: true,
          savesTo: "beliefs",
          options: [
            { value: "emotional", label: "It feels like part of me" },
            { value: "memory", label: "It holds a memory" },
            { value: "control", label: "I want it to be my choice" },
            { value: "responsibility", label: "It would be a waste" },
          ],
          reply:
            "Clearing uses this to choose which thoughts to show you first when something tempts you. It may be different for the next thing.",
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
          help: "You don’t have to do anything about it. Naming it is enough.",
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
      spot: "door",
      blocks: [
        {
          type: "example",
          title: "It happened to someone",
          text: "Her family cleared a room while she was away. They meant well. She stopped picking up when they called, and by the next winter the room was full again. She still thinks about one box she never got to look through.",
        },
        {
          type: "text",
          text: "It often goes like that when the person had no say. In Clearing, nothing leaves until you decide it does.",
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
          text: "Plenty of people have it, and there is help. Clearing can’t tell you whether you do. Help has places to read more, and people to ask.",
        },
        { type: "tool", route: "/help", label: "Open Help" },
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
          text: "Once today, when you can’t decide about something, ask which of the four pulls it is. It feels like part of me. It holds a memory. I want it to be my choice. It would be a waste. Then put it back where it was, if you like.",
        },
        {
          type: "text",
          text: "Noticing is the whole exercise. You can add it to your look-back tonight.",
        },
        { type: "tool", route: "/reflect/today", label: "Look back on today" },
      ],
      button: "Finish",
      evidence: ["F7"],
    },
  ],
};
