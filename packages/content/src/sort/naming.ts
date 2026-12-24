/**
 * Their own words for a thing, in the middle of a sentence of the app: "jars and lids" becomes "the
 * jars and lids", and "Are they gone?" is asked of more than one. Nothing they wrote is changed where
 * it stands by itself.
 *
 * Only a name of a kind that is known here becomes a part of the sentence. Any other stands between
 * quotation marks, exactly as they wrote it and as one thing: Is “hat and scarf” gone? That is a
 * whole sentence whatever they wrote, and a guess at what they meant isn't.
 */

export interface Named {
  /** "the jars and lids" */
  name: string;
  /** There is more than one: "Are … gone?", "They’re gone". */
  many: boolean;
}

/** More than a name. */
const LONG = 45;
const SENTENCE = /[.?!:;“”"\n]|, | [-–—] /;
/** Somebody speaks of themselves, and that would then be the app: "the coat I wore". */
const SPEAKS = /(^|\s)(I|me|mine|myself|we|us|ours)(?=$|[\s’'])/i;

/** They point at a thing, or at a few of them. In a question from the app "the" does that. */
const POINTING =
  /^((a )?(couple|bunch|lot|load) of|(lots|loads|tons|plenty) of|a (couple|few)|a|an|the|one|1|some|this|that|these|those|few|several|many)\s+/i;
/** One of several, or some of them: "one of my coats", "the rest of the books". */
const SHARE =
  /^((another|every)? ?one|another|each|none|part|the (last|first|rest)|a (few|couple|lot)|lots|two|three|four|five|six|\d+|few|some|many|most|all|half|both|several|any) of (?=(my|our|your|his|her|their|the|this|that|these|those|it|them)\b|\S+[’']s?\s)/i;
const ONE_OF = /^((another|every)? ?one|another|each|none|part|the (last|first)) of /i;
/** Nothing goes in front of these. */
const STANDS_ALONE =
  /^(your|his|her|their|all|both|most|half|every|each|everything|anything|whatever|another)\s|^everything$/i;

/** The beginning of a sentence, a place or a plan, and not of a name. */
const NO_NAME = [
  /^(for|from|in|on|under|behind|beside|besides|by|at|inside|above|below|near|between|next to|to)(?!\S)/i,
  /^(with|without|of|off|out|up|over|not|no|never|none|nothing|too|so|more|less|enough)(?!\S)/i,
  /^(and|or|but|also|maybe|probably|just|only|if|when|where|how|why|who|what|which|because)(?!\S)/i,
  /^(is|are|was|were|it|he|she|they|you|them|him|yes|give|donate|sell|return|recycle|throw)(?!\S)/i,
  /^(toss|send|take|bring|get|keep|sort|fix|call|ask|put)(?!\S)/i,
  // "Don’t need", "it’s broken".
  /^\p{L}+(n[’']t|[’'](re|ll|ve|d|m))\s|^(it|he|she|that|there|what|who)[’']s\s/iu,
];
const isNoName = (words: string) => NO_NAME.some((start) => start.test(words));
/** Alone these name nothing: "the old". */
const NOT_ALONE =
  /^(this|that|these|those|ones?|two|three|some|few|many|several|couple|lots?|an?|the|others?|another|old|new|big|small|broken|used|extra|misc|miscellaneous|various|random|my|our|your|his|her|their|every|most|half|each|all|both|whatever|anything|\d+)$/i;

/** Written with a capital wherever they stand. Not a full list: a wrong small letter does no harm. */
const PROPER =
  /^(christmas|xmas|easter|halloween|thanksgiving|lego|legos|tupperware|pyrex|corelle|ikea|nike|barbie|january|february|march|april|may|june|july|august|september|october|november|december)\b/i;

/** "Dad’s shirts", and with a name: "Joe’s tools". */
const WHOSE = /^(\S+)[’']s\s/;
/** With "the" in front: "the men’s shirts". */
const ANYONES = /^(men|women|children|kid|baby|boy|girl|dog|cat)[’']s\s/i;
const FAMILY =
  /^(mom|mommy|mum|mama|dad|daddy|papa|grandma|grandpa|granny|gran|nana|nanny|gramps)$/i;
/** A phone writes these with a capital too, and "Sister’s coat" lacks a word: whose sister? */
const SOMEONE =
  /^(sister|brother|son|daughter|husband|wife|friend|neighbor|neighbour|landlord|roommate|cousin|aunt|uncle|ex|mother|father|grandmother|grandfather|boss|guest|tenant|owner)$/i;

export function theThing(text: string): Named {
  const words = text.trim().replace(/[.,;!]+$/, "");
  const asTyped = (many: boolean): Named => {
    const typed = words || text.trim();
    return { name: /^[“"].*[”"]$/.test(typed) ? typed : `“${typed}”`, many };
  };
  const many = isMany(words);
  if (words.length > LONG || SENTENCE.test(words)) return asTyped(many === true);
  const bare = words.replace(POINTING, "");
  if (
    many === null ||
    !/[\p{L}\p{N}]/u.test(words) ||
    [words, bare].some((said) => SPEAKS.test(said) || NOT_ALONE.test(said)) ||
    // "Mom and Dad’s things", "Joe’s".
    /\s(and|&)\s.*\S[’']s\s|\p{Ll}[’']s$|s[’']\s/iu.test(words)
  )
    return asTyped(false);
  if (SHARE.test(words) || STANDS_ALONE.test(words)) return { name: small(yours(words)), many };
  if (isNoName(words) || isNoName(bare)) return asTyped(false);
  if (/^(my|our)\s/i.test(words)) return { name: yours(words), many };
  const [, whose] = WHOSE.exec(words) ?? [];
  if (whose && !ANYONES.test(words)) {
    const known = FAMILY.test(whose) || (/^\p{Lu}/u.test(whose) && !SOMEONE.test(whose));
    return known ? { name: yours(words), many } : asTyped(false);
  }
  return { name: `the ${small(yours(bare))}`, many };
}

/** "The box from my mom" is the box from your mom. */
const yours = (words: string) => words.replace(/(^|\s)(my|our)(?=\s)/gi, "$1your");

/** Where the thing itself ends and more about it begins: "a box | of papers", "lamp | from Joe". */
const ABOUT =
  /\s+(?:of|for|from|with|without|in|on|to|under|by|at|that|which|who|behind|near|I)\s+/i;
const headOf = (words: string) => words.split(ABOUT)[0]!;

/** A phone writes the first letter big. "TV", "Christmas lights" and "Nike Air shoes" keep theirs. */
export function small(words: string): string {
  const [first = "", ...rest] = headOf(words).split(" ");
  const names = PROPER.test(words) || rest.some((w) => /^\p{Lu}/u.test(w));
  const keeps = names && !STANDS_ALONE.test(words) && !SHARE.test(words);
  return keeps || !/^\p{Lu}[\p{Ll}’'-]+$/u.test(first) ? words : lower(words);
}
const lower = (words: string) => words.charAt(0).toLowerCase() + words.slice(1);

const NUMBER =
  /^(([2-9]|\d\d+)|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(a )?dozen|both|these|those|several|many|few)\s/i;
const ONE = /^(1|one|an?|this|that|every|each|another)\s/i;
/** They end in an s and are one: a dress, a bus. */
const ONE_WITH_S = /(ss|us|is|canvas|atlas|lens|gas|news|series|christmas|xmas)$/i;
const MANY = /^(people|children|men|women|feet|teeth|mice|geese|dice|skis|taxis|bikinis|menus)$/i;
/** "TV's" are more than one TV, for most who write it. */
const LETTERS = /^\p{Lu}+[’']s$/u;
const isPlural = (word = "") =>
  MANY.test(word) || LETTERS.test(word) || (/[^’']s$/i.test(word) && !ONE_WITH_S.test(word));

/** Null where the words don't say it: "salt and pepper shaker", "10 year old computer". */
function isMany(words: string): boolean | null {
  if (SHARE.test(words)) return !ONE_OF.test(words) && isMany(words.replace(SHARE, "")) !== false;
  // "A few books" are books, and "lots of paper" is paper.
  const head = headOf(
    words.replace(POINTING, (said) => (/\b(of|few|couple)\s+$/i.test(said) ? "" : said)),
  );
  const all = head.split(/\s+/);
  const plural = isPlural(all.at(-1));
  // "Pots and pans", "the hat and the scarf". A "salt and pepper shaker" is one thing.
  const [, second] = /\s(?:and|&)\s+(.+)$/i.exec(head) ?? [];
  if (second) return plural || /^(an?|the|my|our|his|her|their|your|some)\s/i.test(second) || null;
  if (NUMBER.test(head)) return plural || null;
  if (ONE.test(head)) return false;
  // "Boxes upstairs", "clothes hamper": one of them is many, and the last word isn't.
  if (!plural && all.slice(0, -1).some((word) => word.length > 3 && isPlural(word))) return null;
  return plural || /^(them|these|those)$/i.test(head);
}

/** "From beside the bed", "Under the sink": the name of a box or a pile that says where it was. */
const WHERE =
  /^(from|in|on|under|beside|besides|behind|next to|by|at|inside|above|below|near|between)\s/i;
export const saysWhere = (name: string): boolean => WHERE.test(name.trim());
/** "from beside the bed", "from under the sink". The first of these words is never a name. */
export function fromWhere(name: string): string {
  const where = lower(yours(name.trim()));
  return /^from\s/i.test(where) ? where : `from ${where}`;
}
