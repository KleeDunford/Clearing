import type { CourseDay } from "./types";

export const me3: CourseDay = {
  id: "me-3",
  audience: "me",
  number: 3,
  title: "Why letting go is hard",
  summary: "Tell which kind of pull a thing has on you.",
  minutes: 6,
  required: false,
  habit: null,
  cards: [
    {
      id: "me-3-c1",
      kind: "insight",
      title: "There are reasons",
      spot: "seedling",
      blocks: [
        {
          type: "text",
          text: "If this were easy, you'd have done it years ago, if for nothing else than some peace and quiet.",
        },
        {
          type: "text",
          text: "Researchers have looked at why letting go is so much harder for some people. Two things keep turning up. The ties to things are strong, and each decision takes a lot out of you.",
        },
        { type: "text", text: "Being told to try harder doesn't change either one." },
      ],
      button: "Continue",
      evidence: ["F7", "F8"],
    },
    {
      id: "me-3-c2",
      kind: "insight",
      title: "Four kinds of pull",
      spot: "box",
      blocks: [
        { type: "text", text: "When it's hard to let a thing go, it's often one of these." },
        {
          type: "items",
          items: [
            "Comfort. It makes me feel better, or it's part of who I am.",
            "Memory. If it goes, I might forget.",
            "Control. It's mine, and I want the say over it.",
            "Not wasting. There's use left in it, and somebody ought to use it.",
          ],
        },
        {
          type: "text",
          text: "None of these is foolish. A mother's coat can have all four.",
        },
      ],
      button: "Continue",
      evidence: ["F7"],
    },
    {
      id: "me-3-c3",
      kind: "practice",
      title: "Which pull is yours?",
      spot: "hands",
      blocks: [
        {
          type: "text",
          text: "Think of something you've kept a long time and get asked about.",
        },
        {
          type: "pick",
          id: "pulls",
          question: "What holds you to it? Pick any that fit, or none.",
          many: true,
          savesTo: "beliefs",
          options: [
            { value: "emotional", label: "Comfort: it makes me feel better, or it's part of me" },
            { value: "memory", label: "Memory: it holds something I don't want to forget" },
            { value: "control", label: "Control: it's mine, and I want the say over it" },
            { value: "responsibility", label: "Not wasting: there's use left in it" },
          ],
          reply:
            "Clearing uses this to choose which thoughts to offer you first when you're stuck. It may be different for the next thing.",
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
          text: "Every thing you pick up asks questions. Keep it? Where? What if I'm wrong?",
        },
        {
          type: "text",
          text: "For many people who find letting go hard, those questions take more effort than others can see, most of all when the thing is their own.",
        },
        {
          type: "text",
          text: "So if an hour of sorting wipes you out, there's a reason. It's why everything in Clearing comes in small pieces.",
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
          text: "Putting a decision off often feels better right away. The trouble is that the thing is still there tomorrow, and it has company. That's how a chair disappears.",
        },
        {
          type: "write",
          id: "stepping-around",
          label: "Is there something you've been stepping around?",
          help: "You don't have to do anything about it. Naming it is enough.",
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
      spot: "bag",
      blocks: [
        {
          type: "example",
          title: "Someone like Ruth, 63",
          text: "Her son filled a dumpster while she was away. He meant well. She stopped picking up when he called, and by the next winter the room was full again. She still thinks about one box she never got to look through.",
        },
        {
          type: "text",
          text: "Clear-outs done without the person's say often go like that. In Clearing, nothing leaves until you decide it does.",
        },
      ],
      button: "Continue",
      evidence: ["F17"],
    },
    {
      id: "me-3-c7",
      kind: "insight",
      title: "There's a name for this",
      spot: "notebook",
      blocks: [
        {
          type: "text",
          text: "Sometimes letting go is so hard that rooms can't be used and life gets smaller. Doctors call that hoarding disorder. People also use the word to be unkind. Here it's the name of a health condition, and not a verdict on anyone.",
        },
        {
          type: "text",
          text: "Plenty of people have it, and there is help. Clearing can't tell you whether you do. Help has places to read more, and people to ask.",
        },
        { type: "tool", route: "/help", label: "Read more in Help" },
      ],
      button: "Continue",
      evidence: ["F1", "F2", "F9"],
    },
    {
      id: "me-3-c8",
      kind: "practice",
      title: "Today",
      spot: "lamp",
      blocks: [
        {
          type: "text",
          text: "Once today, when you can't decide about something, ask which pull it is: comfort, memory, control, or not wasting. Then put it back where it was, if you like.",
        },
        {
          type: "text",
          text: "Noticing is the whole exercise. You can add it to your look-back tonight.",
        },
        { type: "tool", route: "/reflect/today", label: "Open today's look-back" },
      ],
      button: "Finish",
      evidence: ["F7"],
    },
  ],
};
