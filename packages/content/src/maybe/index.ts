/** Every word about the Maybe box (S7): the list, a new box, and the day it comes up. */
import type { DateKey, LeavingPlan, MaybeAnswer, MaybeBox } from "@clearing/core";
import { daysBetween, formatDate, journalDateFor } from "@clearing/core";
import { onDay } from "../pause";
import type { Labels } from "../pause";
import { fromWhere, lastDayLine, leavesHow, leavingWords, saysWhere } from "../sort";

/** The answers to `neededLabel`, on Today and on its own page. */
export const neededLabels: Labels<"no" | "yes"> = {
  no: { label: "No, nothing" },
  yes: { label: "Yes, I did" },
};
/**
 * What happens to it. Someone who needed something from it wants that out first. A box they used
 * something from has been opened, so it can't be left closed.
 */
export function nextLabels(needed: boolean): Labels<MaybeAnswer["next"]> {
  const keptSome = { label: "Take it out and keep it", detail: "Some of it or all of it." };
  const waitMore = { label: "Wait a while longer", detail: "Pick another date." };
  const letGo = {
    label: "Let it go",
    detail: needed
      ? undefined
      : "You can leave it closed, unless there may be papers or medicine in it.",
  };
  return needed ? { keptSome, letGo, waitMore } : { letGo, keptSome, waitMore };
}
/** After "Take it out and keep it". */
export const restLabels: Labels<MaybeAnswer["next"]> = {
  letGo: { label: "It can go", detail: "On a day you pick." },
  waitMore: { label: "It stays in the box", detail: "Pick another date." },
  keptSome: { label: "Nothing is left in it" },
};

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
  /**
   * The question of its day, wherever the box itself isn't in sight: "Your Maybe box, from beside the
   * bed", and under that the question. So a long name never pushes it off a card.
   */
  ask: (name: string) => {
    const box = name.trim();
    const detail = maybeWords.revisit.neededHelp;
    if (!box) return { title: "Did you need anything in your Maybe box?", detail };
    return {
      label: `Your Maybe box, ${saysWhere(box) ? fromWhere(box) : `“${box}”`}`,
      title: maybeWords.revisit.neededLabel,
      detail,
    };
  },
  opensOn: (date: DateKey, today: DateKey) => `Comes up ${onDay(date, today)}`,
  /** "To donate, tomorrow". Once its day has gone by, the question. */
  leaves: (plan: LeavingPlan, today: DateKey) => leavingWords.line(plan, today),
  outcome: {
    letGo: "You let it go",
    keptSome: "You kept what you wanted",
    waitMore: "Waiting a while longer",
  } satisfies Record<MaybeAnswer["next"], string>,
  /** They took some of it out, and let the rest go. */
  keptAndGone: "You kept what you wanted, and let the rest go",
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
    /** `letter` is the day of an inspection or a hearing, and the box comes up the day before. */
    beforeLetter: (letter: DateKey) =>
      `The day before ${formatDate(letter, { month: "long", day: "numeric" })}`,
    ownDate: "Pick a day",
    tip: "Write the name and the date on the outside, big enough to read from the door. If that’s hard to see, tie on something you can feel. Keep medicine, keys and dated papers out of the box.",
    save: "Save the box",
    savedTitle: "The box is saved",
    saved: "You don’t have to think about it until then.",
  },

  /** The day it comes up. */
  revisit: {
    where: (where: string) => `You put it here: ${where}`,
    /** On a box whose day hasn't come. */
    early: "Look at it now",
    neededLabel: "Did you need anything in it?",
    neededHelp: "Try to answer before you look.",
    nextLabel: "What happens to it now?",
    restLabel: "And the rest?",
    noteLabel: "Anything you noticed?",
    dateLabel: "When do you want to be asked again?",
    save: "Save",
    missing: "Pick whichever is closest.",
    /** The same on Today and on its own page. `putOff` is said once. */
    notToday: "Not today",
    putOff: "That’s fine. It will be here tomorrow.",
  },
  /** After "Let it go": how it leaves, and when. The questions are the ones after a sort. */
  plan: {
    title: "On its way out",
    help: "It’s easier to take it out soon.",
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
  box: Pick<MaybeBox, "outcome" | "neededAnything" | "journalDate" | "revisitedAt" | "tookOut">,
): string {
  if (box.tookOut) return `${maybeWords.keptAndGone}.`;
  const days = daysWaited(box);
  const found = box.neededAnything
    ? " You used something from it."
    : days > 1
      ? ` ${days} days without needing it.`
      : "";
  return `${maybeWords.outcome[box.outcome ?? "letGo"]}.${found}`;
}

/**
 * What they decided, and what comes of it. Keeping it and letting it go are both answers. How it
 * leaves is there for a box with a plan that is still at home.
 */
export function maybeFinish(
  box: Pick<
    MaybeBox,
    | "outcome"
    | "neededAnything"
    | "journalDate"
    | "revisitedAt"
    | "revisitOn"
    | "letGoPlan"
    | "tookOut"
  >,
  today: DateKey,
): { title: string; lines: string[] } {
  const { outcome, neededAnything, revisitOn, letGoPlan, tookOut } = box;
  const days = daysWaited(box);
  const without =
    days > 1 ? `You went ${days} days without needing it.` : "You didn’t need anything in it.";
  const again = `comes up again on ${formatDate(revisitOn)}.`;
  if (outcome === "waitMore")
    return tookOut
      ? { title: maybeWords.outcome.keptSome, lines: [`The rest ${again}`] }
      : { title: "It can wait", lines: [`It ${again}`] };
  if (outcome === "keptSome")
    return {
      title: maybeWords.outcome.keptSome,
      lines: [
        ...(neededAnything
          ? []
          : [`${without} You still want it, and that’s a good enough reason.`]),
        "Next, give it a place where you’ll see it, or use it.",
      ],
    };
  const it = tookOut ? "The rest" : "The box";
  const lines = neededAnything || tookOut ? [] : [without];
  if (!letGoPlan) lines.push(`${it} can leave whenever suits you.`);
  // Once the day has gone by, the question stands there instead: see `leavingWords`.
  else if (!letGoPlan.done && letGoPlan.when >= today)
    lines.push(
      [`${it}: ${leavesHow(letGoPlan, today)}.`, lastDayLine(letGoPlan, today, false)]
        .filter(Boolean)
        .join(" "),
    );
  return { title: tookOut ? maybeWords.outcome.keptSome : "It can go", lines };
}
