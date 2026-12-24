import type { VisitorWords } from "../types";

export const heron: VisitorWords = {
  name: "The heron",
  character: "Tall, gray, and in no hurry at all.",
  title: "A certain fish",
  story: [
    "I stand here. That’s most of it. I’m waiting for a certain fish, who is large, and who has been rude to me for nine years.",
    "Things come down the water. Today it was a leaf, a stick, a hat, and a smaller hat. I watched each of them until it was somebody else’s.",
    "A duck went by, showing off, and made a wave. A wave goes up your legs, and then it goes down your legs, and then it’s gone. I’ve never had one stay.",
    "The young herons ask me how it’s done. I say, first, don’t go anywhere. They wait for the second thing, and there isn’t one.",
    "The fish came today. He went past my left foot, slowly, looking at me. I wasn’t ready. I was thinking about the hats.",
    "There was fog this morning, and I couldn’t see the water, or my feet. I stayed where I was. After a while there was a bank, and then a tree, and then all of it again.",
    "I caught him. After nine years, the whole length of him. We looked at each other. I’ll tell you the rest when I’ve thought about it.",
    "I put him back. Nine years is a long time, and I’d have missed him. He swam off without a word, so I expect we’ll go on as before.",
  ],
  company: [
    "Nice weather. (A long wait.) Yes, I think so.",
    "I have two legs. I’m using one. The other is for when I need it.",
    "You’re good at this. You haven’t splashed once.",
    "It’s going to rain. That won’t change my plans.",
    "A frog asked me the time. I said, “Now.”",
    "The water is a little higher than it was yesterday. I noticed with my knees.",
    "There were two moons last night, one up and one down. I stood on the edge of the lower one.",
    "I closed my eyes for a moment. When I opened them, it was Wednesday.",
    "Somebody waved at me from the bridge this morning. I’m going to wave back. I haven’t decided when.",
    "A snail went past me today. He said he was late.",
  ],
  after: [
    "The fish went by and splashed me. All is well.",
    "There was a red leaf today. I gave it my full attention, and then it went around the bend, and I had my attention back.",
    "I’ve moved. One step. I’ll see how it goes.",
    "Nothing came down the water today. I watched all of it.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `This came down the water and stopped against my leg. I believe it’s ${aThing}. It can stay here, or it can go on.`,
      accepted: "Then it stays. I’ll stand a little to the left.",
      declined: "Then it goes on. That was well done, and I’ve watched a great many things go by.",
    },
    {
      offer: (aThing) =>
        `Somebody asked me to hold ${aThing} for a moment. That was some years ago. I believe I may offer it to you now.`,
      accepted: "Good. Then I can put the other foot down.",
      declined: "That’s all right. I’ll hold it a little longer. They did say a moment.",
    },
    {
      offer: (aThing) =>
        `I put my foot down, and it was on ${aThing}. I’ve stood very still since then, to be polite. Would you like it?`,
      accepted: "Then I’ll lift my foot. There.",
      declined:
        "Then the river can have it. The river has never minded waiting, and neither have I.",
    },
  ],
  asks: (theThing) =>
    `I have been looking at ${theThing} for some time. I would like it. There’s no hurry. There never is.`,
  given: "Thank you. I’ll look at it properly when I get home. That may take me some days.",
  kept: "Good. I was enjoying looking at it, and I can go on doing that.",
  thanks: {
    basket: "I hold it in the water, and the water goes through. It’s restful.",
    lantern: "I stand beside it at night, and the fish come to look. We all look at it together.",
    stool:
      "I don’t sit. The otter does, and while she’s sitting, she’s quiet. Thank you. Very much.",
    stoneDish: "It holds a little still water. Some days that’s as much river as anyone needs.",
    windChime: "I thought I would mind it. It says one thing, and then it waits. I respect that.",
    teapot:
      "I’ve been looking into it for two days. It’s a very small pond with a handle. No fish yet.",
    umbrella: "I’ve stood in the rain for eleven years. Today I stood near it.",
    kite: "It stands still, a long way up, facing the wind. I believe it’s a heron.",
  },
};
