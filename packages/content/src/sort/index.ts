/** Every word in the Sort session (S4). */
import { howItWent, VERY_HARD_END } from "@clearing/core";
import type {
  DateKey,
  HowItWent,
  LeavingPlan,
  PilesSaid,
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

/** "A bit of everything" is first and chosen. The rest are in the order of core's ladder. */
export const categoryLabels: Labels<SortCategory> = {
  mixed: { label: "A bit of everything", detail: "Whatever is in that spot" },
  rubbish: { label: "Trash", detail: "Wrappers, broken bits, empty bottles" },
  junkMail: { label: "Junk mail", detail: "Flyers, old catalogs, envelopes" },
  packaging: { label: "Boxes and packaging", detail: "Cardboard, jars, bags, wrapping" },
  expiredFood: { label: "Expired food", detail: "Cans, spices, the back of the fridge" },
  clothes: { label: "Clothes", detail: "Things that don’t fit, spares, old shoes" },
  kitchen: { label: "Kitchen things", detail: "Mugs, pans, lids, gadgets" },
  papers: { label: "Papers", detail: "Letters, bills, receipts, magazines" },
  books: { label: "Books", detail: "Read, started, or saved for one day" },
  electronics: { label: "Cables and electronics", detail: "Chargers, old phones, remotes" },
  tools: { label: "Tools and hardware", detail: "Screws, spare parts, hand tools" },
  craft: { label: "Craft and hobby things", detail: "Yarn, fabric, kits, fishing gear" },
  furniture: { label: "Furniture", detail: "A chair to fix, a spare table, lamps" },
  gifts: { label: "Gifts", detail: "Things people gave you" },
  keepsakes: { label: "Keepsakes", detail: "Photos, letters, things that were someone’s" },
};
export const pileLabels: Labels<SortPile> = {
  keep: { label: "Keep", detail: "It stays, and gets a place." },
  letGo: { label: "Let go", detail: "Donate, give, recycle or trash." },
  maybe: { label: "Maybe", detail: "Not sure yet. A box with a date." },
};
export const wayLabels: Labels<WayOut> = {
  donate: { label: "Donate it" },
  giveTo: { label: "Give it to someone" },
  putOut: { label: "Post it for free, or put it out with a sign" },
  recycle: { label: "Recycle it" },
  bin: { label: "Put it in the trash" },
  sell: { label: "Sell it", detail: "If it hasn’t sold by that day, you can donate it." },
  return: { label: "Take it back to the store" },
};
/** The same seven, after what it is: "The let-go pile: to donate". */
export const wayPhrase: Record<WayOut, string> = {
  donate: "to donate",
  giveTo: "to give to someone",
  putOut: "to give away for free",
  recycle: "to recycle",
  bin: "for the trash",
  sell: "to sell",
  return: "to take back to the store",
};
/** "to donate, tomorrow": how something leaves, and when. */
export const leavesHow = ({ way, when }: Pick<LeavingPlan, "way" | "when">, today: DateKey) =>
  way ? `${wayPhrase[way]}, ${onDay(when, today)}` : onDay(when, today);

/** What a day says about the piles of a sort (`pilesSaid` in core). */
export const pileWords = {
  /** Their own words for it, or where it came from. The basket is still there: some of it left. */
  out: ({ what, from }: Pick<PilesSaid, "what" | "from">) => what || pileWords.some(from),
  some: (from: string) => (from ? `Some things from “${from}”` : "Some things you sorted"),
  keptToo: "You kept some of it too.",
};

export const minutesLabel = (minutes: number) =>
  `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;

/** Why this length is on offer. It is an offer: once they pick another, it goes away. */
export function suggestionLine({ minutes, reason, idea }: SortSuggestion): string {
  switch (reason) {
    case "first":
      return "Start tiny. Two minutes counts the same as a long one.";
    case "afterShort":
      return "You’ve done two minutes. Ten is a good next size.";
    case "again":
      return "The same again is a good plan. Things tend to settle when you repeat them.";
    case "longer":
      return `The last two like this ended fairly calm. If you like, try ${minutesLabel(minutes)} this time.`;
    case "harder":
      return `The last two like this ended fairly calm. If you like, the next kind to try is ${kindInside(idea ?? "mixed")}.`;
    case "shorter":
      return "A shorter one this time, if you like.";
    case "gentler":
      return "Last time was a hard one, so here’s a shorter one. That isn’t going backward.";
    case "easeIn":
      return "Here’s a short one to ease back in.";
  }
}
const kindInside = (category: SortCategory) => categoryLabels[category].label.toLowerCase();

/* ---------------------------------------------------------------------- places */

/** What a spot is called: their words for it, or the room it is in. Blank when they gave neither. */
export const placeName = (place: { area: string }, roomName?: string) =>
  place.area.trim() || roomName?.trim() || "";

/** "3 minutes so far". */
const soFar = (minutes: number) =>
  minutes < 1 ? "Under a minute so far" : `${minutesLabel(minutes)} so far`;

/** A spot they began and left (`startedPlaces` in core), wherever it is offered. The name is its title. */
export const startedWords = {
  /** Over the list in the next sort. */
  title: "Go on with",
  /** Under the name, where they pick an area and in its room. It asks nothing. */
  line: ({ minutes }: { minutes: number }) =>
    minutes < 1 ? "Started, under a minute so far" : `Started, ${soFar(minutes)}`,
  /** The same number after "You started sorting". */
  soFar: ({ minutes }: { minutes: number }) => `${soFar(minutes)}.`,
  finished: (name: string) => `“${name}” is finished`,
  /** Once it is off the list. */
  gone: (name: string) => `“${name}” is off this list.`,
  putBack: "Put it back",
};

/** What they wrote after a sort, each under the question it answers. */
export const sortNotes = ({ hardest, easier }: Pick<SortSession, "hardest" | "easier">) =>
  [
    { label: sortWords.notes.hardestLabel, text: hardest.trim() },
    { label: sortWords.notes.easierLabel, text: easier.trim() },
  ].filter((note) => note.text);

/* --------------------------------------------------------------------- the steps */

export const sortWords = {
  ...flowWords,
  resume: {
    title: "You started sorting",
    /** What they did there is kept either way, and the spot is on the list where they pick one. */
    body: "If you pick another spot, this one will wait for you.",
    /** For one they put down while sorting: a new, short start (`sortMinutes` in core). */
    carryOnFor: (minutes: number) => `Go on for ${minutesLabel(minutes)}`,
    carryOn: "Go on from there",
    startOver: "Pick another spot",
  },
  /** For one that never got as far as sorting. */
  resumeEarly: {
    ...flowWords.resume,
    title: "You started sorting",
    body: "You can go on from there, or start over.",
  },

  area: {
    title: "Pick one small area",
    help: "One bag, one shelf, one corner of a table. Pick a spot you can reach with your feet on clear floor.",
    areaLabel: "Where?",
    areaPlaceholder: "Such as a drawer",
    roomLabel: "Which room is it in?",
    /** "10 minutes, a bit of everything": one row, with the way to change both. */
    size: (minutes: number, category: SortCategory) =>
      `${minutesLabel(minutes)}, ${kindInside(category)}`,
    change: "Change",
    /** What the row says to someone who listens. */
    changeSize: (size: string) => `Change: ${size}`,
    sizeTitle: "How long, and what kind?",
    minutesLabel: "About how long?",
    categoryLabel: "What kind of things?",
    sizeDone: "Done",
  },
  guess: {
    /** Over the title: "Workbench, 10 minutes". */
    over: (name: string, minutes: number) =>
      [name, minutesLabel(minutes)].filter(Boolean).join(", "),
    title: "Guess how it will feel",
    help: "How uncomfortable will it be? You can also start without a guess.",
    ratingLabel: "Your guess",
    low: "not at all",
    high: "the most I can imagine",
    next: "Start sorting",
  },
  /** Up for ten minutes or more, and read from a step away. */
  sorting: {
    title: "Put each thing in a pile",
    /** Before the first pile, and true everywhere: in a hall, on a path, on a floor with no space. */
    help: "Use three bags, a bed or a table, not the floor. Start with something easy.",
    /** What the list of the three is called, for whoever can't see it. */
    pilesLabel: "The three piles",
    timeSpoken: soFar,
    pausedAt: (minutes: number) => (minutes < 1 ? "Paused" : `Paused at ${minutesLabel(minutes)}`),
    pauseTime: "Pause",
    startTime: "Go on",
    /** Takes the place of the title once the time they picked has gone by. Said aloud as well. */
    timeReached: {
      title: (minutes: number) => `That’s your ${minutesLabel(minutes)}`,
      help: "Stop here, or keep going if you want to.",
    },
    /** One row for all of it. */
    helpWith: {
      open: "Help with this",
      detail: "A thing you’re stuck on, tips, and what to be careful with",
      tipsTitle: "A few tips",
    },
    tips: [
      "Take from the top of a pile. Leave anything heavy, or higher than your shoulder.",
      "For each thing you keep, ask where it will live.",
      "If it’s the same kind of thing as the last one, use the same answer.",
      "If you go around in circles on something, it’s a Maybe.",
      "Feeling bad for a while is normal. It tends to rise, and then ease.",
    ],
    stuck: "I’m stuck on one thing",
    stuckDetail: "Some ways to look at it",
    done: "I’m done sorting",
    tooMuch: {
      open: "It’s too much right now",
      title: "You can stop here",
      body: "Put down whatever is in your hand. Nothing else has to be decided today. Stopping counts the same as finishing.",
      stop: "Stop for today",
      /** Stops the time and leaves the screen up. */
      rest: "Take a break",
    },
  },
  /** One thing they can't decide about, in the middle of a sort. */
  stuck: {
    ask: "What makes it hard?",
    /** Never further than one press away: see `keepFirst` in screens/sort/help-sheet. */
    keep: {
      title: "You can keep this",
      body: "Put it with the things that stay, and go on to the next one. Keeping it is a decision too.",
    },
  },
  after: {
    title: "How was it?",
    help: "How uncomfortable did it get, and how is it now?",
    peakLabel: "Hardest moment",
    endLabel: "Right now",
    low: "not at all",
    high: "the most I can imagine",
    toEnd: "Finish here",
    /** Under the glasses while the second is still high (`isStillHard`), with a link to Help. */
    stillHard: "That’s a lot to be feeling. Take your time. There’s help here if you want it.",
    helpLink: "See ways to get help",
  },
  piles: {
    title: "Which piles do you have?",
  },
  notes: {
    title: "What did you notice?",
    /** Where it goes is said, because that is where they will look for it. */
    help: "They’re kept with this day and with the room.",
    hardestLabel: "What was hardest?",
    hardestPlaceholder: "Such as a blue cup",
    easierLabel: "What was easier than you expected?",
    easierPlaceholder: "Such as odd socks",
    beliefsLabel: "What made it hard? Pick any that fit.",
    save: "Save",
  },
  plan: {
    title: "The let-go pile",
    help: "A pile by the door has a way of coming back in.",
    whenLabel: "When?",
    wayLabel: "How does it leave?",
    whatLabel: "What was in it, in a word or two?",
    whatPlaceholder: "Such as old towels",
    today: "Today",
    tomorrow: "Tomorrow",
    week: "In a week",
    ownDate: "Pick a day",
    next: "Save the plan",
    /** On a press of the button above before there is a way out. */
    missing: "Pick how it leaves first.",
    skip: "No plan for now",
  },
  maybe: {
    title: "The Maybe box",
    help: "Close it and put it out of the way. You’ll be asked about it on its day.",
    next: "Save the box",
    skip: "No box this time",
  },
  /** The last page. What they were not asked is offered there, one thing at a time. */
  done: {
    /** The guess and what happened, as glasses of water. */
    guess: "Your guess",
    hardest: "Hardest moment",
    now: "Right now",
    offer: {
      after: { title: "Say how it was", detail: "How it felt, and which piles you have" },
      notes: { title: "Write a few words about it", detail: "What was hardest, what was easier" },
    },
    /** A box to tick, on the way out. Not there after "too much": then the spot is kept anyway. */
    unfinished: "There’s more to do here",
    unfinishedDetail: "This spot will be offered again.",
    button: "Done",
  },
};

/* ------------------------------------------------------------------- the finish */

/** What happened, said plainly whichever way it went: the guess first, then where it got to. */
export const howItWentLine = ({ predicted, peak, end, eased }: HowItWent): string =>
  [guessedLine(predicted, peak), end === null || !eased ? "" : landed(eased, end)]
    .filter(Boolean)
    .join(" ");

/**
 * The same for a saved sort, on any page of any day: the end of the sort, the look-back, the
 * notebook. A hard one gets the kinder words everywhere. Blank when they never said how it was.
 */
export function sortFeltLine(sort: Pick<SortSession, "predicted" | "peak" | "end">): string {
  const went = howItWent(sort);
  return went ? howItWentLine(went) : "";
}

/** Their guess beside the hardest moment, for a page with room for no more than that. */
export function guessedLine(guess: Rating10 | null, hardest: Rating10): string {
  if (guess === null) return `The hardest moment was ${hardest}.`;
  if (hardest < guess)
    return `You guessed ${guess}. The hardest moment was ${hardest}, so it was easier than you expected.`;
  if (hardest === guess) return `You guessed ${guess}, and that’s what the hardest moment was.`;
  return `You guessed ${guess}, and it got up to ${hardest}. It was harder than you expected, and that’s worth knowing.`;
}

/** From here up, a number at the end is still a lot to feel, and the words don't call it easy. */
const STILL_A_LOT = 5;

/** Nothing here makes a small step sound like a big one, or a high number sound like calm. */
function landed(eased: NonNullable<HowItWent["eased"]>, end: Rating10): string {
  const high = end >= STILL_A_LOT;
  switch (eased) {
    case "lot":
      return high
        ? `It had come down to ${end} by the end. It often goes on easing after you stop.`
        : `By the end it had come down to ${end}.`;
    case "little":
      return high
        ? `It eased a little, to ${end}. That’s still a lot to feel. It often goes on easing after you stop.`
        : `It eased a little, to ${end}.`;
    case "stayed":
      return high
        ? "It was still there at the end. Sometimes it takes longer than one sort to ease, and you stayed with it."
        : end
          ? "It stayed about there."
          : "";
    case "rose":
      return high
        ? "It was at its hardest at the end. That can happen when you’re tired, and stopping was a good choice."
        : "It was at its hardest at the end.";
  }
}

type Finished = Pick<
  SortSession,
  "predicted" | "peak" | "end" | "stoppedEarly" | "letGoPlan" | "maybeBoxId"
>;

/**
 * The last screen. It opens the same way whatever was kept or let go, then says what comes next.
 * `rest`: they stopped because it was too much, so there is only the kind part.
 */
export function sortFinish(
  session: Finished,
  piles: readonly SortPile[],
  today: DateKey,
  rest = false,
): { title: string; body: string[]; offerHelp: boolean } {
  const went = howItWent(session);
  const stillHard = isStillHard(session.end);
  const body = [
    rest
      ? "You picked one small area, you worked on it, and you stopped when you needed to."
      : session.stoppedEarly
        ? "You picked one small area, you worked on it, and you stopped when you were ready. That’s the practice."
        : "You picked one small area, and you sorted. That’s the practice.",
  ];
  if (rest && !went) body.push("Now something warm to drink, if you like. The piles can wait.");
  if (went) body.push(howItWentLine(went));
  body.push(...pileLines(session, piles, today));
  if (stillHard)
    body.push(
      "Be easy on yourself now: something warm to drink, or someone to call. Next time can be smaller.",
    );
  return {
    title: stillHard ? "That was a hard one" : "That’s enough for today",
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
  if (letGoPlan) lines.push(`The let-go pile: ${leavesHow(letGoPlan, today)}.`);
  else if (piles.includes("letGo")) lines.push("The let-go pile can leave whenever suits you.");
  if (maybeBoxId)
    lines.push("The Maybe box will come up on its day. You don’t have to remember it.");
  else if (piles.includes("maybe"))
    lines.push("Some of it is still a maybe. Not knowing yet is an answer too.");
  if (!lines.length && piles.includes("keep"))
    lines.push("What you kept, you kept on purpose. That’s deciding too.");
  return lines;
}
