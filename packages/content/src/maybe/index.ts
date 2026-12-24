/** Every word about the Maybe box (S7): the list, a new box, and the day it comes up. */
import type { DateKey, LeavingPlan, MaybeAnswer, MaybeBox } from "@clearing/core";
import { daysBetween, formatDate, journalDateFor } from "@clearing/core";
import { onDay } from "../pause";
import type { Labels } from "../pause";
import { leavesHow } from "../sort";

export const neededLabels: Labels<"no" | "yes"> = {
  no: { label: "No, nothing" },
  yes: { label: "Yes, I used something" },
};
/** A box they used something from has been opened, so it can't be left closed. */
export const nextLabels = (needed: boolean): Labels<MaybeAnswer["next"]> => ({
  letGo: {
    label: "Let it go",
    detail: needed
      ? undefined
      : "You can leave it closed, unless there may be papers or medicine in it.",
  },
  keptSome: { label: "Keep what I want", detail: "Some of it or all of it." },
  waitMore: { label: "Wait a while longer", detail: "Pick another date." },
});

export const maybeWords = {
  title: "Your Maybe boxes",
  add: "Start a Maybe box",
  change: "Change it",
  /** For a box made by mistake. */
  remove: "Remove from this app",
  confirmRemove: {
    title: "Remove this box from the app?",
    body: "You won’t be asked about it. The real box stays where you put it.",
    yes: "Remove it",
    no: "Leave it here",
  },
  dueTitle: "Ready to look at",
  waitingTitle: "Waiting",
  /** Decided, and still at home. */
  leavingTitle: "On its way out",
  decidedTitle: "Decided",
  noName: "Maybe box",
  opensOn: (date: DateKey, today: DateKey) => `Comes up ${onDay(date, today)}`,
  /** "To donate, tomorrow". Once its day has gone by, the question. */
  leaves: (plan: LeavingPlan, today: DateKey) => {
    const how = leavesHow(plan, today);
    return plan.when < today ? "Has it left?" : `${how[0]!.toUpperCase()}${how.slice(1)}`;
  },
  outcome: {
    letGo: "You let it go",
    keptSome: "You kept what you wanted",
    waitMore: "Waiting a while longer",
  } satisfies Record<MaybeAnswer["next"], string>,
  empty: {
    title: "No boxes yet",
    body: "When you can’t decide about something, put it in a box, close it and write a date on it. By then you’ll know more.",
    /** On a pale label, marked as an example. */
    example: "Spare cables",
  },

  /** A new box. The Sort session uses the same fields. */
  form: {
    title: "A new Maybe box",
    labelLabel: "What do you want to call it?",
    labelPlaceholder: "Such as spare cables",
    whereLabel: "Where are you putting it?",
    wherePlaceholder: "Such as the closet",
    dateLabel: "When do you want to be asked about it?",
    month: "In 30 days",
    ownDate: "Pick a day",
    tip: "Write the name and the date on the outside, big enough to read from the door, or tie on something you can feel. Keep medicine, keys and dated papers out of the box.",
    save: "Save the box",
    savedTitle: "The box is saved",
    saved: "You don’t have to think about it until then.",
  },

  /** The day it comes up. */
  revisit: {
    where: (where: string) => `You put it here: ${where}`,
    /** On a box whose day hasn't come. */
    early: "Look at it now",
    neededLabel: "Have you needed anything from it?",
    neededHelp: "Answer before you open it.",
    nextLabel: "What happens to it now?",
    noteLabel: "Anything you noticed?",
    dateLabel: "When do you want to be asked again?",
    save: "Save",
    missing: "Pick whichever is closest.",
    /** On the button what happens, and aloud once it has. */
    notNow: "Not today, ask me tomorrow",
    putOff: "That’s fine. It will come up again tomorrow.",
  },
  /** After "Let it go": how it leaves, and when. The questions are the ones after a sort. */
  plan: {
    title: "On its way out",
    help: "A box by the door has a way of coming back in.",
  },
  /** For a link to a box that is not on this device. */
  missing: {
    title: "This box isn’t here",
    body: "It may have been removed, or saved on another device.",
    back: "See my Maybe boxes",
  },
  done: "Done",
};

const daysWaited = ({ journalDate, revisitedAt }: Pick<MaybeBox, "journalDate" | "revisitedAt">) =>
  revisitedAt === null ? 0 : daysBetween(journalDate, journalDateFor(revisitedAt));

/** One line about a decided box, for the list. */
export function maybeDecidedLine(
  box: Pick<MaybeBox, "outcome" | "neededAnything" | "journalDate" | "revisitedAt">,
): string {
  const days = daysWaited(box);
  const found = box.neededAnything
    ? " You used something from it."
    : days > 1
      ? ` ${days} days without needing it.`
      : "";
  return `${maybeWords.outcome[box.outcome ?? "letGo"]}.${found}`;
}

/**
 * What they found out, said plainly. Keeping it and letting it go are both answers. `leaves` is
 * there for a box with a plan that is still at home.
 */
export function maybeFinish(
  box: Pick<
    MaybeBox,
    "outcome" | "neededAnything" | "journalDate" | "revisitedAt" | "revisitOn" | "letGoPlan"
  >,
  today: DateKey,
): { title: string; body: string; leaves?: string } {
  const { outcome, neededAnything, revisitOn, letGoPlan } = box;
  const days = daysWaited(box);
  const without =
    days > 1 ? `You went ${days} days without needing it` : "You haven’t needed anything from it";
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
        : `${without}, and you still want it around. That’s a good enough reason. The next step is a place for it to live.`,
    };
  const leaves =
    letGoPlan && !letGoPlan.done && letGoPlan.when >= today
      ? `The box: ${leavesHow(letGoPlan, today)}.`
      : undefined;
  return {
    title: "You decided",
    body: neededAnything
      ? `You used something from it, and the rest can go.${letGoPlan ? "" : " It can leave whenever suits you."}`
      : `${without}. Nobody told you that. You found it out for yourself.`,
    leaves,
  };
}
