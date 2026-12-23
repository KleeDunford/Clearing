/** Words for Settings > About. */
interface AboutSection {
  heading: string;
  body: string[];
  /** In place of `body`, for someone who is here to help another person. */
  supporter?: string[];
}

export const about: {
  title: string;
  sections: AboutSection[];
  helpButton: string;
  version: (version: string) => string;
} = {
  title: "About Clearing",
  sections: [
    {
      heading: "What it is",
      supporter: [
        "Clearing helps people let go of things at their own pace. You have the part for someone who cares about them: four short lessons, words for the hard moments, what to look at in their home, and a page to read before a visit.",
        "Their things stay their choice. If they want to use Clearing too, theirs is separate from yours. Neither of you can see the other’s.",
      ],
      body: [
        "Clearing helps you bring less in, let go at your own pace, and get your rooms back for the life you want. It works in small steps, a few minutes at a time.",
        "You make every decision. Clearing never tells you to throw something away, and it never scores how much went. If you’re away for a while, you lose nothing.",
      ],
    },
    {
      heading: "What it isn’t",
      supporter: [
        "Clearing is self-help. It isn’t medical care or a medical device. It can’t tell you whether someone has a condition, and it doesn’t replace a doctor or a therapist, for them or for you.",
        "If their home isn’t safe, or it’s too much for you, Help has people you can call.",
      ],
      body: [
        "Clearing is self-help. It isn’t medical care or a medical device. It can’t tell you whether you have a condition, and it doesn’t replace a doctor or a therapist. If you’re worried about your health, please talk to one.",
        "If your home isn’t safe, or things feel too heavy to carry, Help has people you can call.",
      ],
    },
    {
      heading: "Where the ideas come from",
      body: [
        "The lessons and tools draw on published research into why letting go is hard and what has helped people: small steps, practice, and looking again at what things mean to us.",
        "Most of that research was done with people helping people, not with apps. Clearing itself hasn’t been tested in a study.",
      ],
    },
    {
      heading: "The name",
      body: ["A clearing is an open place in the woods, where the light gets in. Room to live."],
    },
  ],
  helpButton: "Open Help",
  version: (version: string) => `Version ${version}`,
};
