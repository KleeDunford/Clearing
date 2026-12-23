/**
 * The page someone reads before they visit a person they care about: what they'd like to do, what
 * they'll offer, what they can't do. The lessons ask for it and the page can change it, so it is
 * kept once, with the profile's other answers, under the ids the lessons use.
 */
import { patchMain, profileOf } from "../data";
import type { Change, Data, Id, Ms } from "../types";

export interface VisitPage {
  /** Something they'd like to do together. */
  together: string;
  /** What they'll offer: the value of a choice, or "". */
  offer: string;
  glad: string;
  cant: string;
  /** What they're putting down this week: the value of a choice, or "". */
  putDown: string;
}

/** Where an answer is kept in `Profile.answers`, by the id of the question in the lessons. */
export const visitKey = (blockId: Id) => `visit:${blockId}`;

const LIMITS = "limits";

export function visitPage(data: Data): VisitPage {
  const { answers } = profileOf(data);
  const text = (id: string) => {
    const saved = answers[visitKey(id)];
    return typeof saved === "string" ? saved.trim() : "";
  };
  const limits = answers[visitKey(LIMITS)];
  const [glad = "", cant = ""] = Array.isArray(limits) ? limits.map((side) => side.trim()) : [];
  return { together: text("together"), offer: text("offer"), glad, cant, putDown: text("putDown") };
}

/** Whether there is anything on it. "None of these" is an answer, but nothing to read in the car. */
export const hasVisitPage = ({ putDown, ...rest }: VisitPage): boolean =>
  Object.values(rest).some(Boolean) || !["", "none"].includes(putDown);

export function saveVisitPage(data: Data, page: VisitPage, now: Ms): Change[] {
  const { together, offer, glad, cant, putDown } = page;
  const answers = {
    ...profileOf(data).answers,
    [visitKey("together")]: together.trim(),
    [visitKey("offer")]: offer,
    [visitKey(LIMITS)]: [glad.trim(), cant.trim()],
    [visitKey("putDown")]: putDown,
  };
  return [patchMain(data, "profile", { answers }, now)];
}

/** The name they gave in the last lesson: someone who can hear how this is for them. */
export function someoneForMe(data: Data): string {
  const name = data.course["supporter-4"]?.answers.myPerson;
  return typeof name === "string" ? name.trim() : "";
}
