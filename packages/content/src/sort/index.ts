/** Every word in the Sort session (S4) and the let-go plans it leaves behind. */
import { discomfortGap, VERY_HARD_END } from "@clearing/core";
import type {
  DateKey,
  DiscomfortGap,
  Rating10,
  SortCategory,
  SortPile,
  SortSession,
  SortSuggestion,
  WayOut,
} from "@clearing/core";
import { flowWords, onDay } from "../pause";
import type { Labels } from "../pause";

/* ------------------------------------------------------------- lists of choices */

export const categoryLabels: Labels<SortCategory> = {
  rubbish: { label: "Trash", detail: "Wrappers, broken bits, empty bottles" },
  packaging: { label: "Boxes and packaging", detail: "Cardboard, jars, bags, wrapping" },
  junkMail: { label: "Junk mail", detail: "Flyers, old catalogs, envelopes" },
  expiredFood: { label: "Out-of-date food", detail: "Cans, spices, the back of the fridge" },
  clothes: { label: "Clothes", detail: "Things that don't fit, spares, worn-out shoes" },
  kitchen: { label: "Kitchen things", detail: "Mugs, pans, lids, gadgets" },
  books: { label: "Books", detail: "Read, half-read and one day" },
  electronics: { label: "Cables and electronics", detail: "Chargers, old phones, remotes" },
  craft: { label: "Craft and hobby things", detail: "Yarn, fabric, tools, paint" },
  papers: { label: "Papers", detail: "Letters, bills, receipts, magazines" },
  gifts: { label: "Gifts", detail: "Things people gave you" },
  keepsakes: { label: "Keepsakes", detail: "Photos, letters, things that were someone's" },
  mixed: { label: "A bit of everything", detail: "Whatever is in that spot" },
};
export const pileLabels: Labels<SortPile> = {
  keep: { label: "Keep", detail: "It has a place to live." },
  letGo: { label: "Let go", detail: "Donate, give, recycle or throw out." },
  maybe: { label: "Maybe", detail: "Not sure yet. It goes in a box with a date." },
};
export const wayLabels: Labels<WayOut> = {
  donate: { label: "Donate it" },
  giveTo: { label: "Give it to someone" },
  recycle: { label: "Recycle it" },
  bin: { label: "Put it in the trash" },
  sell: { label: "Sell it", detail: "If it hasn't sold by that day, you can donate it." },
  return: { label: "Take it back to the store" },
};
/** The same six, after "The let-go pile:". */
const wayPhrase: Record<WayOut, string> = {
  donate: "to donate",
  giveTo: "to give to someone",
  recycle: "to recycle",
  bin: "for the trash",
  sell: "to sell",
  return: "to take back to the store",
};
export const minutesLabel = (minutes: number) => `${minutes} minutes`;

/** Why this session is on offer. It is an offer: `sortWords.area.anyKind` always goes with it. */
export function suggestionLine({ category, minutes, reason }: SortSuggestion): string {
  const kind = categoryLabels[category].label.toLowerCase();
  switch (reason) {
    case "first":
      return "Start tiny: two minutes, with things that carry the least feeling.";
    case "afterShort":
      return "You've done the two-minute one. Ten minutes is a good next size.";
    case "again":
      return "The same again is a good plan. Things tend to settle when you repeat them.";
    case "longer":
      return `The last two like this ended fairly calm. If you like, try ${minutesLabel(minutes)} this time.`;
    case "harder":
      return `The last two like this ended fairly calm. If you like, the next kind to try is ${kind}.`;
    case "gentler":
      return "Last time was a hard one, so here's something gentler. That isn't going backward.";
    case "easeIn":
      return "Here's a short one to ease back in.";
  }
}

/* --------------------------------------------------------------------- the steps */

