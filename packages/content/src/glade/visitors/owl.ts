import type { VisitorWords } from "../types";

export const owl: VisitorWords = {
  name: "The owl",
  character: "Very wise. She’ll tell you so herself.",
  title: "The book of everything",
  story: [
    "Who is it? I’m allowed to ask, it’s most of what I say. I’m writing down everything that happens in the wood, so that nothing is forgotten. You’re in it now, under “Kind face, good water.”",
    "I read back over last month. It says, “Dark, quiet, mouse. Dark, quiet, mouse. Dark, windy, no mouse.” It’s all true, but it drags.",
    "There was a shooting star last night. I’m told it was green, and went the whole way over. I was looking down at the time, writing “Clear night.”",
    "I looked up the day the squirrels were married, and I’d put, “Squirrels. Noise.” So I asked the old squirrel, and she told me all of it, with the voices. Hers had cake in it.",
    "I’ve started giving the pages to the people in them. The badger had the one about the night he got stuck in the gate. He’d forgotten all about it, and he laughed until he had to lie down.",
    "The mouse came for her page. It said “Mouse” forty times. We agreed that things had been difficult between us, and she stayed to supper, as a guest.",
    "Last night I didn’t bring a pencil. There was a moon, and some mist, and a hedgehog saying good evening to a pinecone. I’ve told three people about it, and it gets better every time.",
    "There’s one page left, and I’m keeping it, because I like it. It says, “Dark, quiet, good company.” I was going to add the date, but that’s most nights.",
  ],
  company: [
    "I can turn my head nearly all the way around. I try not to. It ends conversations.",
    "I’ve been thinking deeply. It looks a lot like sleeping, and people mix them up.",
    "Hoo. Excuse me. That one got away.",
    "A mouse waved at me. I waved back. It’s a complicated wood.",
    "Good morning. Or is it good night? One of us always has it wrong.",
    "The bats came through at supper time. Lovely people. They never sit down.",
    "I met another owl, and we both said, “Who?” at the same time. We were there all night.",
    "I had a thought on the way here, a good one, and it went off over the trees. I expect it’ll be back.",
    "I was asked to judge the frogs’ singing. It was one song, and they each believe they won.",
    "I looked long and hard at something in the grass last night. I’m famous for my eyes. It was a glove.",
  ],
  after: [
    "The old squirrel told the wedding again. There are two cakes now.",
    "Somebody asked what happened in the year of the big snow. I said, sit down. That’s most of the trick, sitting down.",
    "I saw a green star, and it went the whole way over. I said, “Oh.”",
    "I’m often asked for wise words. Today’s are: the water’s nice.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `I have come into possession of ${aThing}. I’ve thought about it from every side, and I’m no wiser. Would you care for it?`,
      accepted: "Then that’s settled, and I can stop thinking about it.",
      declined:
        "That was a proper no, with nothing hanging off it. I don’t hear many, and I hear everything.",
    },
    {
      offer: (aThing) =>
        `Somebody has left ${aThing} at my door, with no name on it. I’ve said “Who?” several times. Would you like it?`,
      accepted: "Then it’s yours, and now I know who. That’s a weight off an owl.",
      declined:
        "Thank you for being so clear. I’ll go and ask the others. “Who?” is the part I’m good at.",
    },
    {
      offer: (aThing) =>
        `I dreamed about ${aThing}, and when I woke up, I was sitting on it. Would you like it?`,
      accepted: "Good. I’ll sleep better, and so will my left foot.",
      declined: "No? Then I’ll sleep on it a little longer. That’s how I do my best thinking.",
    },
  ],
  asks: (theThing) =>
    `I’ve thought about this for three nights, so I’ll be brief. Might I have ${theThing}?`,
  given:
    "Thank you. I like to have wise words ready for any occasion, and I find I’ve got none for this one.",
  kept: "A fair answer. I’ll go and think about something else. I have a list.",
  thanks: {
    basket:
      "I put it by my door for letters. I never used to get letters. This week I’ve had three.",
    lantern:
      "I see perfectly well in the dark, as I’ve told everyone. It’s for visitors. It’s also rather nice.",
    stool: "It’s for people who come to ask me things. Nobody thinks well while hovering.",
    stoneDish:
      "I had my portrait done in it, by moonlight. It’s a good likeness. The eyes follow you.",
    windChime: "It makes remarks all night, and none of them are foolish. I’ve had worse company.",
    teapot:
      "The squirrel came at midnight, which is my noon. We talked until it got light, and I forgot to be wise.",
    umbrella:
      "It opened by itself, indoors, and I said a word I won’t write down. We’ve got along well since.",
    kite: "I flew beside it. It’s the first time anyone has kept up with me and not talked.",
  },
};
