import type { VisitorWords } from "../types";

export const fox: VisitorWords = {
  name: "The fox",
  character: "Vain, clever, and nicer than he’d like you to know.",
  title: "The plan",
  story: [
    "Shh. You haven’t seen me. I’m planning something, and it has to do with a goose at the farm over the hill, and I’ve already said too much.",
    "I went to see the gate last night. I looked at it for two hours, and I came home without a goose, which was all part of the plan. I slept like a stone.",
    "The goose spoke to me. She said, “Oh, it’s you again,” which isn’t how it goes in the stories. I said, “Nice evening,” and ran.",
    "Her name is Margaret. She’s been over the plan with me, and she says the weak part is where I carry a goose two miles uphill. I hadn’t thought about afterward.",
    "I took her a plum, to win her trust. She ate it, and told me about her knees until the sun came up. I’ve had to move the plan to Friday.",
    "On Friday the gate was open. Wide open, with nobody about, and Margaret asleep with her head under her wing. I stood there a good while, and then I shut it, because of foxes.",
    "Margaret asked what I’d wanted a goose for in the first place. I said I’d always assumed I did. I thought about it all the way home, and the truth is, I’d have had nowhere to put her.",
    "So that’s the plan, finished. Most evenings I walk over, we sit on either side of the gate, and I walk home with nothing in my paws. Please don’t tell anyone. I have a name to think of.",
  ],
  company: [
    "I’ve brought you nothing. I went a long way to get it.",
    "Do admire the tail. Take your time.",
    "The owl called me “obvious.” From her, that’s warm.",
    "I came in the back way, so that nobody would know. Everybody said good evening.",
    "I was nearly seen on the way here, by a cow. I’ve asked her to keep it to herself.",
    "I’ve been practicing my walk by the water. It’s a wonderful walk.",
    "There’s a statue of a fox in the town. I went to see it. They’ve got the ears wrong.",
    "I crossed the whole meadow without leaving one track. I was so pleased that I went back to admire it. Now there are tracks.",
    "I’m told I talk in my sleep. I’ve asked them to write it down.",
    "A badger called me “sonny.” I’ve been under a bush about it.",
  ],
  after: [
    "Margaret says good evening. She says it louder than that.",
    "There’s a young fox at the gate now, all ears. Margaret has started on her knees.",
    "I walked home under a big moon with nothing in my paws. You can swing them, you know.",
    "Somebody had left a pie on a wall. I walked past it twice, and I’d like that written down.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `I have here ${aThing}. I got it at a market. I paid and everything, it was most peculiar. Would you like it?`,
      accepted: "A pleasure. You may tell people it came from me. Quietly.",
      declined: "No? It sounds positively elegant, the way you say it. I may borrow that.",
    },
    {
      offer: (aThing) =>
        `I won ${aThing} in a race. There was nobody else in it, which is how I like a race. Would you care for it?`,
      accepted: "I’ll say that you begged me. No, I won’t. I’ll say that you were charming.",
      declined: "You’re quite right. Everybody would have looked at it, and not at me.",
    },
    {
      offer: (aThing) =>
        `I was about to walk off with ${aThing}, and the old lady at the stall said, “Take it, dear.” It’s spoiled the whole thing for me. Do you want it?`,
      accepted: "Splendid. If anybody asks, there was a chase.",
      declined: "No? Then I’ll take it back, and be called “dear” again. I expect I can bear it.",
    },
  ],
  asks: (theThing) =>
    `I’ve taken a liking to ${theThing}. I’m trying something new, where I ask. May I have it?`,
  given:
    "You’re giving it to me? From the front, with people watching? Nobody’s ever done it that way around.",
  kept: "Understood. It’s yours, and here it stays. Asking is hard work, isn’t it? I had no idea.",
  thanks: {
    basket:
      "I carry it on my arm, so that people think I’m out picking blackberries. I’ve had to pick some, to be convincing. They were delicious.",
    lantern:
      "A fox with a lantern. There goes my whole career. I can see where I’m walking, though, and I’d often wondered.",
    stool:
      "I’ve put it by a certain gate. I’d been standing up all that time. My friend says thank you as well, at length.",
    stoneDish:
      "I look magnificent in it. When I’ve finished looking, the small birds have a drink. We’ve agreed on hours.",
    windChime: "Everyone hears me coming now. I’ve decided to call it an entrance.",
    teapot:
      "I’ve started having people over. Me. They hold out their cups and laugh at my stories, and I’d like it to go on.",
    umbrella: "You understand what rain does to a tail like this. You’ve saved a work of art.",
    kite: "I ran with it, and I forgot to be clever for a whole afternoon. Please don’t repeat that.",
  },
};