export const sortWords = {
  ...flowWords,
  name: "Sort a small area",
  resume: { ...flowWords.resume, title: "You have a session open" },

  area: {
    title: "Pick one small area",
    help: "One bag, one shelf, one corner of a table. Small is the right size.",
    areaLabel: "Where?",
    areaPlaceholder: "For example, the kitchen drawer",
    roomLabel: "Which room is it in?",
    categoryLabel: "What kind of things?",
    minutesLabel: "About how long?",
    anyKind: "That's an idea, not a rule. Pick whatever suits you today.",
  },
  guess: {
    title: "How uncomfortable will it be?",
    help: "Take a guess. Afterward, you can see how close it was.",
    ratingLabel: "Your guess",
    low: "not at all",
    high: "the most I can imagine",
    missing: "Pick a number to start. A rough guess is fine.",
    next: "Start sorting",
  },
  sorting: {
    title: "One thing at a time",
    steps: [
      "Pick up one thing. The easiest one you can see is a good start.",
      "Decide: keep, let go or maybe.",
      "Put it in its pile, and pick up the next.",
    ],
    pilesTitle: "The piles",
    tipsTitle: "If it helps",
    tips: [
      "For each thing you keep, ask where it will live.",
      "If it's the same kind of thing as the last one, use the same answer.",
      "If you go around in circles on something, it's a Maybe. Put it in the box and move on.",
      "Feeling bad for a while is normal. It tends to rise, and then ease.",
    ],
    timeLabel: "Time so far",
    timeSpoken: (minutes: number) =>
      minutes < 1
        ? "Less than a minute so far"
        : `${minutes} ${minutes === 1 ? "minute" : "minutes"} so far`,
    pauseTime: "Pause the time",
    startTime: "Start the time again",
    /** Appears quietly once the planned time has gone by. No sound. */
    timeReached: "You've done the time you picked. Stop here, or keep going if you want to.",
    anyTime: "You can stop at any point. A short session counts the same as a long one.",
    stuck: "I'm stuck on one thing",
    done: "I'm done sorting",
  },
  after: {
    title: "How was it?",
    help: "Think back to the hardest moment, then notice how you are now.",
    peakLabel: "How uncomfortable was the hardest moment?",
    endLabel: "How uncomfortable is it right now?",
    low: "not at all",
    high: "the most I can imagine",
    pilesLabel: "Which piles do you have? Pick any that fit.",
    toEnd: "Finish here",
    /** Under the second rating while it is still high (`isStillHard`), with a link to Help. */
    stillHard: "That's a lot to be feeling. Take your time. There's help here if you want it.",
    helpLink: "See ways to get help",
  },
  notes: {
    title: "What did you notice?",
    help: "A few words for later. Skip it if you're tired.",
    hardestLabel: "What was hardest?",
    hardestPlaceholder: "For example, the blue bowl",
    easierLabel: "What was easier than you expected?",
    easierPlaceholder: "For example, the odd socks",
    beliefsLabel: "What made it hard? Pick any that fit.",
    helpedLabel: "Did one of these thoughts help?",
  },
  plan: {
    title: "Where does the let-go pile go?",
    help: "A pile by the door has a way of coming back in. Pick how it leaves, and when.",
    wayLabel: "How does it leave?",
    whenLabel: "When?",
    today: "Today",
    tomorrow: "Tomorrow",
    week: "In a week",
    ownDate: "Pick a day",
    dateError: "Pick a day, or choose no plan for now.",
    next: "Save the plan",
    skip: "No plan for now",
  },
  maybe: {
    title: "Give the Maybe box a date",
    help: "Close it, write the date on it, and put it out of the way. You'll be asked about it once, on that day.",
    next: "Save the box",
    skip: "No box this time",
  },
};

/* ------------------------------------------------------------------- the finish */

/** The guess against what happened, said plainly whichever way it went. */
export function gapLine({ predicted, peak, end, easierBy, fellBy }: DiscomfortGap): string {
  const landed = fellBy && end !== null ? ` By the end it had come down to ${end}.` : "";
  if (easierBy > 0)
    return `You guessed ${predicted}. The hardest moment was ${peak}, so it was easier than you expected.${landed}`;
  if (easierBy === 0)
    return `You guessed ${predicted}, and the hardest moment was ${peak}.${landed}`;
  return `You guessed ${predicted}, and it got up to ${peak}. It was harder than you expected, and that's worth knowing.${landed}`;
}

type Finished = Pick<
  SortSession,
  "predicted" | "peak" | "end" | "stoppedEarly" | "letGoPlan" | "maybeBoxId"
>;

/** The last screen. It opens the same way whatever was kept or let go, then says what comes next. */
export function sortFinish(
  session: Finished,
  piles: readonly SortPile[],
  today: DateKey,
): { title: string; body: string[]; offerHelp: boolean } {
  const gap = discomfortGap(session);
  const stillHard = isStillHard(session.end);
  const body = [
    session.stoppedEarly
      ? "You picked one small area, you sorted, and you stopped when you were ready. That's the practice."
      : "You picked one small area, and you sorted. That's the practice.",
  ];
  if (gap) body.push(gapLine(gap));
  body.push(...pileLines(session, piles, today));
  if (stillHard)
    body.push(
      "Be easy on yourself now: something warm to drink, or someone to call. Next time can be smaller.",
    );
  return {
    title: stillHard ? "That was hard, and you did it" : "That's enough for today",
    body,
    offerHelp: stillHard,
  };
}
export const isStillHard = (end: Rating10 | null): boolean => end !== null && end >= VERY_HARD_END;

function pileLines(
  { letGoPlan, maybeBoxId }: Finished,
  piles: readonly SortPile[],
  today: DateKey,
): string[] {
  const lines: string[] = [];
  if (letGoPlan)
    lines.push(`The let-go pile: ${wayPhrase[letGoPlan.way]}, ${onDay(letGoPlan.when, today)}.`);
  else if (piles.includes("letGo")) lines.push("The let-go pile can leave whenever suits you.");
  if (maybeBoxId)
    lines.push("The Maybe box will come up on its day. You don't have to remember it.");
  else if (piles.includes("maybe"))
    lines.push("Some of it is still a maybe. Not knowing yet is an answer too.");
  if (!lines.length && piles.includes("keep"))
    lines.push("What you kept, you kept on purpose. That's deciding too.");
  return lines;
}
export const sortFinishDone = "Done";

/* ------------------------------------------------------- the pile that is leaving */

export const letGoPlanWords = {
  title: "Let-go pile",
  /** "Hall shelf: to donate, tomorrow". */
  line: (area: string, way: WayOut, when: DateKey, today: DateKey) =>
    `${area || "Your last session"}: ${wayPhrase[way]}, ${when < today ? "ready when you are" : onDay(when, today)}`,
  done: "It's gone",
  later: "Another day",
  laterDate: "Which day?",
  doneReply: "It's out of the house. You saw it through.",
};
