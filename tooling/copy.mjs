/**
 * Writes every word in the app to docs/copy as plain Markdown, one file per feature, so the owner
 * can read and approve it line by line.
 *
 *   pnpm copy                 every feature in packages/content/src
 *   pnpm copy course help     those features
 *
 * It loads whatever modules exist, so a new feature needs nothing here. A line with a number or a
 * name in it is a function. It is shown as its template: {minutes} is where the minutes go, and
 * {isn't/aren't} is one or the other. Needs Node 22.15 or later.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// Hoisted from the packages, which all use it.
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "packages/content/src");
const OUT = join(ROOT, "docs/copy");

/** Fields that hold names for the code. `kind: "sort"` is a name; `kind: "What kind?"` is words. */
const CODE_KEYS = new Set(
  "id type kind value values route routes spot icon tone art evidence savesTo audience habit belief beliefs moment style".split(
    " ",
  ),
);

/** What each page is called, in the order a person meets the words. A new feature goes last. */
const PAGES = {
  onramp: "The welcome and your five habits",
  today: "Today",
  "course-me": "The course",
  reflect: "The look-back",
  glade: "The woods",
  learn: "Learn",
  pause: "Something is tempting me",
  reframes: "Thoughts for when you’re stuck",
  sort: "Sorting a small area",
  maybe: "Maybe boxes",
  rooms: "Rooms",
  safety: "The safety list",
  patterns: "Patterns",
  "check-in": "The monthly check",
  notebook: "The notebook",
  history: "Past look-backs",
  tools: "All tools",
  share: "Sharing an update",
  settings: "Settings, privacy and reminders",
  help: "Help",
  supporter: "For someone who cares about a person",
  "course-supporter": "The course for people who care about someone",
  kit: "Small words on every screen",
};

/* -------------------------------------------------- loading TypeScript modules */

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts")) {
      const path = join(dirname(fileURLToPath(context.parentURL)), specifier);
      const file = [path, `${path}.ts`, join(path, "index.ts")].find(
        (f) => f.endsWith(".ts") && existsSync(f),
      );
      if (file) return { url: pathToFileURL(file).href, format: "module", shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".ts")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

/* ------------------------------------------------------------- finding the words */

/** A route or a phone link is for the code. The label beside it has the number. */
const isLink = (text) => /^(\/|tel:|sms:)/.test(text);
const hasLetters = (text) => /\p{L}/u.test(text);

/** A code field whose value is one name, or a list of them. `value` is written as code. */
const isCode = (key, value) =>
  CODE_KEYS.has(key) && /^(["'][\w/.-]*["'](?: as const)?|[\w.]+|\[[^{]*\])$/.test(value);

/** Fields named after an article: `thingWords(id).the` is {the thing}. */
const article = (name, of) =>
  /^(a|the)$/.test(name) && `${name} ${/part/i.test(of) ? "place" : "thing"}`;

/** What a value in a template is, in words: `WEEKDAYS[h.weekday]` is {weekday}. */
function placeholder(node) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isIdentifier(node)) return label(node.text);
  if (ts.isParenthesizedExpression(node)) return placeholder(node.expression);
  if (ts.isTemplateExpression(node)) return template(node);
  if (ts.isPropertyAccessExpression(node))
    return article(node.name.text, node.expression.getText()) || label(node.name.text);
  if (ts.isElementAccessExpression(node)) {
    const key = placeholder(node.argumentExpression);
    return hasLetters(key) ? key : placeholder(node.expression);
  }
  if (ts.isConditionalExpression(node))
    return either(placeholder(node.whenTrue), placeholder(node.whenFalse));
  if (ts.isBinaryExpression(node))
    return either(
      placeholder(node.left),
      hasLetters(node.right.getText()) && placeholder(node.right),
    );
  if (ts.isCallExpression(node)) {
    // count(n, "evening", "evenings") is {n evening/evenings}; names.join(", ") is {names}.
    const words = node.arguments.filter((a) => ts.isStringLiteralLike(a) && hasLetters(a.text));
    const from = node.arguments.find(
      (a) => !words.includes(a) && !ts.isArrowFunction(a) && hasLetters(a.getText()),
    );
    const callee = node.expression;
    const value = from ?? (ts.isPropertyAccessExpression(callee) ? callee.expression : callee);
    return [placeholder(value), words.map((a) => a.text).join("/")].filter(Boolean).join(" ");
  }
  return node.getText();
}
const either = (a, b) => [...new Set([a, b])].filter(Boolean).join("/");
const template = (node) =>
  node.head.text +
  node.templateSpans.map((s) => `{${placeholder(s.expression).trim()}}${s.literal.text}`).join("");

