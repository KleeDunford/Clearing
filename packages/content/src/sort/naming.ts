/**
 * Their own words for a thing, in the middle of a sentence of the app: "jars and lids" becomes "the
 * jars and lids", and "Are they gone?" is asked of more than one. Nothing they wrote is changed where
 * it stands by itself.
 */

export interface Named {
  /** "the jars and lids" */
  name: string;
  /** There is more than one: "Are … gone?", "They’re gone". */
  many: boolean;
}

/** They point at one thing, and in a question from the app "the" does that. */
const POINTING = /^(a|an|the|one|some|this|that|these|those)\s+/i;
/** Nothing goes in front of these, or of "Dad’s". */
const STANDS_ALONE =
  /^((your|his|her|their|our|all|both|most|half|every|each|everything|anything|whatever|what)\b|\S+[’']s?\s)/i;
/** Written with a capital wherever they stand. Not a full list: a wrong small letter does no harm. */
const PROPER =
  /^(christmas|xmas|easter|halloween|thanksgiving|lego|legos|tupperware|pyrex|corelle|ikea|nike|barbie|january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
/** More than a name: it stands between quotation marks, as they wrote it. */
const LONG = 45;
const SENTENCE = /[.?!:;“”"\n]|, /;

export function theThing(text: string): Named {
  const words = text.trim().replace(/[.,;!]+$/, "");
  const many = isMany(words);
  if (words.length > LONG || SENTENCE.test(words)) return { name: `“${words}”`, many };
  const mine = /^(my|our)\s+/i;
  if (mine.test(words)) return { name: words.replace(mine, "your "), many };
  if (STANDS_ALONE.test(words)) return { name: small(words), many };
  return { name: `the ${small(words.replace(POINTING, ""))}`, many };
}

/** A phone writes the first letter big. "TV", "Christmas lights" and "Dad’s shirts" keep theirs. */
export function small(words: string): string {
  const [first = "", ...rest] = words.split(" ");
  const names = PROPER.test(words) || /[’']s?$/.test(first) || rest.some((w) => /^\p{Lu}/u.test(w));
  return names || !/^\p{Lu}[\p{Ll}-]+$/u.test(first)
    ? words
    : words[0]!.toLowerCase() + words.slice(1);
}

const NUMBER =
  /^((2|3|4|5|6|7|8|9|\d\d+)|two|three|four|five|six|seven|eight|nine|ten|twelve|both|these|those)\b/i;
const ONE = /^(1|one|a|an|this|that|every|each)\b/i;
const MANY_WITHOUT_S = /\b(people|children|men|women|feet|teeth|mice)$/i;
/** They end in an s and are one: a dress, a bus, a tennis racket would, too, if it were cut off. */
const ONE_WITH_S = /(ss|us|is|canvas|atlas|lens|gas)$/i;

function isMany(words: string): boolean {
  if (ONE.test(words)) return false;
  if (NUMBER.test(words)) return true;
  // "A box of papers" is a box.
  const head = words.split(/\s+(?:of|for|from|with|in|on|to|under|by|at|that|I)\s+/)[0]!;
  if (/\s(and|&)\s|,\s/.test(head)) return true;
  return MANY_WITHOUT_S.test(head) || (/s$/i.test(head) && !ONE_WITH_S.test(head));
}

/** "From beside the bed", "Under the sink": the name of a box or a pile that says where it was. */
const WHERE =
  /^(from|in|on|under|beside|besides|behind|next to|by|at|inside|above|below|near|between)\s/i;
export const saysWhere = (name: string): boolean => WHERE.test(name.trim());
/** "from beside the bed", "from under the sink". */
export function fromWhere(name: string): string {
  const where = small(name.trim());
  return /^from\s/i.test(where) ? where : `from ${where}`;
}
