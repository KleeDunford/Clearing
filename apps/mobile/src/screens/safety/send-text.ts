import { safetyWords } from "@clearing/content/safety";
import { journalDateFor, SAFETY_PLACES, safetyOf } from "@clearing/core";
import type { Data, DateKey, SafetyItem } from "@clearing/core";

const words = safetyWords.send;

export interface SendList {
  heading: string;
  parts: { title: string; lines: string[] }[];
}

/**
 * The safety list for somebody else to read: what is right and since when, and what is being worked
 * on. Nothing else about the person, no letter, and nothing about what nobody has looked at yet.
 */
export function listToSend(data: Data, today: DateKey, withWorking: boolean): SendList {
  const { answers, fixedAt } = safetyOf(data);
  const being = (answer: string) => SAFETY_PLACES.filter((item) => answers[item] === answer);
  const right = being("ok").map((item) => {
    const at = fixedAt[item];
    const { right: line } = safetyWords.items[item];
    return at ? words.since(line, journalDateFor(at)) : line;
  });
  const named = (item: SafetyItem) => {
    const { thing } = safetyWords.items[item];
    return thing.charAt(0).toUpperCase() + thing.slice(1);
  };
  return {
    heading: words.heading(today),
    parts: [
      { title: words.right, lines: right },
      { title: words.working, lines: withWorking ? being("problem").map(named) : [] },
    ].filter((part) => part.lines.length),
  };
}

/** The same as plain text, for a message or a sheet of paper. */
export const asText = ({ heading, parts }: SendList): string =>
  [
    heading,
    ...parts.map(({ title, lines }) => [title, ...lines.map((line) => `• ${line}`)].join("\n")),
  ].join("\n\n");
