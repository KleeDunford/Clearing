import type { VisitorWords } from "../types";

export const otter: VisitorWords = {
  name: "The otter",
  character: "Cheerful, wet, and hard to keep up with.",
  title: "The best stone there is",
  story: [
    "I came down the bank on my stomach. Did you see? I’ll do it again. There. Did you see that one?",
    "I’ve got a stone. It lives under my arm, it’s flat on one side, and it’s the best stone there is. I checked it against all the others, which took a summer.",
    "I threw my stone up, and it came down somewhere else. I looked for it until dark. Then I found it, under my other arm.",
    "There’s a game where you put a leaf on the water and run along beside it, shouting. When it goes around the bend, you stop. My cousin never stops, so he’s in the reeds a lot.",
    "My mother taught me that game. She used to float on her back with me on her front, like a boat with a very loud passenger. She isn’t on the river now. I put in a big yellow leaf for her, and I didn’t shout, and I watched it all the way.",
    "I had a swim and felt better. Then I felt worse, and then I had a fish. It comes and goes, like the water by the flat rock.",
    "A small otter has turned up from somewhere, and I’m teaching her to slide. She goes down backward with her eyes shut. Then she says, “Did you see?” and I say I saw.",
    "She asked to hold my stone, so I let her. She turned it over twice, and said, “It’s warm,” and gave it back. Then we did a leaf each, and hers is still going, as far as anybody knows.",
  ],
  company: [
    "I can’t talk, I’m drying. There, I’m dry. Oh, I’m wet again.",
    "The heron says I’m loud. I said, “What?” He said it again, and moved down a bit.",
    "I held my breath for ages. I was thinking about breathing the whole time.",
    "Is that mud new? That’s good mud.",
    "I found the edge of the river today. It goes all the way along.",
    "I had a nap in the reeds and woke up somewhere else. The river does that.",
    "I raced a stick today, and the stick won. It wasn’t even trying.",
    "I know a song, but it’s mostly bubbles.",
    "I’m going to sit still for a whole minute. Was that it? It felt like it.",
    "I came up under a lily leaf, and wore it all morning. Two people said good morning to the leaf.",
  ],
  after: [
    "She can do it frontward now. I’ve told everybody. I’ve told the heron twice.",
    "I saw a shiny stone today. I picked it up, said hello, and put it back where it lives.",
    "We did leaves this morning. Mine went around the bend as if it had an appointment.",
    "Yes, I’ve still got my stone. It’s under this arm. No. This one.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `Look what was at the bottom. It’s ${aThing}. I had to go down three times, because I kept laughing. Do you want it?`,
      accepted:
        "You do? Oh, good. I’ll go and see what else is down there. No, I won’t. I’ll have a fish.",
      declined:
        "No? Then I’ll put it back, and somebody else gets to find it. That’s half the fun of a thing, being found.",
    },
    {
      offer: (aThing) =>
        `Watch this. I can balance ${aThing} on my nose. I could on the way here. Do you want it?`,
      accepted: "Good, because I was about to drop it.",
      declined: "No? Then I’ll go and practice. I got to three once. Three’s a lot.",
    },
    {
      offer: (aThing) =>
        `I came down the whole river with ${aThing} on my stomach, and it didn’t say a word. I think it was enjoying the view. Do you want it?`,
      accepted: "It’s yours. It likes to go feet first.",
      declined: "No? Then it gets another ride. We’re doing the fast bit next.",
    },
  ],
  asks: (theThing) =>
    `Can I have ${theThing}? I’ve thought of a game, and I’ve got everything for it except that.`,
  given:
    "For me? To take in the water? Thank you. I’m going to show it to everybody, starting with the heron.",
  kept: "All right. I’ll think of a different game. There, I’ve thought of one.",
  thanks: {
    basket:
      "It’s a boat. I’ve explained that to it. It sinks slowly, with everybody in it, and that’s the best part.",
    lantern:
      "We swim to where the light is, and then we’re where the light is. We did it until bedtime.",
    stool: "It floats on its back with its legs in the air, exactly like me.",
    stoneDish: "I went to look at it, and I got in. I don’t fit. I’m writing this from the dish.",
    windChime:
      "I shook it for an hour. The heron asked where I got it, and I said, from a friend. He said, “I see.”",
    teapot:
      "You fill it up, and it comes out of its nose. I laughed so hard I had to hold on to a root.",
    umbrella: "Upside down, it holds two otters, and it spins. You’ve changed the whole river.",
    kite: "I let go of the string by accident. It went up over the trees, and we all cheered. Is that what it’s for? I think that’s what it’s for.",
  },
};
