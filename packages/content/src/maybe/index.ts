/** Every word about the Maybe box (S7): the list, a new box, and the day it comes up. */
import type { DateKey, MaybeAnswer, MaybeBox } from "@clearing/core";
import { daysBetween, formatDate, journalDateFor } from "@clearing/core";
import type { Labels } from "../pause";

export const neededLabels: Labels<"no" | "yes"> = {
  no: { label: "No, nothing" },
  yes: { label: "Yes, I used something" },
};
export const nextLabels: Labels<MaybeAnswer["next"]> = {
  letGo: { label: "Let it go", detail: "You can leave it taped shut." },
  keptSome: { label: "Keep what I want", detail: "Some of it or all of it. The rest can go." },
  waitMore: { label: "Wait a while longer", detail: "Pick another date." },
};

export const maybeWords = {
  title: "Maybe boxes",
  lede: "For things you're not sure about. Close the box, write a date on it, and see if you need it before then.",
  add: "Start a Maybe box",
  dueTitle: "Ready to look at",
  waitingTitle: "Waiting",
  decidedTitle: "Decided",
  noName: "Maybe box",
  opensOn: (date: DateKey) => `Comes up ${formatDate(date)}`,
  outcome: {
    letGo: "You let it go",
    keptSome: "You kept what you wanted",
    waitMore: "Waiting a while longer",
  } satisfies Record<MaybeAnswer["next"], string>,
  empty: {
    title: "No boxes yet",
    body: "When you can't decide about something, put it in a box, close it and write a date on it. By then you'll know more.",
  },

  /** A new box. The Sort session uses the same fields. */
  form: {
    title: "A new Maybe box",
    labelLabel: "What's in it?",
    labelPlaceholder: "For example, spare cables",
    whereLabel: "Where are you putting it?",
    wherePlaceholder: "For example, top of the hall closet",
    dateLabel: "When do you want to be asked about it?",
    month: "In 30 days",
    ownDate: "Pick a day",
    dateError: "Pick a day after today.",
    tip: "Write the date on the outside, big enough to read from the door.",
    save: "Save the box",
    saved: "The box is saved. You don't have to think about it until then.",
  },

  /** The day it comes up. */
  revisit: {
    title: (label: string) => (label ? `Your Maybe box: ${label}` : "Your Maybe box"),
    where: (where: string) => `You put it here: ${where}`,
    neededLabel: "Have you needed anything from it?",
    neededHelp: "Answer before you open it.",
    nextLabel: "What happens to it now?",
    noteLabel: "Anything you noticed?",
    dateLabel: "When do you want to be asked again?",
    save: "Save",
    missing: "Pick one to finish.",
    notNow: "Not today",
  },
  /** For a link to a box that is not on this device. */
  missing: {
    title: "This box isn't here",
    body: "It may have been taken out, or saved on another device.",
    back: "See my Maybe boxes",
  },
  done: "Done",
};

/** What they found out, said plainly. Keeping it and letting it go are both answers. */
export function maybeFinish(
  box: Pick<MaybeBox, "outcome" | "neededAnything" | "journalDate" | "revisitedAt" | "revisitOn">,
): { title: string; body: string } {
  const { outcome, neededAnything, journalDate, revisitedAt, revisitOn } = box;
  const days = revisitedAt === null ? 0 : daysBetween(journalDate, journalDateFor(revisitedAt));
  const without =
    days > 1 ? `You went ${days} days without needing it` : "You haven't needed anything from it";
  if (outcome === "waitMore")
    return {
      title: "It can wait",
      body: neededAnything
        ? `You used something from it, and you want more time. It will come up again on ${formatDate(revisitOn)}.`
        : `${without}, and you want more time. It will come up again on ${formatDate(revisitOn)}.`,
    };
  if (outcome === "keptSome")
    return {
      title: "You kept what you wanted",
      body: neededAnything
        ? "Some of it turned out to be useful, and now you know which. The next step is a place for it to live."
        : `${without}, and you still want it around. That's a good enough reason. The next step is a place for it to live.`,
    };
  return {
    title: "You decided",
    body: neededAnything
      ? "You used something from it, and the rest can go. It can leave whenever suits you."
      : `${without}. Nobody told you that. You found it out for yourself.`,
  };
}
