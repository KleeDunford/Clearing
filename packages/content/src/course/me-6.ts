import type { CourseDay } from "./types";

export const me6: CourseDay = {
  id: "me-6",
  audience: "me",
  number: 6,
  title: "Thinking it through",
  summary: "Look again at the thought that keeps a thing where it is.",
  minutes: 6,
  closing:
    "You have a few new ways to look at a thought that has you stuck. None of them decides for you.",
  required: false,
  habit: null,
  cards: [
    {
      id: "me-6-c1",
      kind: "insight",
      title: "It might be a guess",
      spot: "calendar",
      blocks: [
        {
          type: "text",
          text: "“I’ll need this the day after I let it go.” It feels like a fact, because it turns up in your own voice.",
        },
        {
          type: "text",
          text: "It’s a guess about the future, and it could be right. You don’t have to argue with it. Noticing that it’s a guess is a good place to start.",
        },
        { type: "text", text: "Here are a few that come up often. Some will be yours." },
      ],
      button: "Continue",
      evidence: ["F7", "F10", "F22"],
    },
    {
      id: "me-6-c2",
      kind: "practice",
      title: "“I might need it one day”",
      spot: "toolbox",
      blocks: [
        {
          type: "pick",
          id: "the-day",
          question: "Think of one thing you’re keeping for that day. Has the day come?",
          options: [
            {
              value: "often",
              label: "Yes, more than once",
              reply: "Then it’s earning its place, and you can stop wondering about it.",
            },
            {
              value: "once",
              label: "Once",
              reply:
                "Once counts for something. Is that worth the spot it takes up? You’re the one who knows.",
            },
            {
              value: "notYet",
              label: "Not so far",
              reply:
                "It still might. Suppose it did, and the thing was gone. What would you use? Could you borrow one?",
            },
            {
              value: "forgot",
              label: "I’d forgotten I had it",
              reply: "Then you’ve been getting by without it, which is worth knowing.",
            },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F7", "F16"],
    },
    {
      id: "me-6-c3",
      kind: "howTo",
      title: "“I’ll forget if it goes”",
      spot: "photo",
      blocks: [
        {
          type: "text",
          text: "A thing can bring someone right back into the room. It can’t do that from the bottom of a box.",
        },
        {
          type: "text",
          text: "Try a photo and one sentence. “Dad’s blue bowl. He made terrible pancakes in it.” Your notebook in Clearing has a place for both.",
        },
        {
          type: "text",
          text: "Then see if you still want the thing as well. Keeping it and the photo is fine.",
        },
        { type: "tool", route: "/notebook", label: "Open my notebook" },
      ],
      button: "Continue",
      evidence: ["F7"],
    },
    {
      id: "me-6-c4",
      kind: "insight",
      title: "“It would be a waste”",
      spot: "thread",
      blocks: [
        {
          type: "text",
          text: "Not wanting to waste things is a good way to be. It’s worth asking what the waste is, though.",
        },
        {
          type: "text",
          text: "A good coat that nobody has worn in nine years isn’t keeping anyone warm. It could be, if you wanted that. And a coat that’s worn through has already done its job. You didn’t waste it.",
        },
      ],
      button: "Continue",
      evidence: ["F7"],
    },
    {
      id: "me-6-c5",
      kind: "insight",
      title: "“All of it, or why bother”",
      spot: "seedling",
      blocks: [
        {
          type: "text",
          text: "If you can’t do the whole room, it can seem pointless to start. But a foot of clear counter is enough to make a sandwich on.",
        },
        {
          type: "text",
          text: "It works the other way too. “If I let one go, I’ll have to let them all go.” That’s a lot to hang on one coffee mug. You’d be deciding about the mug. The next thing gets its own decision, on another day if you like.",
        },
      ],
      button: "Continue",
      evidence: ["F7", "F15"],
    },
    {
      id: "me-6-c6",
      kind: "practice",
      title: "Both sides of one thing",
      spot: "scales",
      blocks: [
        {
          type: "text",
          text: "Pick one real thing you can see from where you’re sitting. Write what’s good about each choice.",
        },
        {
          type: "twoSides",
          id: "one-thing",
          left: "If I keep it",
          right: "If I let it go",
          help: "You don’t have to decide at the end.",
        },
      ],
      button: "Continue",
      evidence: ["F7", "F10"],
    },
    {
      id: "me-6-c7",
      kind: "practice",
      title: "Say it your way",
      spot: "page",
      blocks: [
        {
          type: "text",
          text: "The thought that helps you most may be one of your own. If one came to you today, write it down in your own words.",
        },
        {
          type: "write",
          id: "own-thought",
          label: "A thought that helps me",
          again: "You wrote this one. Does it still help?",
          help: "Clearing keeps it with the others, so you can find it when you’re stuck.",
          placeholder: "I can miss it and still like having the shelf.",
          savesTo: "ownWords.reframe",
        },
      ],
      button: "Continue",
      evidence: ["F7", "F10"],
    },
    {
      id: "me-6-c8",
      kind: "practice",
      title: "Today",
      spot: "notebook",
      blocks: [
        {
          type: "text",
          text: "Clearing has more thoughts like these, sorted by what makes a thing hard to let go. It may feel like part of you, or hold a memory. You may want the choice to be yours, or hate to see it wasted.",
        },
        {
          type: "text",
          text: "Pick one thing you’ve been stuck on and find a thought that fits. You don’t have to agree with it.",
        },
        { type: "tool", route: "/reframes", label: "Find a thought that fits" },
      ],
      button: "Finish",
      evidence: ["F7"],
    },
  ],
};
