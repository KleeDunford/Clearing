import type { VisitorWords } from "../types";

export const robin: VisitorWords = {
  name: "The robin",
  character: "Small, loud, and sure that the whole wood is his.",
  title: "Forty places",
  story: [
    "Hello. This is my wood, from the gate to the far oak, but you may stay. I’m looking for a place to build a nest, and today I looked at forty.",
    "Thirty-nine were wrong. The fortieth was a boot, warm and dry, with a view of the road. Then a man put his foot in it and walked to town, and I had to start again.",
    "I’ve found it. An old kettle, hanging on the wall behind the shed, with its back to the rain. I’ve told nobody but you, the wren, the blackbird, and everyone on the fence.",
    "Moss first, then leaves, then some hair from the brown horse, who said to help myself. I went back for one more beakful, and when I sat down, it fit. There was a fine long feather on the path, too, and I left it for somebody who’s still building.",
    "Four eggs. We’d planned on three, so everybody moved over. I’m sitting on them this afternoon, and it’s mostly sitting. I’ve had eleven thoughts, which is a lot for a robin.",
    "They’ve hatched. They’re pink, they’re loud, and they have mouths like front doors. I brought ninety-one worms today, and they asked what else there was.",
    "They flew this morning. One went up, one went sideways, and one went into the water barrel and came out cross. The last one sat on the spout for an hour, looked at me, and went.",
    "You’ll want to know about the kettle. I’ve left it on the wall, moss and all, and a mouse was measuring the door before I’d reached the gate. Next spring I’ll build a new one, and I’ll look at forty places first, because I enjoy that part.",
  ],
  company: [
    "I can’t stop. I’ve told the blackbird this branch is mine, and I have to be on it when he looks.",
    "I sang at four this morning. You’re welcome.",
    "There was another robin in the water. Handsome, but he copies everything I do.",
    "I’ve counted the wood today. It’s all here.",
    "I’ve had a word with the rain. It’s going to try to stop.",
    "That worm was mine. So was the other one. I’m telling everybody, to save time.",
    "A woman was digging her garden today, and I supervised. It took four hours, and there were six worms in it for me.",
    "It was windy up on the gate. I held on and shouted. I think we both enjoyed it.",
    "The wren is half my size and twice as loud. We don’t discuss it.",
    "I puffed myself up this morning, and a thrush called me “sir.” I’m doing it again tomorrow.",
  ],
  after: [
    "I went past the kettle. The mouse has put in a back door. I said nothing, loudly.",
    "One of the young ones was singing today, two fields over. Quite flat. I was so proud I fell off the gate.",
    "I’ve seen thirty-one places for next spring already. One was a hat, and I know better now.",
    "Nothing to report. I came to say it in person.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `I’ve found ${aThing}. It’s too big for a robin, and I won’t hear any jokes about it. Would you like it?`,
      accepted: "Good. Put it where I can stand on it.",
      declined: "No? That was a good clear no. I couldn’t have sung it better.",
    },
    {
      offer: (aThing) =>
        `There’s ${aThing} on my branch. I’ve shouted at it since six this morning, and it hasn’t moved. I think it’s meant for somebody else. Do you want it?`,
      accepted: "Settled, then. I’m going to tell the blackbird I won.",
      declined: "No? That’s fine. I’ve grown rather fond of shouting at it.",
    },
    {
      offer: (aThing) =>
        `I went to the wren for one piece of moss, and she gave me ${aThing}. She won’t say why. Would you like it?`,
      accepted: "I knew it. I’ll tell her it went to a very good address.",
      declined: "Then it goes back to the wren, and I get to see her face. I couldn’t be happier.",
    },
  ],
  asks: (theThing) =>
    `I’ve been looking at ${theThing}, and I’ve had an idea I can’t explain yet. Could you spare it?`,
  given:
    "For me? I’ll tell everyone it was my idea. Then I’ll tell them it was yours, because that’s the better story.",
  kept: "Quite right. If it’s yours, it’s yours. I say that to everyone, usually twice.",
  thanks: {
    basket:
      "It’s a fine basket. I’ve sat in it and I’ve sat on it, and on is better. You can see both gates.",
    lantern:
      "I’ve hung it where the blackbird can’t miss it. He thinks I own the moon now, and I haven’t corrected him.",
    stool: "Three legs, one robin. I give all my speeches from it.",
    stoneDish:
      "A bath of my own. I’m in it at six every morning. I’ve been asked to sing less and splash more.",
    windChime: "It plays, and I sing over the top. We’re being talked about.",
    teapot:
      "I’ve looked inside. Round, dry, one way in. I’m not saying anything yet, but I’ve measured it twice.",
    umbrella: "Open, it’s a roof. Shut, it’s a perch. I’ve never met anything so well thought out.",
    kite: "It’s a bird on a string, and it does what I tell it. The others have been quiet all day.",
  },
};
