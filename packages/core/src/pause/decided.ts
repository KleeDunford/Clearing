/** Apart from the rest of the Pause, because the rules it uses itself need this too. */
import { journalDateFor } from "../time";
import type { DateKey, PauseRecord } from "../types";

/** The day somebody decided about a thing. Null while it is still waiting. */
export function decidedOn(p: PauseRecord): DateKey | null {
  if (p.outcome !== "waiting") return p.journalDate;
  return p.waitResult ? (p.decidedOn ?? journalDateFor(p.updatedAt)) : null;
}

/**
 * The day something was decided is read from `updatedAt`, so whatever changes the record later
 * writes that day down first.
 */
export const keepDay = (p: PauseRecord): Pick<PauseRecord, "decidedOn"> =>
  p.waitResult ? { decidedOn: p.decidedOn ?? journalDateFor(p.updatedAt) } : {};
