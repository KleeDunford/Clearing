import type { CourseDay } from "./types";

export const me10: CourseDay = {
  id: "me-10",
  audience: "me",
  number: 10,
  title: "Keeping it going",
  summary: "Know what to do when a bad week comes.",
  minutes: 6,
  closing:
    "You know what to do in a bad week: write it down, do one small thing, and leave the rest.",
  required: false,
  habit: null,
  cards: [
    {
      id: "me-10-c1",
      kind: "insight",
      title: "How it tends to go",
      spot: "path",
      blocks: [
        {
          type: "text",
          text: "Slowly. Better for a while, then worse, then better. Things that took years to come in don’t go out in a month.",
        },
        {
          type: "text",
          text: "Even with good help, most people get part of the way rather than all of it. Part of the way can mean a bed you sleep in and a table you eat at.",
        },
      ],
      button: "Continue",
      evidence: ["F3", "F9"],
    },
    {
      id: "me-10-c2",
      kind: "practice",
      title: "What you’ve written down",
      spot: "notebook",
      blocks: [
        {
          type: "text",
          text: "Patterns is made from what you’ve written down. It can show where things tempt you, how you were feeling, and what helped.",
        },
        {
          type: "pick",
          when: "places",
          id: "pattern-guess",
          question: "Where do you think things tempt you most?",
          tells: "places",
          options: [
            { value: "shop", label: "In stores" },
            { value: "online", label: "Online" },
            { value: "thrift", label: "At thrift stores and yard sales" },
            { value: "curbside", label: "At the curb, or a free table" },
            { value: "person", label: "When someone offers me something" },
            { value: "unsure", label: "No idea" },
          ],
        },
        { type: "told", when: "patterns", what: "patterns" },
        {
          type: "text",
          unless: ["places", "patterns"],
          text: "There isn’t enough there yet to say much, and that’s fine. It fills as you go.",
        },
        { type: "tool", route: "/patterns", label: "Open Patterns" },
      ],
      button: "Continue",
      evidence: ["F4", "F7"],
    },
    {
      id: "me-10-c3",
      kind: "howTo",
      title: "When a bad week comes",
      spot: "bag",
      blocks: [
        {
          type: "text",
          text: "One will. It may be a birthday, a bad back, or a very good yard sale. The bags in the hall afterward are bags. They don’t prove anything about you.",
        },
        {
          type: "items",
          numbered: true,
          items: [
            "Write down what came in, as well as you can remember.",
            "Do one small thing you know how to do.",
            "Leave the rest. You don’t have to catch up.",
          ],
        },
      ],
      button: "Continue",
      evidence: ["F6", "F9", "F10"],
    },
    {
      id: "me-10-c4",
      kind: "insight",
      title: "Starting again",
      spot: "seedling",
      blocks: [
        {
          type: "example",
          title: "Someone in his fifties",
          text: "Spring went well. Then his hours were cut, and for a month he came home with something in the truck most days. In June he opened his look-back, wrote “a lot”, and went to bed. He didn’t do anything else that week.",
        },
        {
          type: "text",
          text: "That was him starting again. It was two words long.",
        },
      ],
      button: "Continue",
      evidence: ["F6", "F9"],
    },
    {
      id: "me-10-c5",
      kind: "practice",
      title: "Your early signs",
      spot: "door",
      blocks: [
        {
          type: "pick",
          id: "early-signs",
          question: "When it starts to build up again, what do you notice first? Pick any.",
          many: true,
          options: [
            { value: "bags", label: "Bags stay packed where I put them down" },
            { value: "surface", label: "A table or a chair disappears" },
            { value: "visitors", label: "I put off people coming over" },
            { value: "mail", label: "The mail stays shut" },
            { value: "mood", label: "I feel low, or I stop sleeping" },
            { value: "other", label: "Something else" },
          ],
          reply:
            "When you notice it, that’s a good day for one small thing. You don’t have to wait until it’s bad. If it’s your mood or your sleep, tell your doctor too.",
        },
        { type: "tool", route: "/help", label: "Open Help" },
      ],
      button: "Continue",
      evidence: ["F6", "F10"],
    },
    {
      id: "me-10-c6",
      kind: "practice",
      title: "A rule of your own",
      spot: "page",
      blocks: [
        {
          type: "text",
          text: "Deciding can be tiring. A rule you made on a good day means one less decision on a bad one. Plain ones are easiest to keep.",
        },
        {
          type: "items",
          items: [
            "If I can’t say where it will live, it waits a day.",
            "The let-go pile leaves on Fridays.",
            "No yard sales when I’m hungry.",
          ],
        },
        {
          type: "write",
          id: "rule",
          label: "My rule",
          again: "This is your rule so far. Still this one?",
          help: "Clearing keeps it in your notebook. It’s yours, so you can bend it.",
          savesTo: "ownWords.rule",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F10"],
    },
    {
      id: "me-10-c7",
      kind: "insight",
      title: "Needing this less",
      spot: "cup",
      blocks: [
        {
          type: "text",
          text: "As your evenings settle into a habit, Clearing will offer to remind you less. One day you may notice you haven’t opened it in weeks, and the table is still clear. That’s what it’s for.",
        },
        {
          type: "text",
          text: "Everything will still be here if you want it again, for one evening or for a whole winter.",
        },
      ],
      button: "Continue",
      evidence: ["F3"],
    },
    {
      id: "me-10-c8",
      kind: "practice",
      title: "Today",
      spot: "calendar",
      blocks: [
        {
          type: "text",
          when: "checkDue",
          text: "Do the monthly check. It’s five short questions about how things have been. It isn’t a test, and it won’t put a label on you.",
        },
        {
          type: "text",
          when: "checkDue",
          text: "Clearing offers it about once a month, so you can see for yourself which way things are going.",
        },
        {
          type: "text",
          unless: "checkDue",
          text: "Look at your roadmap, and pick the habit you want to go on with. You can change the order, or leave it as it is.",
        },
        {
          type: "text",
          unless: "checkDue",
          text: "About once a month, Clearing offers five short questions, so you can see for yourself which way things are going.",
        },
        { type: "tool", when: "checkDue", route: "/check-in", label: "Start the monthly check" },
        { type: "tool", unless: "checkDue", route: "/roadmap", label: "Open my roadmap" },
      ],
      button: "Finish",
      evidence: ["F20"],
    },
  ],
};
