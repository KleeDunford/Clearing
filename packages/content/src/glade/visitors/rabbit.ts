import type { VisitorWords } from "../types";

export const rabbit: VisitorWords = {
  name: "The rabbit",
  character: "Quick, friendly, and related to nearly everyone.",
  title: "The round room",
  story: [
    "Hello, hello. I can’t stay, I’ve got forty-six cousins waiting, but I can stay a bit. My great-aunt has written to say she’s coming on Thursday, and nobody knows what she eats.",
    "We’ve dug her a room. It’s round, with one good root across the ceiling. My brother wanted to keep the spare carrots in there until Thursday, so I stood in the doorway until he went away.",
    "Thursday came, and so did a lot of rain, and so did a duck. He’d heard there was a room. We told him it was for our aunt, and he said he’d keep it warm.",
    "She’s here. We’d been told she was frightening, but she’s about the size of a teacup, and deaf in the left ear. She had one small bag with her, and in it was a spoon.",
    "The duck hasn’t left. He and my aunt play cards every evening, and he pays her in pondweed. She says it’s the best offer she’s had in years.",
    "Last night she told us a story, and all forty-six of us got into that little room to hear it. There were paws everywhere, and somebody’s foot was asleep, and nobody knew whose. I kept thinking, so this is what it’s for.",
    "She went home this morning. She gave me the spoon to remember her by, and then she asked for it back, because of the soup. I’ve never liked anyone more.",
    "We’ve left the room as it was, round, with nothing in it. The little ones ask who it’s for, and I say I don’t know yet. The duck says he does.",
  ],
  company: [
    "I’ve been running. I don’t think anyone was chasing me, but it’s good to be sure.",
    "If anyone asks, I was here the whole time, and I’ve never met that lettuce.",
    "Listen. No, me neither. Lovely, isn’t it?",
    "I counted my cousins twice today and got two answers. Both were large.",
    "Do you ever run in a circle because the grass is good? I can recommend it.",
    "My littlest cousin has learned to say no. It’s all we’ve heard since Monday. We’re so proud.",
    "My uncle says it’ll rain. My other uncle says it won’t. They’re both standing outside to find out.",
    "I was bringing you some clover. It was a long walk, and I got hungry.",
    "There’s a new baby, and she’s called Pip. That makes four Pips. You call one, and you get them all.",
    "We had a race today. I came second, ninth, and fourteenth. It was a confusing race.",
  ],
  after: [
    "The duck sends his best wishes. He’s sending them from the round room.",
    "A shrew turned up last night, tired out, in the rain. We had a room, so that was easy.",
    "There was a letter from my great-aunt. It said, “Soup went well.”",
    "There are forty-nine of us now. I went out for water and came back an uncle.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `Do you want ${aThing}? I had it from my cousin, who had it from his cousin, who had it from me.`,
      accepted: "Oh, lovely. I’ll tell them it stopped here.",
      declined: "No? Then there’s more room for sitting. That’s my favorite kind of room.",
    },
    {
      offer: (aThing) =>
        `It was somebody’s birthday, and we’ve all forgotten whose. There’s ${aThing} left over. Would you like it?`,
      accepted: "Then it was your birthday. I’ll tell everybody. They’re going to want to sing.",
      declined:
        "No? Then I get to go and ask them all again. It takes most of a day, and I love it.",
    },
    {
      offer: (aThing) =>
        `We were digging, and there was ${aThing}, as if it had been waiting for us. Nobody will say who buried it. Would you like it?`,
      accepted: "Lovely. The hole’s a bedroom now, so everybody’s pleased.",
      declined:
        "That’s all right. The little ones want to bury it again and be surprised on Thursday.",
    },
  ],
  asks: (theThing) =>
    `Could we have ${theThing}? We’ve got a lot of people staying, and I said I’d ask.`,
  given:
    "Oh, you’re kind. Wait until I tell them. It’ll take me a week, there are so many of them.",
  kept: "No trouble at all. I said I’d ask, and I’ve asked. We’ll use my uncle. He’s very good about it.",
  thanks: {
    basket: "Six of the little ones fit in it. We found that out because they won’t get out.",
    lantern:
      "It’s in the tunnel where everybody bumps heads. We’ve gone a whole week without a bump, and my brother misses it.",
    stool:
      "Everyone wanted a turn, so we made a list. You’re on it, any time you like. You’re after the duck.",
    stoneDish:
      "It goes in the middle and we all sit around it. So far it’s held soup, salad, and, by accident, a cousin.",
    windChime:
      "The babies were asleep before it finished one tune. I’ve been trying to do that since March.",
    teapot:
      "It pours eleven cups if nobody’s greedy, and nine if my uncle’s here. Thank you from all of us, in order of size.",
    umbrella:
      "Fourteen of us came home under it, and nobody got wet. We had to walk in a strange way. It was wonderful.",
    kite: "We tied a message to it for the cousins across the river. It said “Hello.” They sent back a turnip.",
  },
};
