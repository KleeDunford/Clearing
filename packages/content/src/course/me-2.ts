import type { CourseDay } from "./types";

export const me2: CourseDay = {
  id: "me-2",
  audience: "me",
  number: 2,
  title: "What the room is for",
  summary: "Name what you want the room for, and pick the room to start with.",
  minutes: 6,
  closing: "You started with what you want the room for. The rest can lean on that.",
  required: false,
  habit: null,
  cards: [
    {
      id: "me-2-c1",
      kind: "insight",
      title: "Start with what you want",
      spot: "window",
      blocks: [
        {
          type: "text",
          text: "Most advice about things starts with the things. This starts with you, and what you'd like your home to let you do.",
        },
        {
          type: "text",
          text: "It doesn't have to be grand. Making soup. Sleeping across the whole bed. Answering the door without a plan.",
        },
        {
          type: "text",
          text: "Programs that help people with this tend to begin here too, before any sorting.",
        },
      ],
      button: "Continue",
      evidence: ["F5", "F10"],
    },
    {
      id: "me-2-c2",
      kind: "practice",
      title: "An ordinary morning",
      spot: "cup",
      blocks: [
        {
          type: "text",
          text: "Picture a morning some way off. One room at home works the way you'd like. You're in it, and nothing special is going on.",
        },
        {
          type: "write",
          id: "why",
          label: "What are you doing in there?",
          help: "A few words is plenty. Clearing can show you this when you're stuck on a thing. You can come back and change it.",
          placeholder: "Coffee at the table with my sister",
          savesTo: "profile.why",
        },
      ],
      button: "Continue",
      evidence: ["F5"],
    },
    {
      id: "me-2-c3",
      kind: "insight",
      title: "Of two minds",
      spot: "scales",
      blocks: [
        {
          type: "text",
          text: "You can want the room and want to keep the things, and mean both. That's very common. It doesn't mean you aren't trying.",
        },
        {
          type: "example",
          title: "Someone like Walter, 71",
          text: "He'd like his grandson to stay over. The spare room is full of his late brother's tools. Some weeks the grandson wins. Some weeks the tools do. He hasn't settled it yet.",
        },
      ],
      button: "Continue",
      evidence: ["F5"],
    },
    {
      id: "me-2-c4",
      kind: "practice",
      title: "Reasons on both sides",
      blocks: [
        {
          type: "text",
          text: "Write down a few reasons for each. The second list is as real as the first, and nobody is going to argue with it.",
        },
        {
          type: "twoSides",
          id: "both-sides",
          left: "Reasons to make more room",
          right: "Reasons to leave things as they are",
          help: "One or two on each side is enough.",
        },
      ],
      button: "Continue",
      evidence: ["F5", "F10"],
    },
    {
      id: "me-2-c5",
      kind: "practice",
      title: "What the second list tells you",
      spot: "path",
      blocks: [
        {
          type: "text",
          text: "Your reasons for leaving things as they are show you what to look after as you go.",
        },
        {
          type: "pick",
          id: "loudest",
          question: "Which is loudest for you right now?",
          options: [
            {
              value: "upsetting",
              label: "Sorting upsets me",
              reply:
                "Then start with things you have no feelings about, a few minutes at a time. You can stop whenever you want to.",
            },
            {
              value: "tired",
              label: "I'm worn out",
              reply:
                "Then small is the right size. A look-back on a day when nothing got done still counts in full.",
            },
            {
              value: "need",
              label: "I might need these things",
              reply:
                "Then nothing has to leave on a guess. “Not sure yet” is an answer here, and it gets its own box with a date on it.",
            },
            {
              value: "told",
              label: "I'm tired of being told",
              reply:
                "Fair enough. Nobody here is going to tell you. You decide what stays, today and later.",
            },
            {
              value: "other",
              label: "Something else",
              reply: "You know it better than we do. Go at the speed it allows.",
            },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F5", "F6", "F8", "F17"],
    },
    {
      id: "me-2-c6",
      kind: "practice",
      title: "The room that matters most",
      spot: "door",
      blocks: [
        {
          type: "text",
          text: "You don't need a plan for the whole place. Think of the room where a little space would change your day the most.",
        },
        {
          type: "text",
          text: "If somewhere isn't safe, like a blocked door or a stove with things on it, that comes first.",
        },
        {
          type: "pick",
          id: "room",
          startsWith: "firstRoom",
          savesTo: "profile.firstRoom",
          question: "Which room is it?",
          options: [
            { value: "kitchen", label: "Kitchen" },
            { value: "bedroom", label: "Bedroom" },
            { value: "bathroom", label: "Bathroom" },
            { value: "living", label: "Living room" },
            { value: "hall", label: "Hall or entry" },
            { value: "other", label: "Another room" },
            { value: "unsure", label: "I can't pick yet" },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F5", "F15"],
    },
    {
      id: "me-2-c7",
      kind: "insight",
      title: "One question about a room",
      spot: "kettle",
      blocks: [
        {
          type: "text",
          text: "Clearing asks one thing about a room: how well can you use it for what it's for?",
        },
        {
          type: "text",
          text: "It doesn't ask how the room looks, or how much is in it. If you can cook dinner in the kitchen, the kitchen is working, and the number of saucepans is your own affair.",
        },
      ],
      button: "Continue",
      evidence: ["F1", "F15", "F17"],
    },
    {
      id: "me-2-c8",
      kind: "practice",
      title: "Today",
      spot: "door",
      blocks: [
        {
          type: "text",
          text: "Open your rooms and say what your room is for, in plain words. “Sleep in the bed.” “Cook at the stove.” If the room isn't there yet, add it.",
        },
        { type: "text", text: "That's all for today. Nothing has to move." },
        { type: "tool", route: "/rooms", label: "Open my rooms" },
      ],
      button: "Finish",
      evidence: ["F5"],
    },
  ],
};
