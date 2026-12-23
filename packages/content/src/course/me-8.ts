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
      spot: "path",
      blocks: [
        {
          type: "text",
          text: "Today isn’t about letting go. It’s about being able to get out, cook, wash and sleep without getting hurt.",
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
      spot: "door",
      blocks: [
        {
          type: "text",
          text: "Walk it, or picture it. Then picture it in the dark, in a hurry. Look at the floor, the stairs, and whether the door opens all the way.",
        },
        {
          type: "pick",
          id: "way-out",
          question: "How is that path today?",
          options: [
            { value: "clear", label: "Clear", reply: "Good. That’s the most important one." },
            {
              value: "tight",
              label: "I can get through, but it’s tight",
              reply: "Pick the narrowest spot. Making that one wider is a good first job.",
            },
            {
              value: "blocked",
              label: "Blocked somewhere",
              reply:
                "Thank you for saying so. That spot comes before anything else in Clearing. Moving things to one side is enough for now, and Help lists who to call if you can’t do it alone.",
            },
            {
              value: "private",
              label: "I’d rather not say",
              reply: "That’s fine. You know the answer, and that’s the part that matters.",
            },
          ],
        },
        { type: "tool", route: "/help", label: "Open Help" },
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
      kind: "howTo",
      title: "Press the button",
      spot: "lamp",
      blocks: [
        {
          type: "text",
          text: "Press the test button on your smoke alarm. If you can’t reach it, use a broom handle and keep your feet on the floor. If it’s silent, it may need a new battery.",
        },
        {
          type: "text",
          text: "In many towns the fire department or the Red Cross will put one up for free if you ask. If you’d rather not have strangers in, ask someone you know to help you with a new one.",
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c5",
      kind: "practice",
      title: "Cook, wash, sleep",
      spot: "bed",
      blocks: [
        {
          type: "pick",
          id: "working",
          question: "Which of these can you do at home today? Pick any that are true.",
          many: true,
          options: [
            { value: "cook", label: "Make a hot meal" },
            { value: "sink", label: "Wash at a sink" },
            { value: "bathe", label: "Use the shower or bath" },
            { value: "toilet", label: "Use the toilet" },
            { value: "bed", label: "Lie down in my bed" },
          ],
          reply:
            "Anything you left out is a good place to start, one thing at a time. If it’s broken, or you can’t get to it, Help says who to call.",
        },
        { type: "tool", route: "/help", label: "Open Help" },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c6",
      kind: "insight",
      title: "What progress can look like",
      spot: "box",
      blocks: [
        {
          type: "example",
          title: "Someone like Frank, 68",
          text: "He moved eleven boxes out of the hallway and into the spare room, which is now fuller than it has ever been. He didn’t open one of them. He can walk to the front door without turning sideways.",
        },
        {
          type: "text",
          text: "That’s a real change, and a good week’s work. The spare room will still be there.",
        },
      ],
      button: "Continue",
      evidence: ["F15"],
    },
    {
      id: "me-8-c7",
      kind: "insight",
      title: "When it’s more than you can fix",
      spot: "phone",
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
          text: "Go through the safety list. It takes a few minutes, and “I’m not sure” is one of the answers.",
        },
        {
          type: "text",
          text: "Then do one small thing: move whatever is nearest to the stove, or the first thing you’d trip on in the dark.",
        },
        { type: "tool", route: "/safety", label: "Open the safety list" },
      ],
      button: "Finish",
      evidence: ["F15"],
    },
  ],
};
