import { roomWords } from "../rooms";
import type { CourseDay } from "./types";

/** On the second list, and answered on the next card. */
const UPSETTING = "Sorting upsets me";
const WORN_OUT = "I’m worn out";
const MIGHT_NEED = "I might need these things";
const TOLD = "I’m tired of being told";

export const me2: CourseDay = {
  id: "me-2",
  audience: "me",
  number: 2,
  title: "What the room is for",
  summary: "Say what you’d like a room for.",
  minutes: 4,
  closing: "You started with what you want the room for.",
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
          text: "Most advice starts with the things. This starts with you, and what you’d like to be able to do at home.",
        },
        {
          type: "text",
          text: "It doesn’t have to be grand. Making soup. Fixing a chair at your own bench. Answering the door without a plan.",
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
          text: "Picture a morning some way off. One room at home works the way you’d like. You’re in it, and nothing special is going on.",
        },
        {
          type: "write",
          id: "why",
          label: "What would you like to be doing in there?",
          again: "You’ve said what you’d like. Still this one?",
          help: "Clearing can show you this while you decide about a thing.",
          ideas: [
            "Have coffee at the table",
            "Cook something at the stove",
            "Sit by the window",
            "Work at my own bench",
          ],
          savesTo: "profile.why",
        },
      ],
      button: "Continue",
      evidence: ["F5"],
    },
    {
      id: "me-2-c3",
      kind: "insight",
      goesWith: "quiet",
      title: "Of two minds",
      spot: "scales",
      blocks: [
        {
          type: "text",
          text: "You can want the room and want to keep the things, and mean both. That’s very common.",
        },
        {
          type: "example",
          title: "Someone like Dale, 49",
          text: "He’d like to work at his own bench again. It’s under parts for things he means to fix. Some weeks the bench wins. Some weeks the parts do. He hasn’t settled it yet.",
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
          text: "The second list is as real as the first, and nobody is going to argue with it.",
        },
        {
          type: "twoSides",
          id: "both-sides",
          left: "Reasons to make more room",
          right: "Reasons to leave things as they are",
          ideas: {
            left: [
              "I’d like to use the room again",
              "I’d like to have someone over",
              "I’m tired of looking for things",
            ],
            right: [UPSETTING, WORN_OUT, MIGHT_NEED, TOLD],
          },
        },
      ],
      button: "Continue",
      evidence: ["F5", "F10"],
    },
    {
      id: "me-2-c5",
      kind: "insight",
      needs: { id: "both-sides" },
      title: "What the second list tells you",
      spot: "path",
      blocks: [
        {
          type: "text",
          text: "Your reasons for leaving things as they are show you what to look after as you go.",
        },
        {
          type: "replies",
          answer: "both-sides",
          to: [
            {
              line: UPSETTING,
              reply: "Start with things you have no feelings about, a few minutes at a time.",
            },
            {
              line: WORN_OUT,
              reply:
                "Then small is the right size. Some days that’s the look-back, and nothing else.",
            },
            {
              line: MIGHT_NEED,
              reply:
                "Nothing has to leave on a guess. What you’re not sure about can go in a box with a date on it.",
            },
            { line: TOLD, reply: "Fair enough. Nobody here is going to tell you." },
          ],
          own: "You know it better than we do. Go at the speed it allows.",
        },
      ],
      button: "Continue",
      evidence: ["F5", "F6", "F8", "F17"],
    },
    {
      id: "me-2-c6",
      kind: "practice",
      title: "The room that matters most",
      blocks: [
        {
          type: "text",
          text: "Think of the room where a small change would help your day the most.",
        },
        {
          type: "text",
          text: "If somewhere isn’t safe, like a blocked door or a stove with things on it, that comes first.",
        },
        {
          type: "pick",
          id: "room",
          savesTo: "profile.firstRoom",
          question: "Which room is it?",
          again: "You’ve picked a room to start with. Still this one?",
          options: [
            ...Object.entries(roomWords.kinds).map(([value, { name }]) => ({ value, label: name })),
            { value: "unsure", label: "I can’t pick yet" },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F5", "F15"],
    },
    {
      id: "me-2-c8",
      kind: "practice",
      title: "What yours is for",
      spot: "seedling",
      blocks: [
        {
          type: "text",
          text: "If you can cook dinner in the kitchen, the kitchen is working, and the number of saucepans is your own affair.",
        },
        {
          type: "write",
          when: "room",
          id: "purpose",
          label: "What would you like to do in there?",
          again: "You’ve said what it’s for. Still this one?",
          savesTo: "room.purpose",
        },
        {
          type: "text",
          unless: "room",
          text: "When you know which room it is, add it and say what it’s for.",
        },
        { type: "tool", when: "room", route: "/room/mine", label: "Open my room" },
        { type: "tool", unless: "room", route: "/room/new", label: "Add a room" },
      ],
      button: "Done",
      evidence: ["F5", "F15", "F17"],
    },
  ],
};
