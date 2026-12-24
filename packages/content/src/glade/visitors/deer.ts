import type { VisitorWords } from "../types";

export const deer: VisitorWords = {
  name: "The deer",
  character: "Young, shy, and ready to leave at any moment.",
  title: "Antlers",
  story: [
    "I’m not here. If you move, I was never here. It’s very good water, though.",
    "I’ve grown antlers. There are two points on each side. I saw them in the water first, and thought somebody was standing behind me.",
    "I go under low branches on purpose now, so that I have to duck. The others have stopped watching. I’m still doing it.",
    "One of them’s loose. I haven’t told anybody. I’m holding my head very level, and I’ve stopped nodding at people.",
    "It came off this morning, by the stone wall, with a very small noise for such a big thing. I stood next to it until noon, in case that helped.",
    "The other one went in the night. I thought I’d be less of a deer. I ran up the hill to find out, and I was at the top before I’d finished worrying.",
    "My grandfather came to see the place. He says he’s left eleven pairs on this hill, and the mice have had every one, for their teeth. He says they send a card.",
    "There are two soft bumps on my head. My grandfather says they’ll be bigger this time, and that they’ll go as well. I asked if you get used to it, and he said these days he’s back up the hill by breakfast.",
  ],
  company: [
    "Something snapped. It was me. I’d stood on a twig.",
    "Don’t look yet. (A long pause.) All right.",
    "I heard a leaf land. It’s fine. I’ve been over to check.",
    "There’s a place up there where you can see the whole wood at once. It’s smaller than it feels from inside.",
    "I practiced standing in the open today. I got to forty.",
    "The moths here are very gentle. Some moths aren’t.",
    "I’ve found out what’s behind the big oak. It’s the other side of the big oak.",
    "A rabbit said hello to me, and I said it back. It’s been a big day.",
    "I’m going to eat this bit of grass, and then I’ll go. And then this bit.",
    "There was thunder on the hill. I told it I was a tree.",
  ],
  after: [
    "Three points on each side now. I haven’t said anything. I’m standing so that you can see them.",
    "I came straight down today. I stopped once, for a moth.",
    "The hill’s all grass and sky this week. I lay down in the middle of it, and nothing happened, for hours.",
    "I had a card from the mice. It said, “Crunchy. Thank you.”",
  ],
  presents: [
    {
      offer: (aThing) =>
        `I found this in the long grass. I think it’s ${aThing}. I’ve been very brave about it. Do you want it?`,
      accepted: "Good. Could you hold it a little further away?",
      declined: "You said no, and nothing happened. I was all ready to run, and nothing happened.",
    },
    {
      offer: (aThing) =>
        `There’s ${aThing} behind me. I carried it all the way down the hill, and I didn’t look at it once. Would you like it?`,
      accepted: "Oh. Then the hard part’s over. I’m going to eat some grass.",
      declined: "That’s all right. I’ve found out that I can carry things, so it was a good walk.",
    },
    {
      offer: (aThing) =>
        `I was going to leave ${aThing} here and run. Then I thought I’d stay, and see if you wanted it. Do you?`,
      accepted: "You do. I’m going to think about this all the way up the hill.",
      declined: "No? I stood here and heard the whole answer. Did you see?",
    },
  ],
  asks: (theThing) =>
    `I’ve been behind that tree, working up to asking about ${theThing}. Could I have it? You can say no. I’m already facing the other way.`,
  given: "Really? Thank you. I’m going to run now, but it’s the happy kind.",
  kept: "All right. That wasn’t so bad. Look, I’m still here.",
  thanks: {
    basket:
      "I left it on the hill. It filled up with leaves, and then snow, and then a wren. I look in every morning.",
    lantern:
      "I can see it from the top of the hill. I don’t go to it. I like knowing where down is.",
    stool:
      "I don’t know what it’s for. I stand next to it. The field didn’t have a middle before, and now it does.",
    stoneDish: "The ice melts in it first. I knew it was spring a whole day before anybody.",
    windChime: "The first day, I ran. The second day, I ran less. Today I had breakfast under it.",
    teapot:
      "I was a bit afraid of the lid, so I took it off. I left it in the long grass, and some violets have moved in.",
    umbrella:
      "It opened, and I was over the wall before I knew I’d left. I came back. It’s nice under there.",
    kite: "I’ve never looked up for so long. My neck hurts. Thank you.",
  },
};
