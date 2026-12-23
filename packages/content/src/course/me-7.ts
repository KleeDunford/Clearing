import type { CourseDay } from "./types";

export const me7: CourseDay = {
  id: "me-7",
  audience: "me",
  number: 7,
  title: "A home for what stays",
  summary: "Give the things you use a place you can find again.",
  minutes: 6,
  closing: "This one was for the things you’re keeping. One group and one spot is plenty to try.",
  required: false,
  habit: "place",
  cards: [
    {
      id: "me-7-c1",
      kind: "insight",
      title: "This one is about keeping",
      spot: "shelf",
      blocks: [
        {
          type: "text",
          text: "Plenty of your things are staying. Today is for those.",
        },
        {
          type: "text",
          text: "Grouping things and planning where they go is a skill. It’s a tricky one for many people who struggle with letting go, and practice can help. It may also save you from buying a third pair of scissors because the other two are in hiding.",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F10", "F14"],
    },
    {
      id: "me-7-c2",
      kind: "practice",
      title: "Another person’s counter",
      spot: "kettle",
      blocks: [
        {
          type: "sortGame",
          id: "counter",
          prompt:
            "This counter belongs to someone like Priya, 38, who works nights. For each thing, tap the group you’d put it with. If you’d do it differently from us, that’s fine.",
          piles: ["Papers", "Kitchen", "Bathroom", "Out the door"],
          things: [
            { name: "Electric bill", note: "We’d put it with the papers, near the top." },
            { name: "Can opener", note: "We’d put it in the kitchen, near the cans." },
            { name: "Toothpaste", note: "It wandered off. Things do." },
            {
              name: "A library book",
              note: "Things that need to go somewhere can wait together by the door.",
            },
            {
              name: "Work badge",
              note: "She needs it on the way out, so it could live there.",
            },
            {
              name: "Phone charger",
              note: "It doesn’t fit a group. Put it wherever she charges the phone.",
            },
          ],
          done: "Four groups were enough. The charger didn’t fit, so it goes where it gets used. You can do that with anything awkward.",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F14"],
    },
    {
      id: "me-7-c3",
      kind: "insight",
      title: "A few big groups",
      spot: "cupboard",
      blocks: [
        {
          type: "text",
          text: "Deciding where each single thing goes is tiring. Deciding once for a whole group is lighter. All the tape goes here. All the medicine goes there.",
        },
        {
          type: "text",
          text: "A handful of groups is plenty for a room. Once there’s a label for rubber bands and another for small rubber bands, it’s time for a cup of tea.",
        },
      ],
      button: "Continue",
      evidence: ["F8"],
    },
    {
      id: "me-7-c4",
      kind: "practice",
      title: "Picking the spot",
      spot: "coat",
      blocks: [
        { type: "text", text: "A good spot tends to be:" },
        {
          type: "items",
          items: [
            "near where you use it",
            "easy to put back with one hand",
            "so plain you could tell someone over the phone where to look",
          ],
        },
        {
          type: "write",
          id: "often-lost",
          label: "What do you hunt for most often, and where could it live?",
          placeholder: "Keys. The hook by the door.",
        },
      ],
      button: "Continue",
      evidence: ["F8"],
    },
    {
      id: "me-7-c5",
      kind: "howTo",
      title: "Let the shelf decide how many",
      spot: "cup",
      blocks: [
        {
          type: "text",
          text: "How many mugs is too many? Nobody can answer that. A shelf can. Pick the space first, and keep what fits in it, starting with your favorites.",
        },
        {
          type: "example",
          title: "Someone like Nadine, 58",
          text: "She gave her yarn one cupboard. It holds most of it. The rest is in a box with a date on it. She’s already been back for the green.",
        },
      ],
      button: "Continue",
      evidence: ["F8", "F16"],
    },
    {
      id: "me-7-c6",
      kind: "howTo",
      title: "Paper",
      spot: "desk",
      blocks: [
        { type: "text", text: "Paper keeps coming, so give it three trays and one day a week." },
        {
          type: "items",
          items: [
            "To do: bills, forms, anything waiting on you.",
            "To keep: papers you may have to show someone one day.",
            "To go: read, and finished with.",
          ],
        },
        {
          type: "text",
          text: "On your day, go through the first tray and empty the last one. If you can’t tell whether a paper matters, keep it until you can ask someone.",
        },
      ],
      button: "Continue",
      evidence: ["F8"],
    },
    {
      id: "me-7-c7",
      kind: "practice",
      title: "Today",
      spot: "drawer",
      blocks: [
        {
          type: "text",
          text: "Pick one small group you use every day: keys and wallet, coffee things, medicines. Choose one spot and put them there tonight. If they’ve wandered by the weekend, try a different spot.",
        },
        { type: "wrote", answer: "often-lost", before: "You wrote:", after: "It could be that." },
        {
          type: "text",
          text: "If children live with you or visit, medicines need a spot they can’t reach or see.",
        },
        {
          type: "text",
          text: "If it’s in a room you’re working on, you can write it there as a step.",
        },
        { type: "tool", when: "room", route: "/room/mine", label: "Open my room" },
        { type: "tool", unless: "room", route: "/rooms", label: "Open my rooms" },
      ],
      button: "Finish",
      evidence: ["F8"],
    },
  ],
};
