/**
 * The words Clearing never uses (docs/build/BRIEF.md, section 3), checked in every module of this
 * package, including modules added later. It reads the source, so words inside functions count.
 *
 * "Clutter" is allowed as a plain fact and never as an insult. A test can't tell which, so that
 * one needs a reader.
 */
/// <reference types="node" />
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const NEVER: { word: RegExp; allowedIn?: string[]; why?: string }[] = [
  {
    word: /\bhoard\w*/i,
    allowedIn: ["course/me-3.ts", "course/supporter.ts", "help/"],
    why: "The lesson that explains the word, the family course, and Help, where it is in the names of organizations.",
  },
  { word: /\bjunk\b(?! mail)/i },
  { word: /\b(mess|messy|dirty|lazy|laziness|addicts?|addicted|failures?)\b/i },
  { word: /\b(should|shouldn['’]t|just|simply|only)\b/i },
  { word: /\b(journey|empower\w*|unlock your|you missed|missed you)\b/i },
  { word: /!|—|\p{Emoji_Presentation}/u },
  { word: /\bpercent\b|\d ?%/i },
  { word: /Buried in Treasures|Saving Inventory|Hoarding Rating|Clutter Image/i },
  {
    word: /\b(colour|favourite|neighbour|centre|programme|grey|(practi|organi|recogni|reali)s(e|es|ed|ing))\b/i,
  },
  {
    word: /\bback(s|ed|ing)? (it|them|this|that|everything|(your|the) \w+) up\b/i,
    why: "It is called saving a copy, as on the page that does it.",
  },
];

/** Phrases taken out before checking. Keep this short, with a reason for each. */
const ALLOWED: { phrase: RegExp; why: string }[] = [
  { phrase: /just in case/gi, why: "What people call the thought. No other name is as plain." },
];

const SRC = __dirname;
const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => file.endsWith(".ts") && !/\.test\.ts$|(^|\/)types\.ts$/.test(file));

/** Every string in a file, with "…" where a template puts a value. */
function strings(file: string): { text: string; line: number }[] {
  const code = readFileSync(join(SRC, file), "utf8");
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.ES2022, true);
  const found: { text: string; line: number }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
    const text = ts.isStringLiteralLike(node)
      ? node.text
      : ts.isTemplateExpression(node)
        ? node.head.text + node.templateSpans.map((span) => `…${span.literal.text}`).join("")
        : null;
    if (text !== null)
      found.push({ text, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1 });
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

test("finds the modules, and the words in them", () => {
  expect(files).toContain("course/me-1.ts");
  expect(strings("course/me-1.ts").map((s) => s.text)).toContain("What to expect");
});

test.each(files)("%s uses none of the words we never use", (file) => {
  const problems = strings(file).flatMap(({ text, line }) => {
    const checked = ALLOWED.reduce((rest, { phrase }) => rest.replace(phrase, ""), text);
    return NEVER.flatMap(({ word, allowedIn }) => {
      const match = checked.match(word)?.[0];
      if (!match || allowedIn?.some((path) => file.startsWith(path))) return [];
      return `line ${line}: "${match}" in "${text}"`;
    });
  });
  expect(problems).toEqual([]);
});

test.each(files)("%s has curly quotes, and double ones around speech", (file) => {
  const straight = strings(file).filter(({ text }) => /['"‘]/.test(text));
  expect(straight.map(({ text, line }) => `line ${line}: ${text}`)).toEqual([]);
});

/**
 * A line can break after a hyphen, and the app's fonts have no hyphen that stops it. So the words
 * use few of them: "halfway", "thank you note", "old shoes". These may stay.
 */
const HYPHENATED = /^(look-backs?|let-go|self-help|non-emergency|great-aunt|\w+ty-\w+)$/i;

test.each(files)("%s has no new words with a hyphen", (file) => {
  // Ids and addresses have hyphens too. They have no spaces and no capital at the start.
  const found = strings(file)
    .filter(({ text }) => /\s|^\p{Lu}/u.test(text))
    .flatMap(({ text }) => text.match(/\p{L}+(-\p{L}+)+/gu) ?? [])
    .filter((word) => !HYPHENATED.test(word) && word !== "clearing-backup");
  expect(found).toEqual([]);
});
