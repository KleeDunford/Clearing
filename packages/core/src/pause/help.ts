/**
 * What stands over the three choices: their own words, and what they said a moment ago. Codes and
 * words of theirs here; the sentences are in content. Two at most, and never a reason of the app's.
 */
import { profileOf } from "../data";
import { ownEvidence, ruleFor } from "../reframes";
import type { Evidence } from "../reframes";
import type { Data, DateKey, Id, PauseAnswer } from "../types";
import { answersOf, verdictOf } from "./index";
import type { PauseDraft } from "./index";

export type PauseHelp =
  /** A rule they made for themselves. */
  | { kind: "rule"; id: Id; text: string }
  /** What they answered about its place. `spot` is empty when they didn't name one. */
  | { kind: "spot"; answer: PauseAnswer; spot: string }
  /** What they are making room for. */
  | { kind: "hope"; text: string }
  /** What an earlier Pause showed. */
  | { kind: "before"; evidence: Evidence };

const MOST = 2;

export function pauseHelp(data: Data, draft: PauseDraft, today: DateKey): PauseHelp[] {
  // A trip is over by then, and a needed thing needs no talking out of.
  if (draft.length === "trip" || sureOfIt(draft)) return [];
  const rule = ruleFor(data, "pause");
  const answer = answersOf(draft).whereLive;
  const hope = profileOf(data).why.trim();
  const before = ownEvidence(data, today, "pause").find(
    (e) => e.kind === "pullShrank" || e.kind === "leftBehind",
  );
  const all: (PauseHelp | false | null | undefined)[] = [
    rule && { kind: "rule", id: rule.id, text: rule.text },
    answer && { kind: "spot", answer, spot: draft.homeSpot.trim() },
    hope !== "" && { kind: "hope", text: hope },
    before && { kind: "before", evidence: before },
  ];
  return all.filter((h) => !!h).slice(0, MOST);
}

/** They were told it sounds like a need, or said so. A suggestion they never saw doesn't count. */
export const sureOfIt = (draft: PauseDraft): boolean =>
  draft.trail.includes("verdict") && verdictOf(draft) === "needed";
