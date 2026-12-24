import type { VisitorWords } from "../types";

export const traveler: VisitorWords = {
  name: "The traveler",
  character: "Somebody from the road, with a small bag and good boots. Comes by now and then.",
  title: "The road to the sea",
  story: [
    "Hello there. I saw the water from the road, and thought I’d sit for a while, if there’s room. I’m walking to the sea. I’m told I can’t miss it.",
    "When I set out, my bag was so big I had to sit down to put it on. I’d packed for snow, kings, and bears. So far I’ve met rain.",
    "I gave the frying pan to an inn that let me sleep by the fire. The tent went to two brothers whose goat had eaten theirs. My shoulders have started speaking to me again.",
    "My wife was going to walk this road with me. I carried her coat for a long time, because I couldn’t think how not to. Then there was a girl at a crossroads, in the rain, without one, and it fit her. I walked on a good way before I had to sit down.",
    "I met a man coming the other way, and we compared bags, as you do. His had one loaf in it, and he gave me half. I asked what he’d do tomorrow, and he said, “Bread.”",
    "I got to the sea. They were right, you can’t miss it. I stood in it up to my knees for a long time, and remembered I hadn’t packed a towel. Then I turned around, because I’d like to see the road from the other side.",
  ],
  company: [
    "May I sit? I’ve been standing up since breakfast.",
    "My boots say hello. The left one does, anyway. It squeaks.",
    "I heard singing by the water and thought, there’s my evening. It was a frog. I stayed for all of it.",
    "Nothing to tell you today. I walked, it was flat, and there was a cow.",
    "I asked a signpost the way, and it pointed in two directions. I’ve had worse advice from people.",
    "I slept in a barn last night, next to a donkey. In the morning we both said we’d slept well. One of us was being polite.",
    "A dog walked with me for two miles, as if we’d arranged it. Then he had somewhere to be.",
    "I took a shortcut today. I’d tell you about it, but it’s a long story.",
    "I’ve had four cups of tea today, in four kitchens. I expect I’ll see the stars.",
  ],
  after: [
    "I’m going the other way now. Somebody has changed all the downs to ups.",
    "I came back through that crossroads, in the rain. I saw the coat go past, in a hurry, and I took my hat off to it.",
    "I’ve got bread, a cup, and a spare pair of socks. The socks are for special occasions.",
    "Somebody on the road asked me where I live. I said, “This week?”",
  ],
  presents: [
    {
      offer: (aThing) =>
        `Somebody gave me ${aThing} in the last town, and I’ve carried it about as far as I like to carry things. Would it suit you?`,
      accepted: "There. My bag sighed. Did you hear it?",
      declined:
        "Then it’ll suit somebody further on. I like a person who knows. It saves us both the packing.",
    },
    {
      offer: (aThing) =>
        `I told a story at the last inn, and they gave me ${aThing} for it. The story’s easier to carry, so I’ll keep that. Would you like the other?`,
      accepted: "There. A story weighs nothing, so I’ve done very well out of this.",
      declined: "Then I’ll take it along to the next inn, and see what story I can get for it.",
    },
    {
      offer: (aThing) =>
        `A woman up the road said I looked like somebody who’d want ${aThing}. I’ve thought about that for nine miles. Would you like it?`,
      accepted: "I hoped you’d say so. I don’t believe I’m the type.",
      declined:
        "Then neither of us is the type. It’s good to know a thing like that, so far from home.",
    },
  ],
  asks: (theThing) =>
    `I know who could use ${theThing}, a few miles on. I wouldn’t keep it long, I never do. Could you spare it?`,
  given: "Thank you. I know the very place for it. I’ll write when it gets there.",
  kept: "Then it’s home already. That’s more than I can say.",
  thanks: {
    basket:
      "It carried plums to the next town, and I left it there with a woman who bakes. She sent you a bun. I’m afraid I ate the bun.",
    lantern:
      "It got five of us along a bad piece of road. I’ve hung it at the bend, for whoever’s next.",
    stool:
      "Nobody travels with a stool, so I took it as far as the old bridge. There’s been somebody sitting on it every time I’ve passed.",
    stoneDish:
      "Too heavy for the road, so I’ve set it by the milestone, for dogs. Word has got around among the dogs.",
    windChime:
      "It hung on my bag for a week, and I never once walked alone. It’s at the ferry now, so they can find the landing in fog.",
    teapot:
      "I’ve made tea beside nine roads with it, and never once for one. People can smell a teapot.",
    umbrella:
      "It rained from Monday to Thursday. I shared it with a mail carrier, a bride, and a goat. The goat was the best dressed.",
    kite: "I flew it from the top of a pass. Then I gave it to a girl who’d been waiting for some wind, and she was running before I’d let go.",
  },
};
