/** Words for the "All tools" page (`/tools`), grouped by what someone is trying to do. */
import type { SpotName } from "../course/types";

export interface ToolLink {
  route: string;
  title: string;
  detail: string;
  /** The drawing beside it. Each one is used once on the page. */
  spot: SpotName;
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
          spot: "bag",
          title: "Something is tempting me",
          detail: "One question before you decide, or a few more if you have time",
        },
        {
          route: "/sort",
          spot: "drawer",
          title: "I want to sort a small area",
          detail: "One spot, a few minutes, and you choose what stays",
        },
        {
          route: "/reframes",
          spot: "hands",
          title: "I’m stuck on one thing",
          detail: "Thoughts for when it’s hard to decide",
        },
      ],
    },
    {
      title: "Things not decided yet",
      links: [
        {
          route: "/pause/waiting",
          spot: "calendar",
          title: "Things you’re waiting on",
          detail: "What you left for later, and when to look again",
        },
        {
          route: "/maybe",
          spot: "box",
          title: "Your Maybe boxes",
          detail: "Boxes for “not sure yet”, with a date",
        },
      ],
    },
    {
      title: "Your home",
      links: [
        {
          route: "/rooms",
          spot: "window",
          title: "Rooms",
          detail: "What each room is for, and small steps to get there",
        },
        {
          route: "/safety",
          spot: "alarm",
          title: "Your safety list",
          detail: "Doors, paths, stove, heaters and alarms",
        },
      ],
    },
    {
      title: "How it’s going",
      links: [
        {
          route: "/roadmap",
          spot: "path",
          title: "Your roadmap",
          detail: "The five habits, in the order you want them",
        },
        {
          route: "/reflect/today",
          spot: "lamp",
          title: "Look back on today",
          detail: "What came in, what went out, how it felt",
        },
        {
          route: "/history",
          spot: "notebook",
          title: "Your look-backs",
          detail: "The days you’ve written about",
        },
        {
          route: "/notebook",
          spot: "page",
          title: "Your notebook",
          detail: "Thank you notes, memories and your own words",
        },
        {
          route: "/patterns",
          spot: "seedling",
          title: "Patterns",
          detail: "When things come in, and what makes letting go hard",
        },
        {
          route: "/check-in",
          spot: "cup",
          title: "Your monthly check",
          detail: "Five short questions about how things are at home",
        },
      ],
    },
    {
      title: "Other people",
      links: [
        {
          route: "/share",
          spot: "letter",
          title: "Share an update",
          detail: "You write it, check it and send it",
        },
        {
          route: "/help",
          spot: "call",
          title: "Help",
          detail: "People to call or text, and how to find help near you",
        },
      ],
    },
  ],
};
