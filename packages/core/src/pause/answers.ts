/** The questions of "A few more questions", and what the answers add up to. */
import type { PauseAnswer, PauseQuestionId, PauseRecord, PauseVerdict } from "../types";

/** The ones that weigh. "Where would it live" comes first: it is the one they can picture. */
export const PAUSE_QUESTIONS: readonly PauseQuestionId[] = [
  "whereLive",
  "alreadyHave",
  "useSoon",
  "canPay",
  "getLater",
  "helpsGoal",
];

type Answers = Partial<Record<PauseQuestionId, PauseAnswer>>;

/** The answers, with "where would it live" filled in when they named a spot. */
export function answersOf(draft: Pick<PauseRecord, "answers" | "homeSpot">): Answers {
  if (draft.answers.whereLive || !draft.homeSpot.trim()) return draft.answers;
  return { ...draft.answers, whereLive: "yes" };
}

export type VerdictReason =
  | "useSoon"
  | "hasSpot"
  | "noneLikeIt"
  | "helpsGoal"
  | "haveOne"
  | "notSoon"
  | "noSpot"
  | "canGetLater"
  | "cantGetLater"
  | "notGoal"
  | "canPay"
  | "cantPay"
  | "replacesLost";

type Reasons = Partial<Record<PauseAnswer, VerdictReason>>;
const FOR: Partial<Record<PauseQuestionId, Reasons>> = {
  useSoon: { yes: "useSoon" },
  whereLive: { yes: "hasSpot" },
  alreadyHave: { no: "noneLikeIt" },
  helpsGoal: { yes: "helpsGoal" },
};
const AGAINST: Partial<Record<PauseQuestionId, Reasons>> = {
  alreadyHave: { yes: "haveOne" },
  useSoon: { no: "notSoon" },
  whereLive: { no: "noSpot" },
  canPay: { no: "cantPay" },
  getLater: { yes: "canGetLater" },
  helpsGoal: { no: "notGoal" },
};
/**
 * Said back and counted for neither side. A pull feels like now or never, need or not, and that
 * they can pay for a thing is no reason to get it.
 */
const NEITHER: typeof FOR = {
  canPay: { yes: "canPay" },
  getLater: { no: "cantGetLater" },
  replacesLost: { yes: "replacesLost" },
};
/** One of these, and the answers never lean toward getting it. */
const IN_THE_WAY: readonly VerdictReason[] = ["noSpot", "haveOne", "cantPay"];
/** So many more answers on one side, and they lean that way. */
const LEANS_FROM = 2;

const codes = (answers: Answers, table: typeof FOR): VerdictReason[] =>
  (Object.keys(table) as PauseQuestionId[]).flatMap((q) => {
    const answer = answers[q];
    const reason = answer && table[q]?.[answer];
    return reason ? [reason] : [];
  });

/** Everything they answered, whichever way it points: also to say back when it comes up again. */
export const allAnswered = (answers: Answers): VerdictReason[] =>
  [FOR, AGAINST, NEITHER].flatMap((table) => codes(answers, table));

export interface Weighed {
  /** "needed" is toward getting it and "notNeeded" toward leaving it. The names are older. */
  verdict: PauseVerdict;
  /** Where the answers lean, the ones that agree with it. Otherwise all of them. */
  reasons: VerdictReason[];
  /** Some answers speak for it and some against, and neither side is clearly ahead. */
  bothWays: boolean;
}

/**
 * Which way their answers lean. It never says what to do, and it is never said against answers that
 * stand right under it: a side has to be ahead by two. Toward getting it, there is also a use for it
 * soon, a spot for it, and nothing in the way. Unsure and skipped answers count for neither side.
 * The numbers are guesses, not tested.
 */
export function suggestVerdict(answers: Answers): Weighed {
  const yes = codes(answers, FOR);
  const no = codes(answers, AGAINST);
  if (no.length - yes.length >= LEANS_FROM)
    return { verdict: "notNeeded", reasons: no, bothWays: false };
  if (
    yes.length - no.length >= LEANS_FROM &&
    yes.includes("useSoon") &&
    yes.includes("hasSpot") &&
    !no.some((r) => IN_THE_WAY.includes(r))
  )
    return { verdict: "needed", reasons: yes, bothWays: false };
  return {
    verdict: "between",
    reasons: allAnswered(answers),
    bothWays: yes.length > 0 && no.length > 0,
  };
}

/** One answer adds up to nothing. "Not sure" is a fine answer, and nothing to add up either. */
const ENOUGH_ANSWERS = 2;
export const addsUp = (answers: Answers): boolean =>
  Object.entries(answers).filter(([q, a]) => q !== "replacesLost" && a !== "unsure").length >=
  ENOUGH_ANSWERS;
