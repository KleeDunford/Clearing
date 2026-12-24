import type { VisitorWords } from "../types";

export const hedgehog: VisitorWords = {
  name: "The hedgehog",
  character: "Slow, polite, and worried about most things in turn.",
  title: "A bed for the winter",
  story: [
    "Excuse me. I walk at night, because there are fewer people to say good evening to. There’s something stuck to my back, but don’t tell me what it is. I like to guess.",
    "It was two leaves, a twig, and a bus ticket. I’ve never been on a bus. I don’t pick things up, you see. Things pick me.",
    "Before bed I have a good shake, and most of it comes off. If something stays on, I look at it in the morning. It’s nearly always smaller by then.",
    "I’m making a bed for the winter. It takes a great many leaves, and the trick is knowing when to stop and get in. I got in twice, to check.",
    "An apple fell on me today and stayed on. I walked about under it until dark, a whole apple taller, and everyone was polite about it.",
    "I met a badger whose house has eleven rooms. Mine has one, and I’m in it. I asked how he ever finds his slippers, and he said it depends which slippers.",
    "There’s a dark part of the path, by the big roots, and I’ve always gone around. Last night I went through. I rolled up twice, and I came out the other side with the same number of legs.",
    "The bed’s ready, and I’ve had my shake. There’s nothing stuck to me at all. I don’t know how long it is until winter, and I haven’t liked to ask. If I’m quiet when I next come by, it’s because I’m asleep, and walked here out of habit.",
  ],
  company: [
    "Don’t get up. I’m going to sit by the wet stone and think about beetles.",
    "I said good evening to a pinecone. It was some time before I found out.",
    "It’s quiet here. I can hear my own feet. All four are doing well.",
    "I came the long way. There’s a slug on the short way, and we’ve had words.",
    "I’ve been to the gate and back. That’s all my news, and I’ve had a lovely evening.",
    "The moon was bright last night. I walked in the other parts.",
    "I practiced saying hello on the way here. It was going to be better than this.",
    "A moth landed on my nose, and I didn’t like to move. We were there for some time.",
    "I heard an owl, and I rolled up. Then I remembered that I know her. I said good evening from in there.",
    "I’ve been worrying about the moon. It was round last week, and now look at it. I’ve decided to wait and see.",
  ],
  after: [
    "I’m asleep, officially. I got up for a drink.",
    "I dreamed I was smooth. It was very drafty.",
    "There’s something stuck to my back again. I’ve decided it’s a hat.",
    "I came past the big roots on my way here. I didn’t roll up. I did hum.",
  ],
  presents: [
    {
      offer: (aThing) =>
        `This came along with me, on my left side. I think it’s ${aThing}. Would you like it? You don’t have to say yes to be kind.`,
      accepted: "Oh, good. I can lean on things again.",
      declined:
        "Oh, good, a real answer. I was worried you’d say yes to be polite, and then I’d have had to be polite about it too.",
    },
    {
      offer: (aThing) =>
        `I sat down for a rest on the way here, and when I got up, I had ${aThing}. I’ve asked everybody I met, and it isn’t theirs. Would you like it?`,
      accepted: "Oh, that’s a relief. I was going to have to find out what it’s for.",
      declined: "That’s quite all right. I’ll leave it by the path, with a polite note.",
    },
    {
      offer: (aThing) =>
        `I’ve practiced this. Would you like ${aThing}? There was a second sentence, and it’s gone.`,
      accepted: "You said yes. I was ready for everything but that.",
      declined: "That’s the answer I practiced for. It was much nicer than when I did both voices.",
    },
  ],
  asks: (theThing) =>
    `I don’t like to ask. I’ve been not asking since Tuesday. Could I have ${theThing}?`,
  given: "Oh. Thank you. I’m going to walk home slowly, so that it lasts.",
  kept: "That’s all right. I asked for something, and nothing terrible happened. I’m going to go and lie down.",
  thanks: {
    basket:
      "I turned it on its side and got in. It goes all the way around me. I didn’t know anything did.",
    lantern:
      "I’ve put it by the big roots, where the path is darkest. Other people use that path too, it turns out. We nod.",
    stool: "I’ve been sitting under it. It’s the right height for under.",
    stoneDish: "I fill it for the beetles. They don’t say thank you, so I’m saying it for them.",
    windChime: "Now I can hear that it’s windy without going out. I’ve wanted that all my life.",
    teapot:
      "I keep it by my bed. If I wake up in January, there it’ll be, and I’ll think of you and go back to sleep.",
    umbrella:
      "I’ve never had a ceiling that came with me. I went out in the rain on purpose. I went around twice.",
    kite: "It pulled, and for a moment I was a very light hedgehog. I’ve tied it to a bush, so we can both have a rest.",
  },
};
