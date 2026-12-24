/**
 * Words for the "All tools" page (`/tools`), grouped by what someone is trying to do. What has a tab
 * of its own (Learn, Rooms, the Notebook, the woods) isn't here.
 */
import type { SpotName } from "../course/types";
import { maybeWords } from "../maybe";
import { notebookWords } from "../notebook";
import { onramp } from "../onramp";
import { waitingWords } from "../pause";
import { letterWords } from "../safety/letter";

export interface ToolLink {
  route: string;
  title: string;
  detail: string;
  /** The drawing beside it. Each one is used once on the page. */
  spot: SpotName;
}

export const tools: {
  title: string;
  groups: { title: string; links: ToolLink[] }[];
} = {
  title: "All tools",
  groups: [
    {
      title: "Right now",
      links: [
        {
          route: "/pause",
          spot: "bag",
          title: "Something is tempting me",
          detail: "A question or two before you decide",
        },
        {
          route: "/sort",
          spot: "drawer",
          title: "Sort a small area",
          detail: "One spot, a few minutes",
        },
        {
          route: "/reframes",
          spot: "hands",
          title: "I’m stuck on one thing",
          detail: "Thoughts that can help",
        },
      ],
    },
    {
      title: "Things not decided yet",
      links: [
        {
          route: "/pause/waiting",
          spot: "priceTag",
          title: waitingWords.title,
          detail: "To decide, or on its way out",
        },
        {
          route: "/maybe",
          spot: "box",
          title: maybeWords.title,
          detail: "For “not sure yet”, with a date",
        },
      ],
    },
    {
      title: "Your home",
      links: [
        {
          route: "/safety",
          spot: "alarm",
          title: "Your safety list",
          detail: "Doors, paths, stove, heaters and alarms",
        },
        {
          route: "/safety/letter",
          spot: "letter",
          title: letterWords.title,
          detail: letterWords.row,
        },
      ],
    },
    {
      title: "How it’s going",
      links: [
        {
          route: "/roadmap",
          spot: "path",
          title: onramp.roadmap.title,
          detail: "One at a time, in your order",
        },
        {
          route: "/check-in",
          spot: "calendar",
          title: "Your monthly check",
          detail: "Five short questions",
        },
        {
          route: "/patterns",
          spot: "glasses",
          title: "Patterns",
          detail: "From what you’ve written down",
        },
        {
          route: "/notebook/rule",
          spot: "door",
          title: notebookWords.rule.title,
          detail: "Decided once, for next time",
        },
      ],
    },
    {
      title: "Other people",
      links: [
        {
          route: "/share",
          spot: "chairs",
          title: "Share an update",
          detail: "You write it and send it",
        },
        {
          route: "/help",
          spot: "call",
          title: "Help",
          detail: "People to call or text",
        },
        {
          route: "/settings/who",
          spot: "vine",
          title: "Someone I live with keeps things too",
          detail: "The part of Clearing for helping them",
        },
      ],
    },
  ],
};
