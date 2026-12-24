/** Which message a link opens: /share?say=company, /share?say=hardDay-1, or /share?say=own. */
import { livesTogether, shareIdeas } from "@clearing/core/share";
import { HAND_MESSAGE } from "@clearing/content/help";
import { letterWords } from "@clearing/content/safety";
import {
  dayPartFor,
  journalDateFor,
  lastLetter,
  letterDay,
  safetyOf,
  toldAnotherDay,
} from "@clearing/core";
import type { Data, Ms } from "@clearing/core";
import { CLEARED_MESSAGES, SHARE_TEMPLATES } from "@clearing/content/share";
import { CLEARING_ADDRESS, wordsFor } from "@clearing/content/supporter";

export const OWN = "own";
/** The one that tells the other person about Clearing. There is none while they couldn't get it. */
export const SHOWING = "showing";

/** The supporter's messages have no ids of their own, so they go by group and place. */
export const messageId = (group: string, index: number) => `${group}-${index}`;

/** Where half-written words wait. With another day in the letter the old ones would name the wrong one. */
export const draftOf = (say: string, data: Data) =>
  say === "letter" || say === "letterCompany" ? `${say} ${letterDay(data)}` : say;

/** The words to start from, or null when the link doesn't name a message. */
export function startingWords(say: unknown, data: Data, now: Ms): string | null {
  if (typeof say !== "string") return null;
  if (say === OWN) return "";
  const theirs = wordsFor(livesTogether(data));
  if (say === SHOWING)
    return CLEARING_ADDRESS ? theirs.showing.app.message(CLEARING_ADDRESS) : null;
  if (say === "hand") return HAND_MESSAGE;
  if (say === "letter" || say === "letterCompany") {
    const last = lastLetter(data);
    const letter = last ?? { from: "landlord", day: null };
    if (say === "letterCompany") return letterWords.company(letter, last && toldAnotherDay(last));
    const { answers } = safetyOf(data);
    const clear = (["exits", "paths", "stove"] as const).filter((item) => answers[item] === "ok");
    return letterWords.note(letter, clear);
  }
  if (say in CLEARED_MESSAGES) return CLEARED_MESSAGES[say as keyof typeof CLEARED_MESSAGES];
  const idea = shareIdeas(data, journalDateFor(now)).find((i) => i.id === say);
  if (idea) return SHARE_TEMPLATES[idea.id].message(idea.day, dayPartFor(now));
  for (const { id, messages } of theirs.messages)
    for (const [i, message] of messages.entries()) if (messageId(id, i) === say) return message;
  return null;
}
