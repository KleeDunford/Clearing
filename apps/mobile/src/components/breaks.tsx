import { Children } from "react";
import type { ReactNode } from "react";
import { Platform, Text } from "react-native";
import type { TextInstance } from "react-native";
import { JOINER } from "./joiner";

/** A last word with fewer letters than this takes the word before it along to the last line. */
const SHORT = 6;
/** Longer than this it has to be able to break, or it wouldn't fit on a small phone. */
const LONGEST = 16;
const HYPHENATED = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu;

const lettersIn = (word: string) => word.replace(/[^\p{L}\p{N}]/gu, "").length;

/** "do." doesn't stand on a line by itself. Every other line fills up. */
const keepLast = (words: string, fits: (two: string) => boolean) =>
  words.replace(/(\S+) (\S+)(?=\n|$)/g, (two, before: string, last: string) =>
    lettersIn(last) < SHORT && fits(two) ? `${before}\u00a0${last}` : two,
  );

/** "let-go" stays in one piece. The app's fonts have no hyphen that sees to that. */
function whole(words: string, at: number): ReactNode {
  const parts: ReactNode[] = [];
  let from = 0;
  for (const match of words.matchAll(HYPHENATED)) {
    const [word] = match;
    if (word.length > LONGEST) continue;
    parts.push(words.slice(from, match.index));
    parts.push(
      Platform.OS === "web" ? (
        <Text key={`${at}-${match.index}`} style={{ whiteSpace: "nowrap" } as object}>
          {word}
        </Text>
      ) : (
        word.replaceAll("-", `-${JOINER}`)
      ),
    );
    from = match.index + word.length;
  }
  if (!parts.length) return words;
  parts.push(words.slice(from));
  // On a phone it stays one piece of text.
  return Platform.OS === "web" ? parts : parts.join("");
}

/**
 * The words of a <T>, with the two places where a line may not break. `fits` says whether two words
 * are sure to have room beside each other: held together where they don't, one is cut in the middle.
 */
export function unbroken(
  children: ReactNode,
  fits: (two: string) => boolean = () => true,
): ReactNode {
  if (typeof children === "string") return whole(keepLast(children, fits), 0);
  if (!Array.isArray(children)) return children;
  const last = children.length - 1;
  return Children.map(children, (child, i) =>
    typeof child === "string" ? whole(i === last ? keepLast(child, fits) : child, i) : child,
  );
}

/**
 * Two lines of a heading are made about as long as each other. Three or more would leave half the
 * page empty beside them, so those fill. CSS can't say this; it is seen to before each is drawn.
 */
const lines =
  Platform.OS !== "web" || typeof ResizeObserver === "undefined"
    ? null
    : new ResizeObserver((entries) => {
        for (const { target } of entries) {
          const heading = target as HTMLElement;
          const count = heading.offsetHeight / parseFloat(getComputedStyle(heading).lineHeight);
          heading.style.setProperty("text-wrap", count > 2.5 ? "wrap" : "balance");
        }
      });

export function evenUpToTwo(heading: TextInstance | null) {
  const element = heading as unknown as HTMLElement | null;
  if (!lines || !element) return;
  lines.observe(element);
  return () => lines.unobserve(element);
}
