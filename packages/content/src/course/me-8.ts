import type { CourseDay } from "./types";

export const me8: CourseDay = {
  id: "me-8",
  audience: "me",
  number: 8,
  title: "Safe at home",
  summary: "Find the one or two things that would make home safer.",
  minutes: 6,
  closing: "You know where to look first: the way out, the stove, the heaters and the alarm.",
  required: false,
  habit: "safe",
  cards: [
    {
      id: "me-8-c1",
      kind: "insight",
      title: "Nothing has to leave today",
      spot: "alarm",
      blocks: [
        {
          type: "text",
          text: "Today is about being able to get out, cook, wash and sleep without getting hurt.",
        },
        {
          type: "text",
          text: "Moving a box two feet to the left counts. Safer is progress, even if every single thing is still in the house tonight.",
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c2",
      kind: "practice",
      title: "From your bed to the front door",
      spot: "hall",
      blocks: [
        {
          type: "text",
          text: "Walk it, or picture it. Then picture it in the dark, in a hurry. Look at the floor, the stairs, and whether the door opens all the way.",
        },
        {
          type: "pick",
          id: "way-out",
          savesTo: "safety.paths",
          question: "How is that path today?",
          last: {
            clear: "Last time you said it was clear. And today?",
            tight: "Last time you said it was tight. And today?",
            blocked: "Last time you said it was blocked somewhere. And today?",
            "": "Last time you weren’t sure about it. And today?",
          },
          options: [
            { value: "clear", label: "Clear", reply: "Good. That’s the most important one." },
            {
              value: "tight",
              label: "I can get through, but it’s tight",
              reply:
                "Pick the narrowest spot. Making that one wider is a good first job. It’s on your safety list, with small steps.",
            },
            {
              value: "blocked",
              label: "Blocked somewhere",
              reply:
                "Thank you for saying so. That spot comes first, and it’s on your safety list now, with first steps. Moving things to one side is enough. Help says who to call if you can’t do it alone.",
            },
            {
              value: "private",
              label: "I’d rather not say",
              reply: "That’s fine.",
            },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    // Three feet from the stove and heaters: usfa.fema.gov "Hoarding and Fire Safety". The wall outlet:
    // mass.gov "Space Heater Safety". Oxygen: usfa.fema.gov, home oxygen fire safety. All read 2026-12-23.
    {
      id: "me-8-c3",
      kind: "howTo",
      title: "Anything that gets hot",
      spot: "kettle",
      blocks: [
        {
          type: "items",
          items: [
            "The stove: nothing on it, and nothing that could burn within three feet, even when it’s off.",
            "Heaters: the same three feet, about one big step. Plug them straight into the wall.",
            "Medical oxygen: five feet from any heat or flame. No smoking near it.",
            "Cords and outlets: nothing piled on top.",
          ],
        },
        {
          type: "text",
          text: "If the stove has turned into a shelf, start there. Burners off and cool, then everything into a box.",
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    // The test button and free alarms: redcross.org "Sound the Alarm", read 2026-12-23. Free visits
    // depend on where you live, so the card says "many towns".
    {
      id: "me-8-c4",
      kind: "practice",
      title: "Press the button",
      spot: "nightLight",
      blocks: [
        {
          type: "text",
          text: "An alarm can wake you while there is still time to get out. Press the test button on each smoke alarm.",
        },
        {
          type: "pick",
          id: "alarm",
          savesTo: "safety.alarms",
          question: "What happens?",
          last: {
            work: "Last time you said they all beep. And today?",
            silent: "Last time you said one was silent, or missing. And today?",
            reach: "Last time you couldn’t reach it. And today?",
            "": "Last time you weren’t sure. And today?",
          },
          options: [
            { value: "work", label: "They all beep", reply: "Good. Once a month is enough." },
            {
              value: "silent",
              label: "One is silent, or I don’t have one",
              reply:
                "It may need a new battery, or a new alarm. In many towns the fire department or the Red Cross will put one up for free. If you’d rather not have strangers in, ask someone you know.",
            },
            {
              value: "reach",
              label: "I can’t reach it",
              reply:
                "Try a broom handle, and keep your feet on the floor. Or ask someone. Please don’t climb.",
            },
            {
              value: "later",
              label: "I’ll try it later",
              reply: "That’s fine. Your safety list asks about it too.",
            },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c6",
      kind: "insight",
      goesWith: "quiet",
      title: "What progress can look like",
      spot: "cupboard",
      blocks: [
        {
          type: "example",
          title: "Someone like Frank, 68",
          text: "He lives alone, and nobody sleeps in his spare room. He moved eleven boxes out of the hallway and into it, and it’s now fuller than it has ever been. He didn’t open one of them. He can walk to the front door without turning sideways.",
        },
        {
          type: "text",
          text: "That’s a good week’s work.",
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c7",
      kind: "insight",
      title: "When it’s more than you can fix",
      spot: "call",
      blocks: [
        {
          type: "key",
          text: "If you smell gas or see smoke, get out first. Then call 911, or your local emergency number.",
        },
        {
          type: "text",
          text: "No heat, no water, a toilet that won’t work, a door you can’t get to, a letter about losing your home. Any of these is a reason to call someone, even if the place isn’t how you’d like it seen.",
        },
        { type: "text", text: "Help says who to try, and what you could say." },
        { type: "tool", route: "/help", label: "Open Help" },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c8",
      kind: "practice",
      title: "Today",
      spot: "path",
      blocks: [
        {
          type: "text",
          unless: ["safetyDone", "safetyOpen"],
          text: "Go through your safety list. It takes a few minutes, and “I’m not sure” is one of the answers.",
        },
        {
          type: "text",
          when: "safetyDone",
          unless: "safetyOpen",
          text: "You’ve been through your safety list, and nothing on it needs fixing right now.",
        },
        { type: "told", when: "safetyOpen", what: "safety" },
        {
          type: "text",
          unless: "safetyOpen",
          text: "One small thing is enough for today: move whatever is nearest to the stove, or the first thing you’d trip on in the dark. Ask first about anything that isn’t yours.",
        },
        { type: "tool", route: "/safety", label: "Open your safety list" },
      ],
      button: "Done",
      evidence: ["F15"],
    },
  ],
};