const LOOKUPS = new Set(["includes", "has", "get", "startsWith", "endsWith"]);

/** Every piece of text written in some code, leaving out names, comparisons and lookups. */
function wordsIn(code) {
  const found = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isPropertyAssignment(node)) {
      if (!isCode(node.name.text, node.initializer.getText())) visit(node.initializer);
    } else if (ts.isBinaryExpression(node) && /^([!=]==?|in)$/.test(node.operatorToken.getText())) {
      for (const side of [node.left, node.right]) if (!ts.isStringLiteralLike(side)) visit(side);
    } else if (ts.isCaseClause(node)) {
      node.statements.forEach(visit);
    } else if (
      ts.isElementAccessExpression(node) ||
      (ts.isCallExpression(node) && LOOKUPS.has(node.expression.name?.text))
    ) {
      visit(node.expression);
    } else if (ts.isStringLiteralLike(node)) {
      found.push(node.text);
    } else if (ts.isTemplateExpression(node)) {
      found.push(template(node));
    } else {
      ts.forEachChild(node, visit);
    }
  };
  visit(ts.createSourceFile("copy.ts", code, ts.ScriptTarget.ES2022, true));
  return found.filter(hasLetters);
}

/** The lines a function can say. A method written as `name() {}` needs an object around it. */
function linesOf(fn) {
  const code = fn.toString();
  const alone = /^(async\s+)?(function\b|\(|[\w$]+\s*=>)/.test(code);
  return wordsIn(alone ? `(${code})` : `({${code}})`);
}

/* --------------------------------------------------------------- any feature */

/** emptyTitle and EMPTY_TITLE both read "empty title". */
const label = (key) =>
  /^[A-Z\d_]+$/.test(key)
    ? key.toLowerCase().replaceAll("_", " ")
    : key.replace(/([a-z\d])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`);
const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const inline = (text) => text.trim().replace(/\s*\n\s*/g, " / ");

/** A value as list items, or nothing when it holds no words. `seen` stops a thing printing twice. */
function list(key, value, depth, seen) {
  const pad = "  ".repeat(depth);
  const name = `${pad}- **${label(key)}:**`;
  if (typeof value === "string") {
    return hasLetters(value) && !isLink(value) ? [`${name} ${inline(value)}`] : [];
  }
  if (typeof value === "function") {
    const lines = linesOf(value).map(inline);
    if (lines.length < 2) return lines.map((line) => `${name} ${line}`);
    return [name, ...lines.map((line) => `${pad}  - ${line}`)];
  }
  if (!value || typeof value !== "object" || seen.has(value)) return [];
  seen.add(value);
  const inside = entries(value).flatMap(([k, v]) => {
    if (Array.isArray(value) && typeof v === "string") return [`${pad}  - ${inline(v)}`];
    const lines = list(k, v, depth + 1, seen);
    // An option with a label and nothing else is one line, not a list of one.
    const single = Array.isArray(value) && lines.length === 2 && !v.id;
    return single ? [`${pad}  - ${lines[1].replace(/^.*?:\*\* /, "")}`] : lines;
  });
  return inside.length ? [name, ...inside] : [];
}

/** Fields worth reading. Things in a list go by their id when they have one. */
function entries(value) {
  if (!Array.isArray(value))
    return Object.entries(value).filter(([key, v]) => !isCode(key, JSON.stringify(v) ?? ""));
  return value.map((item, i) => [String(item?.id ?? i + 1), item]);
}

function featureFile(feature, module) {
  const seen = new Set();
  // A module lists its exports by the alphabet. Put them back in the order they were written.
  const written = readFileSync(join(SRC, feature, "index.ts"), "utf8");
  const exported = Object.entries(module).sort(
    ([a], [b]) => written.indexOf(a) - written.indexOf(b),
  );
  const sections = exported.flatMap(([key, value]) => {
    const lines = list(key, value, 0, seen);
    if (!lines.length) return [];
    // An object's own name becomes the heading, and its contents move up a level.
    const body = lines.length > 1 && lines[0].endsWith(":**") ? lines.slice(1) : lines;
    const shift = body === lines ? 0 : 2;
    const text = body.map((line) => line.slice(shift)).join("\n");
    return [`## ${sentenceCase(label(key))}\n\n${text}`];
  });
  // Private helpers and constants are not exported, but a person still reads their words.
  const printed = sections.join("\n").split("\n");
  const files = readdirSync(join(SRC, feature), { recursive: true, encoding: "utf8" });
  const rest = files
    .filter((file) => file.endsWith(".ts") && !/\.test\.ts$|(^|[\\/])types\.ts$/.test(file))
    .flatMap((file) => wordsIn(readFileSync(join(SRC, feature, file), "utf8")))
    .map(inline)
    .filter((text) => !isLink(text) && !printed.some((line) => line.endsWith(` ${text}`)));
  if (rest.length) {
    const lines = [...new Set(rest)].map((text) => `- ${text}`);
    sections.push(`## Pieces used inside the lines above\n\n${lines.join("\n")}`);
  }
  return page(PAGES[feature] ?? sentenceCase(label(feature)), feature, sections);
}

