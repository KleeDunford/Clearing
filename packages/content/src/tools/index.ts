/** Words for the "All tools" page (`/tools`), grouped by what someone is trying to do. */

export interface ToolLink {
  route: string;
  title: string;
  detail: string;
}

export const tools: {
  title: string;
  body: string;
  groups: { title: string; links: ToolLink[] }[];
} = {
  title: "All tools",
  body: "Everything here is open to you at any time, in any order.",
  groups: [
    {
      title: "Right now",
      links: [
        {
          route: "/pause",
          title: "Something is tempting me",
          detail: "A Pause: a few questions before you bring it in",
        },
        {
          route: "/sort",
          title: "I want to sort a small area",
          detail: "One spot, a few minutes, and you choose what stays",
        },
        {
          route: "/reframes",
          title: "I'm stuck on one thing",
          detail: "Thoughts for when it's hard to decide",
        },
      ],
    },
    {
      title: "Things not decided yet",
      links: [
        {
          route: "/pause/waiting",
          title: "Things you're waiting on",
          detail: "What you left for later, and when to look again",
        },
        {
          route: "/maybe",
          title: "Your Maybe boxes",
          detail: "Boxes for “not sure yet”, with a date",
        },
      ],
    },
    {
      title: "How it's going",
      links: [
        {
          route: "/roadmap",
          title: "Your roadmap",
          detail: "The five habits, in the order you want them",
        },
        {
          route: "/reflect/today",
          title: "Look back on today",
          detail: "What came in, what went out, how it felt",
        },
        {
          route: "/history",
          title: "Your look-backs",
          detail: "The days you've written about",
        },
        {
          route: "/notebook",
          title: "Your notebook",
          detail: "Memories, your own words and thank-you notes",
        },
        {
          route: "/patterns",
          title: "What your notes show",
          detail: "When things come in, and what makes letting go hard",
        },
        {
          route: "/check-in",
          title: "Your monthly check",
          detail: "Five short questions about how things are at home",
        },
      ],
    },
    {
      title: "Your home",
      links: [
        {
          route: "/rooms",
          title: "Your rooms",
          detail: "What each room is for, and small steps to get there",
        },
        {
          route: "/safety",
          title: "Is it safe to get around?",
          detail: "Doors, paths, stove, heaters and alarms",
        },
      ],
    },
    {
      title: "Other people",
      links: [
        {
          route: "/share",
          title: "Share something with someone",
          detail: "You write it, check it and send it",
        },
        {
          route: "/help",
          title: "Talk to someone",
          detail: "Phone numbers, and how to find help near you",
        },
      ],
    },
  ],
};
