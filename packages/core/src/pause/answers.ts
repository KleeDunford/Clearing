/** The questions of "Think it through", and what the answers add up to. */
import type { PauseAnswer, PauseQuestionId, PauseRecord, PauseVerdict } from "../types";

/** The ones that weigh. "Where would it live" comes first: it is the one they can picture. */
export const PAUSE_QUESTIONS: readonly PauseQuestionId[] = [
  "whereLive",
  "alreadyHave",
  "useSoon",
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
  getLater: { yes: "canGetLater" },
  helpsGoal: { no: "notGoal" },
};
/** Said back like the others and counted for neither side: a pull feels like that, need or not. */
const NEITHER: typeof FOR = {
  getLater: { no: "cantGetLater" },
  replacesLost: { yes: "replacesLost" },
};

/**
 * A suggestion, never more. Needed: there is a use for it soon, a place for it, and they haven't
 * said there is one like it at home. Not needed: two or more answers point away from it. Otherwise,
 * in between. Unsure and skipped answers count for neither side. The numbers are guesses, not tested.
 *
 * `reasons` is everything they answered, the ones that point the other way too.
 */
export function suggestVerdict(answers: Answers): {
  verdict: PauseVerdict;
  reasons: VerdictReason[];
} {
  const codes = (table: typeof FOR) =>
    (Object.keys(table) as PauseQuestionId[]).flatMap((q) => {
      const answer = answers[q];
      const reason = answer && table[q]?.[answer];
      return reason ? [reason] : [];
    });
  const yes = codes(FOR);
  const no = codes(AGAINST);
  const reasons = [...yes, ...no, ...codes(NEITHER)];
  if (yes.includes("useSoon") && yes.includes("hasSpot") && !no.includes("haveOne"))
    return { verdict: "needed", reasons };
  return { verdict: no.length >= 2 ? "notNeeded" : "between", reasons };
}

/** One answer adds up to nothing. "Not sure" is a fine answer, and nothing to add up either. */
const ENOUGH_ANSWERS = 2;
export const addsUp = (answers: Answers): boolean =>
  Object.entries(answers).filter(([q, a]) => q !== "replacesLost" && a !== "unsure").length >=
  ENOUGH_ANSWERS;