const page = (title, feature, sections) =>
  [
    `# ${title}`,
    `The words are in \`packages/content/src/${feature}\`. This page is made from them by \`pnpm copy\`, so change them there.`,
    ...sections,
  ].join("\n\n") + "\n";

/* ---------------------------------------------------------------- the course */

const KINDS = { insight: "Idea", howTo: "How to", practice: "Try it" };
const COURSES = ["me", "supporter"].map((audience) => [audience, PAGES[`course-${audience}`]]);

/** What a block waits for, or makes way for. */
const FACTS = {
  room: "they have a room to start with",
  reminder: "the evening reminder is on",
  guess: "they have rated a sort they guessed about",
  safetyDone: "the safety list is filled in",
  checkDue: "the monthly check is due",
  places: "Patterns can say where things tempt them",
  patterns: "Patterns has something else to say",
  evening: "it is evening",
  lookedBack: "they have looked back on today",
};
const facts = (all) => [all].flat().map((fact) => FACTS[fact] ?? fact);

function block({ when, unless, ifPicked, ...b }) {
  const only = [
    ...(ifPicked ? ["*Only when the last answer above is picked:*"] : []),
    ...(when ? [`*Only when ${facts(when).join(" or ")}:*`] : []),
    ...(unless ? [`*Left out when ${facts(unless).join(" or ")}:*`] : []),
  ];
  return [...only, words(b)].join("\n\n");
}

const ready = (ideas) => (ideas ? [`To tap: ${ideas.join(" · ")}`] : []);

function words(b) {
  switch (b.type) {
    case "text":
      return b.text;
    case "items":
      return b.items.map((item, i) => `${b.numbered ? `${i + 1}.` : "-"} ${item}`).join("\n");
    case "key":
      return `> **${b.text}**`;
    case "example":
      return `> **${b.title}**  \n> ${b.text}`;
    case "pick":
      return [
        `**${b.question}** (${b.many ? "pick any" : "pick one"})\n`,
        ...(b.again ? [`When the app knows already: **${b.again}**\n`] : []),
        ...Object.values(b.last ?? {}).map(
          (asked) => `By what they said last time: **${asked}**\n`,
        ),
        ...b.options.map((o) => `- [ ] ${o.label}${o.reply ? `  \n  → ${o.reply}` : ""}`),
        ...(b.reply ? [`\nAfter answering: ${b.reply}`] : []),
        ...(b.tells ? ["\nAfter answering: what Patterns says about it (see Learn)"] : []),
      ].join("\n");
    case "write":
      return [
        `**${b.label}** (a few words)`,
        ...(b.again ? [`When the app knows already: **${b.again}**`] : []),
        ...(b.help ? [b.help] : []),
        ...(b.placeholder ? [`Shown in the empty box: Such as ${b.placeholder}`] : []),
        ...ready(b.ideas),
      ].join("  \n");
    case "wrote":
      return `${b.before} (what they wrote earlier in the lesson)${b.after ? `  \n${b.after}` : ""}`;
    case "replies":
      return [
        "The first two that fit what they picked or wrote:",
        ...b.to.map(({ line, reply }) => `- **${line}**  \n  → ${reply}`),
        `- Something of their own  \n  → ${b.own}`,
      ].join("\n");
    case "told":
      return b.what === "guess"
        ? "(Their last guess about a sort, and how it was. The words are in Learn.)"
        : "(What Patterns says. The words are in Patterns.)";
    case "rate":
      return `**${b.question}**  \n0 is “${b.low}”, 10 is “${b.high}”`;
    case "twoSides":
      return [
        `**${b.left}** | **${b.right}** (two lists)${b.help ? `  \n${b.help}` : ""}`,
        ...ready(b.ideas.left),
        ...ready(b.ideas.right),
      ].join("  \n");
    case "sortGame":
      return [
        b.prompt,
        `Piles: ${b.piles.join(" · ")}`,
        b.things.map((t) => `- **${t.name}**  \n  → ${t.note}`).join("\n"),
        `At the end: ${b.done}`,
      ].join("\n\n");
    case "tool":
      return `Second button: **${b.label}** (opens \`${b.route}\`)`;
    default:
      return list(b.type, b, 0, new Set()).join("\n");
  }
}

