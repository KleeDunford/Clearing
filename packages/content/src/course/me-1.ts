import type { CourseDay } from "./types";

export const me1: CourseDay = {
  id: "me-1",
  audience: "me",
  number: 1,
  title: "Looking back each evening",
  summary: "Look back on your day in about two minutes.",
  minutes: 4,
  closing: "You know what the look-back asks now. A quiet day takes one tap.",
  required: true,
  habit: "reflect",
  cards: [
    {
      id: "me-1-c1",
      kind: "insight",
      title: "What to expect",
      spot: "path",
      blocks: [
        {
          type: "text",
          text: "Clearing is for getting room back, a little at a time, for the life you want at home. An empty house is not the goal. You’d have nowhere to sit.",
        },
        {
          type: "text",
          text: "It goes slowly for most people. Letting go often gets easier before the rooms look any different.",
        },
        {
          type: "text",
          text: "Today has one idea in it: looking back at your day, in the evening. You can stop on any card and pick it up later.",
        },
      ],
      button: "Start",
      evidence: ["F3", "F9"],
    },
    {
      id: "me-1-c2",
      kind: "insight",
      title: "You decide, every time",
      spot: "hands",
      blocks: [
        {
          type: "text",
          text: "Nothing here gets decided for you. You say what stays, what goes, and what you’d rather not think about today.",
        },
        {
          type: "text",
          text: "You can keep anything. You can skip any question. If other people have made these decisions for you before, you’ll know why we’re putting this near the front.",
        },
      ],
      button: "Continue",
      evidence: ["F17"],
    },
    {
      id: "me-1-c3",
      kind: "insight",
      title: "When something comes in",
      spot: "bag",
      blocks: [
        {
          type: "text",
          text: "Some days a thing will come home that you meant to leave behind. That’s a normal part of this, so expect it now and then.",
        },
        {
          type: "text",
          text: "People may call that a slip. Here it’s information about your day, and all it needs is writing down. You don’t have to explain it, or make up for it tomorrow.",
        },
        { type: "key", text: "Something came in. You wrote it down. That’s the habit." },
      ],
      button: "Continue",
      evidence: ["F9", "F10"],
    },
    {
      id: "me-1-c4",
      kind: "howTo",
      title: "What the look-back asks",
      spot: "notebook",
      blocks: [
        {
          type: "items",
          items: [
            "What came in today? Bought, free, a gift, or found.",
            "What went out?",
            "How did the day feel?",
          ],
        },
        {
          type: "text",
          text: "Often the answer is “nothing”. That takes one tap, and it’s a full look-back. Groceries and other things that get used up can be left out.",
        },
        {
          type: "text",
          text: "There are one or two more questions. You can skip any of them. What you write stays on this device unless you back it up or share it.",
        },
      ],
      button: "Continue",
      evidence: ["F4"],
    },
    {
      id: "me-1-c5",
      kind: "practice",
      title: "Try it on yesterday",
      spot: "calendar",
      blocks: [
        { type: "text", text: "This is for practice. It won’t go in your look-backs." },
        {
          type: "pick",
          id: "yesterday-in",
          question: "What came in yesterday? Pick any that fit.",
          many: true,
          options: [
            { value: "bought", label: "Bought" },
            { value: "free", label: "Free" },
            { value: "gift", label: "A gift" },
            { value: "found", label: "Found" },
            { value: "nothing", label: "Nothing", alone: true },
            { value: "forgot", label: "I can’t remember", alone: true },
          ],
        },
        {
          type: "pick",
          id: "yesterday-day",
          question: "And how did the day feel?",
          options: [
            { value: "hard", label: "Hard" },
            { value: "mixed", label: "Some of each" },
            { value: "good", label: "Good" },
          ],
          reply: "That’s most of a look-back. Whatever you picked was a fine answer.",
        },
      ],
      button: "Continue",
    },
    {
      id: "me-1-c6",
      kind: "insight",
      title: "The spring in the clearing",
      spot: "spring",
      blocks: [
        {
          type: "text",
          text: "The app has its own small clearing in the woods, with a spring of water. When you look back on your day, the spring fills, and a visitor comes by to drink. It’s there to be pleasant. You can leave it alone if you’d rather.",
        },
        {
          type: "text",
          text: "A hard day fills it the same as an easy one. If you’re away for a while, nothing is lost. Your next look-back fills it again.",
        },
      ],
      button: "Continue",
      evidence: ["F6", "F9", "F19", "F23"],
    },
    {
      id: "me-1-c7",
      kind: "practice",
      title: "Tonight",
      spot: "lamp",
      blocks: [
        {
          type: "text",
          when: "reminder",
          text: "You’ve asked Clearing to remind you in the evening, so that part is taken care of.",
        },
        {
          type: "pick",
          unless: "reminder",
          id: "when",
          savesTo: "reminder.time",
          question: "When could you look back tonight?",
          options: [
            { value: "dinner", label: "After dinner" },
            { value: "tv", label: "When the TV goes off" },
            { value: "bed", label: "In bed" },
            { value: "see", label: "I’ll see how it goes" },
          ],
          reply: "Good. If tonight gets away from you, you can still fill it in tomorrow.",
        },
        {
          type: "text",
          text: "If it’s already evening, you can do it now. Two minutes is plenty, and you can leave out whatever you like.",
        },
        { type: "tool", route: "/reflect/today", label: "Look back on today" },
      ],
      button: "Finish",
      evidence: ["F6"],
    },
  ],
};
