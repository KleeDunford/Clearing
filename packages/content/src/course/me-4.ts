import type { CardBlock, CourseDay } from "./types";

const FADES = "It may nag at you for a while. For many people that fades.";

/** A thing that tempts them, and the three choices of "Something is tempting me". */
const choice = (
  id: string,
  [leave, wait, get]: [leave: string, wait: string, get: string],
  online = false,
): CardBlock => ({
  type: "pick",
  id,
  question: "What would you do?",
  options: [
    { value: "leave", label: online ? "Don’t buy it" : "Leave it", reply: leave },
    { value: "wait", label: "Wait", reply: wait },
    { value: "take", label: online ? "Buy it" : "Get it", reply: get },
  ],
});

/**
 * One lesson with a middle that differs: after the first card come two for each way things reach
 * them, for the first two they pick. For nobody who buys is it about a curb or a parking lot.
 */
export const me4: CourseDay = {
  id: "me-4",
  audience: "me",
  number: 4,
  title: "Bringing less in",
  summary: "What to ask yourself when something tempts you.",
  minutes: 5,
  closing: "You have a few questions to ask the next thing that tempts you.",
  required: false,
  habit: "pause",
  cards: [
    {
      id: "me-4-c1",
      kind: "practice",
      title: "How things reach you",
      spot: "bag",
      blocks: [
        {
          type: "text",
          text: "Something new can be hard to pass up. What helps depends on how it gets to you.",
        },
        {
          type: "pick",
          id: "routes",
          question: "How do most things get into your home? Pick any that fit.",
          again: "You’ve said how things mostly get in. Is that still right?",
          many: true,
          savesTo: "profile.acquires",
          options: [
            { value: "bought", label: "I buy them" },
            { value: "free", label: "They’re free" },
            { value: "gift", label: "People give them to me" },
            { value: "found", label: "I find them" },
          ],
        },
      ],
      button: "Continue",
      evidence: ["F4"],
    },

    /* I buy them */
    {
      id: "me-4-c2",
      kind: "practice",
      needs: { id: "routes", value: "bought" },
      title: "Eleven at night",
      spot: "priceTag",
      blocks: [
        {
          type: "text",
          text: "There’s a lamp in your cart. The page says the sale ends at midnight. You like it.",
        },
        choice(
          "cart",
          [
            FADES,
            "The cart can keep it until morning. “Ends at midnight” is there to hurry you, and there is nearly always another sale.",
            "Then it’s yours. Look up the last day to send it back, in case it looks different in the morning.",
          ],
          true,
        ),
      ],
      button: "Continue",
      evidence: ["F4", "F10", "F16"],
    },
    {
      id: "me-4-c3",
      kind: "howTo",
      needs: { id: "routes", value: "bought" },
      title: "The parcel on the chair",
      spot: "door",
      blocks: [
        {
          type: "example",
          title: "Someone like Jess, 29",
          text: "Three parcels came on Monday. She had forgotten one of them: a lamp, bought in bed after a late shift. It was a nice lamp. She sent it back, and got her chair back.",
        },
        {
          type: "items",
          items: [
            "Leave things in the cart until morning.",
            "Take your card out of the saved ones. Buying then takes a walk to your wallet.",
            "When a parcel comes, find the last day to return it.",
          ],
        },
      ],
      button: "Continue",
      evidence: ["F4", "F10"],
    },

    /* They're free */
    {
      id: "me-4-c10",
      kind: "insight",
      needs: { id: "routes", value: "free" },
      title: "No price on it",
      spot: "hall",
      blocks: [
        {
          type: "text",
          text: "A lot arrives with no price on it: a box on the curb, a giveaway table, a cousin who’s moving.",
        },
        {
          type: "text",
          text: "Many people who find letting go hard also find it hard to walk past something good. A free chair takes up as much floor as one you paid for.",
        },
      ],
      button: "Continue",
      evidence: ["F4"],
    },
    {
      id: "me-4-c7",
      kind: "practice",
      needs: { id: "routes", value: "free" },
      title: "The lamp on the curb",
      spot: "scales",
      blocks: [
        {
          type: "text",
          text: "You’re walking home. There’s a lamp on the curb with a sign that says Free. The shade is torn. You like it.",
        },
        choice("lamp", [
          FADES,
          "If it’s still there tomorrow and you can name a spot for it, you can decide then. If it’s gone, someone has a lamp.",
          "Then it’s yours. Write it down tonight, and say where it lives now.",
        ]),
      ],
      button: "Continue",
      evidence: ["F10", "F16"],
    },

    /* People give them to me */
    {
      id: "me-4-c11",
      kind: "howTo",
      needs: { id: "routes", value: "gift" },
      title: "Thank you, and no",
      spot: "chairs",
      blocks: [
        {
          type: "text",
          text: "It’s harder to say no to a person than to a thing. You can be glad they thought of you and still not have the room.",
        },
        {
          type: "items",
          items: [
            "“It’s lovely. I don’t have a spot for it.”",
            "“Could you hold on to it until I’ve made room?”",
            "“No more things, please. Come for coffee.”",
          ],
        },
        {
          type: "text",
          text: "And what they’ve given you is yours. You can give it away.",
        },
      ],
      button: "Continue",
      evidence: ["F4", "F7"],
    },
    {
      id: "me-4-c12",
      kind: "practice",
      needs: { id: "routes", value: "gift" },
      title: "Your aunt’s teapot",
      spot: "kettle",
      blocks: [
        {
          type: "text",
          text: "Your aunt is moving. She’d love you to have her big teapot. Your cupboard is full, and she’s holding it out to you.",
        },
        choice("teapot", [
          "She may be sorry for a minute. “It’s lovely, and I don’t have the room” is a whole answer.",
          "“Can I tell you on Sunday?” is a fair thing to ask. By then you’ll know if there’s a shelf for it.",
          "Then it’s yours. Write it down tonight, and say where it lives now.",
        ]),
      ],
      button: "Continue",
      evidence: ["F10", "F16"],
    },

    /* I find them */
    {
      id: "me-4-c13",
      kind: "insight",
      needs: { id: "routes", value: "found" },
      title: "A good eye",
      spot: "thread",
      blocks: [
        {
          type: "text",
          text: "Some people can spot a good thing from across the street. It’s a real talent, and it never takes a day off.",
        },
        {
          type: "text",
          text: "Leaving it there isn’t a waste. The next person with a good eye may be ten minutes behind you.",
        },
      ],
      button: "Continue",
      evidence: ["F4", "F7"],
    },
    {
      id: "me-4-c14",
      kind: "practice",
      needs: { id: "routes", value: "found" },
      title: "The chair by the dumpster",
      spot: "table",
      blocks: [
        {
          type: "text",
          text: "Someone has put out a wooden chair. One leg is loose. It’s a good chair, and you could fix it.",
        },
        choice("chair", [
          "You may think about it tonight. For many people that fades.",
          "Walk around the block first. If you still want it, say where it will stand before you pick it up.",
          "Then it’s yours. Write it down tonight, and pick a day to fix the leg.",
        ]),
      ],
      button: "Continue",
      evidence: ["F10", "F16"],
    },

    {
      id: "me-4-c5",
      kind: "howTo",
      goesWith: "cameIn",
      title: "Where will it live?",
      spot: "shelf",
      blocks: [
        {
          type: "text",
          text: "That’s the first thing to ask. “Somewhere” is easy to say before it’s home. Then the closet may be full, and the chair may have a job already.",
        },
        { type: "text", text: "If you have more time:" },
        {
          type: "items",
          items: [
            "Do I have something like it already?",
            "Will I use it in the next month?",
            "Could I get one later, if I needed to?",
          ],
        },
      ],
      button: "Continue",
      evidence: ["F4", "F16"],
    },
    {
      id: "me-4-c6",
      kind: "insight",
      goesWith: "tempted",
      title: "The pull often eases",
      spot: "wave",
      blocks: [
        {
          type: "text",
          text: "Wanting a thing can feel as if it will go on until you have it. For many people it comes down by itself, even when they do nothing about it. Some of it may hang around.",
        },
        {
          type: "text",
          text: "So give it some time. Walk around the block. Get a coffee. If you’re not sure, choose “Wait”, and Clearing asks you again another day.",
        },
      ],
      button: "Continue",
      evidence: ["F10", "F11"],
    },
    {
      id: "me-4-c8",
      kind: "howTo",
      goesWith: "tempted",
      title: "A practice trip",
      spot: "emptyBag",
      blocks: [
        {
          type: "text",
          text: "When you feel steady, go somewhere that tempts you a little, or open the page of a store. Look all you like. Come home with nothing. Feeling uncomfortable is part of it.",
        },
        {
          type: "example",
          title: "Someone like Denise, 58",
          text: "She tried it at the yarn store on her lunch break. The first time, she lasted four minutes and came out with something blue. She’s going back on Thursday.",
        },
      ],
      button: "Continue",
      evidence: ["F10"],
    },
    {
      id: "me-4-c9",
      kind: "practice",
      title: "Today",
      spot: "phone",
      blocks: [
        {
          type: "text",
          text: "Next time something tempts you, tap “Something is tempting me” on Today. It asks these questions with you, and it has the practice trip.",
        },
        {
          type: "text",
          text: "If nothing does today, try it on something you saw this week and are still thinking about.",
        },
        { type: "tool", route: "/pause", label: "Something is tempting me" },
      ],
      button: "Done",
      evidence: ["F16"],
    },
  ],
};