/** The answer that a card speaks to, as they read it. */
function needed({ id, value }, day) {
  const question = day.cards.flatMap((card) => card.blocks).find((b) => b.id === id);
  const picked = question.options?.find((option) => option.value === value)?.label;
  return picked
    ? `*Only when “${picked}” is one of the first two they picked under “${question.question}”*`
    : `*Only when they answered “${question.question ?? question.label ?? question.right}”*`;
}

/** With `than`, only the cards that read differently there, and nothing when none does. */
function courseDay(day, than) {
  const same = new Set(than?.cards.map((card) => JSON.stringify(card)));
  const cards = day.cards.flatMap((card, i) => {
    if (same.has(JSON.stringify(card))) return [];
    const basis = card.evidence?.length ? ` · rests on ${card.evidence.join(", ")}` : "";
    return [
      `### ${i + 1}. ${card.title}`,
      `*${KINDS[card.kind]} · ${card.id}${basis}*`,
      ...(card.needs ? [needed(card.needs, day)] : []),
      ...card.blocks.map(block),
      `Button: **${card.button}**`,
    ].join("\n\n");
  });
  if (than)
    return cards.length
      ? [`## Day ${day.number}, if they live together`, ...cards].join("\n\n")
      : "";
  const about = `${day.summary} About ${day.minutes} minutes, ${day.cards.length} cards.`;
  return [`## Day ${day.number} · ${day.title}`, about, ...cards].join("\n\n");
}

function courseFiles(module) {
  const days = Object.values(module.COURSE_DAYS).sort((a, b) => a.number - b.number);
  return COURSES.flatMap(([audience, title]) => {
    const own = days.filter((day) => day.audience === audience);
    // Whoever lives with the person they help reads some of the cards in other words.
    const theirs = module.courseDays(true);
    const text = own.flatMap((day) => [courseDay(day), courseDay(theirs[day.id], day)]);
    return own.length
      ? [[`course-${audience}.md`, page(title, "course", text.filter(Boolean))]]
      : [];
  });
}

/* ---------------------------------------------------------------------- run */

const all = readdirSync(SRC, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(SRC, entry.name, "index.ts")))
  .map((entry) => entry.name);
const wanted = process.argv.slice(2);
const unknown = wanted.filter((feature) => !all.includes(feature));
if (unknown.length)
  throw new Error(`No such feature: ${unknown.join(", ")}. There is ${all.join(", ")}.`);

// A full run starts clean, so a feature that was removed leaves no page behind.
if (!wanted.length) rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const written = [];
for (const feature of wanted.length ? wanted : all) {
  const module = await import(pathToFileURL(join(SRC, feature, "index.ts")).href);
  const pages =
    feature === "course" ? courseFiles(module) : [[`${feature}.md`, featureFile(feature, module)]];
  for (const [file, text] of pages) {
    writeFileSync(join(OUT, file), text);
    written.push(file);
    console.log(`docs/copy/${file}`);
  }
}

/** Where to start reading. The page names come from the pages, so a new feature shows up here. */
if (!wanted.length) {
  const order = Object.keys(PAGES);
  const place = (file) => (order.indexOf(file.slice(0, -3)) + 1 || order.length + 1) - 1;
  const lines = written
    .sort((a, b) => place(a) - place(b))
    .map(
      (file) => `1. [${readFileSync(join(OUT, file), "utf8").split("\n", 1)[0].slice(2)}](${file})`,
    );
  const about = [
    "# Every word in the app",
    "The pages are in the order a person meets them. `pnpm copy` makes them from `packages/content`, so change the words there.",
    "A bold name at the start of a line says where the words go. The words after it are what a person reads. The app fills in the parts in {curly brackets}.",
    lines.join("\n"),
  ];
  writeFileSync(join(OUT, "README.md"), `${about.join("\n\n")}\n`);
}
