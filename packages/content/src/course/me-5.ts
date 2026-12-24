import type { CourseDay } from "./types";

export const me5: CourseDay = {
  id: "me-5",
  audience: "me",
  number: 5,
  title: "Practicing letting go",
  summary: "Sort one small area for a few minutes.",
  minutes: 6,
  closing: "One small area and a short time is plenty.",
  required: false,
  habit: "sort",
  cards: [
    {
      id: "me-5-c1",
      kind: "insight",
      title: "Leave the hard box alone",
      spot: "drawer",
      blocks: [
        {
          type: "text",
          text: "You know the one. The photos, the letters, the things from someone you miss. It can wait a good while.",
        },
        {
          type: "text",
          text: "Letting go tends to get easier with practice. Start with something small and easy. An expired coupon is a good place to begin.",
        },
      ],
      button: "Continue",
      evidence: ["F9", "F10"],
    },
    {
      id: "me-5-c2",
      kind: "practice",
      title: "Another person’s drawer",
      spot: "kettle",
      blocks: [
        {
          type: "sortGame",
          id: "drawer",
          prompt:
            "This kitchen drawer belongs to someone like Curtis, 48, who’d like it to close. For each thing, tap the pile you’d put it in.",
          piles: ["Keep", "Let go", "Maybe"],
          things: [
            {
              name: "Scissors that cut",
              note: "That one may have been quick. It’s still a decision.",
            },
            {
              name: "Nine soy sauce packets",
              note: "He could keep two. It doesn’t have to be all or none.",
            },
            {
              name: "A key he doesn’t recognize",
              note: "Keys are good at this. “Maybe” is a real answer.",
            },
            {
              name: "A menu from a place that closed",
              note: "He liked that place. He may want a minute with it.",
            },
            {
              name: "A jar of odd screws",
              note: "One of them fits something. He’d have to know which, and where the jar was that day.",
            },
            {
              name: "His mother’s thimble",
              note: "Small things can be the heavy ones. This can wait for another day.",
            },
          ],
          done: "That was six decisions. Sorting at home is the same thing with your own drawer.",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F14"],
    },
    {
      id: "me-5-c3",
      kind: "insight",
      goesWith: "sorted",
      title: "It rises, and then it eases",
      spot: "wave",
      blocks: [
        {
          type: "text",
          text: "Letting something go can feel bad for a while. You may want to go straight back and fish it out.",
        },
        {
          type: "text",
          text: "If you let the feeling be there, it usually starts to ease by itself. Some of it may hang around.",
        },
        {
          type: "text",
          text: "If it’s too much, stop. You haven’t undone anything by stopping.",
        },
      ],
      button: "Continue",
      evidence: ["F11"],
    },
    {
      id: "me-5-c4",
      kind: "practice",
      title: "Guess first, then check",
      spot: "scales",
      blocks: [
        {
          type: "text",
          text: "Before you sort, Clearing asks how uncomfortable you think it will be. Afterward, it asks how it was. In time you’ll have your own answers.",
        },
        { type: "told", when: "guess", what: "guess" },
        {
          type: "rate",
          unless: "guess",
          id: "guess",
          question:
            "Think of one drawer or bag at home. How uncomfortable would ten minutes with it be?",
          low: "Not at all",
          high: "The most I can imagine",
        },
      ],
      button: "Continue",
      evidence: ["F11"],
    },
    {
      id: "me-5-c5",
      kind: "howTo",
      title: "How sorting goes",
      spot: "table",
      blocks: [
        {
          type: "items",
          numbered: true,
          items: [
            "Pick one small area. A bag, a shelf, half a table.",
            "Pick a short time. Ten minutes is plenty.",
            "Take one thing at a time: keep, let go, or maybe.",
            "Stop when the time is up, or before.",
          ],
        },
        {
          type: "text",
          text: "Stopping early counts the same. So does keeping every single thing.",
        },
        { type: "text", text: "Ask first about anything that isn’t yours." },
        {
          type: "text",
          text: "Leave needles, chemicals, guns and animal droppings alone. The sorting screen says what to do.",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F17"],
    },
    {
      id: "me-5-c6",
      kind: "howTo",
      goesWith: "sorted",
      title: "What to do with a maybe",
      spot: "box",
      blocks: [
        {
          type: "text",
          text: "When you can’t decide, put the thing in a real box. Write a date on it, and set it out of the way, clear of doors and heaters. We call that a Maybe box.",
        },
        {
          type: "text",
          text: "When the date comes, Clearing asks whether you needed anything from it.",
        },
      ],
      button: "Continue",
      evidence: ["F8"],
    },
    {
      id: "me-5-c7",
      kind: "practice",
      title: "How it leaves",
      spot: "door",
      blocks: [
        {
          type: "text",
          text: "Before you stop, decide how the things you’re letting go will leave, and when. The easy way is fine. Driving an hour to find a toaster the right home is a lot to ask of anyone, including the toaster.",
        },
        {
          type: "pick",
          id: "way-out",
          question: "Which way out is easiest for you this week?",
          options: [
            {
              value: "bin",
              label: "Trash or recycling at home",
              reply: "Then it can go with the next pickup.",
            },
            {
              value: "donate",
              label: "A place that takes donations",
              reply: "One bag is enough for a trip.",
            },
            {
              value: "giveTo",
              label: "Someone I know",
              reply: "Ask them first, and agree on a day.",
            },
            {
              value: "return",
              label: "Back to the store it came from",
              reply: "Look up the last day for that before you pack it.",
            },
            {
              value: "none",
              label: "I don’t have one yet",
              reply: "Then start with things that can go in the trash or recycling.",
            },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F8"],
    },
    {
      id: "me-5-c8",
      kind: "practice",
      title: "Today",
      spot: "seedling",
      blocks: [
        {
          type: "text",
          text: "One small area, for ten minutes. Pick easy things: expired food, old packaging, junk mail.",
        },
        {
          type: "text",
          text: "If you’re not up to it, pick the area and leave it at that.",
        },
        { type: "tool", route: "/sort", label: "Sort a small area" },
      ],
      button: "Done",
      evidence: ["F8", "F14"],
    },
  ],
};
