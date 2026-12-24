/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cardsFor } from "@clearing/core";
import type { Belief, LessonFact, RoomKind, Route } from "@clearing/core";
import { COURSE_DAYS, courseDays, ME_DAYS, SUPPORTER_DAYS } from ".";
import type { CardBlock, CourseDay } from ".";
import { roomWords } from "../rooms";

const REPO = join(__dirname, "../../../..");
const DAYS = [...ME_DAYS, ...SUPPORTER_DAYS];
const cardsOf = (days: typeof DAYS) =>
  days.flatMap((day) => day.cards.map((card) => ({ day, card })));
/** Every card there is. A supporter's can read differently for someone who lives with them. */
const TOGETHER = Object.values(courseDays(true)).filter((day) => day.audience === "supporter");
const CARDS = [...cardsOf(DAYS), ...cardsOf(TOGETHER)];
const BLOCKS = CARDS.flatMap(({ day, card }) => card.blocks.map((block) => ({ day, card, block })));

/**
 * A lesson as different people read it: with nothing answered, with any one or two of the answers
 * that a card speaks to, and with something on the second of two sides.
 */
function readings(day: CourseDay) {
  const spokenTo = day.cards.flatMap(({ needs }) => (needs ? [needs] : []));
  const values = spokenTo.flatMap(({ id, value }) => (value ? [{ id, value }] : []));
  const sides = spokenTo.filter(({ value }) => !value).map(({ id }) => [id, ["", "x"]]);
  const picked = values.flatMap((a) =>
    values.map((b) => ({ [a.id]: [...new Set([a.value, b.value])] })),
  );
  return [{}, ...picked].map((answers) =>
    cardsFor(day, { ...Object.fromEntries(sides), ...answers }),
  );
}

const words = (...texts: (string | undefined)[]) =>
  texts.filter(Boolean).join(" ").split(/\s+/).filter(Boolean).length;

const details = (block: CardBlock & { type: "pick" }) => block.options.map((o) => o.detail);

/** What a person reads on the card before they answer. Options and replies have their own limits. */
function reading(block: CardBlock): number {
  switch (block.type) {
    case "text":
    case "key":
      return words(block.text);
    case "items":
      return words(...block.items);
    case "example":
      return words(block.title, block.text);
    case "pick":
    case "rate":
      // Labels can have a second line, which is read before answering too.
      return words(block.question, ...(block.type === "pick" ? details(block) : []));
    case "write":
      return words(block.label, block.help);
    case "twoSides":
      return words(block.left, block.right, block.help);
    case "sortGame":
      return words(block.prompt);
    // Their own words, whose length nobody knows.
    case "wrote":
      return words(block.before, block.after);
    // At most two of them.
    case "replies":
      return 2 * Math.max(...block.to.map(({ line, reply }) => words(line, reply)));
    case "told":
      return 15;
    case "tool":
      return 0;
  }
}

/** What the app can know when a card comes up: nothing, or one thing at a time. */
const FACTS: (LessonFact | null)[] = [
  null,
  "room",
  "reminder",
  "evening",
  "lookedBack",
  "guess",
  "safetyDone",
  "safetyOpen",
  "checkDue",
  "places",
  "patterns",
];
const shown = (block: CardBlock, fact: LessonFact | null) =>
  (!block.when || block.when === fact) && ![block.unless ?? []].flat().includes(fact as LessonFact);

/** The route file Expo Router would use, "/reflect/today" being reflect/[date].tsx. */
function routeExists(address: string): boolean {
  const app = join(REPO, "apps/mobile/src/app");
  const route = address.split("?")[0]!;
  const parent = route.slice(0, route.lastIndexOf("/"));
  return [
    `${route}.tsx`,
    `${route}/index.tsx`,
    `(tabs)${route}.tsx`,
    `${parent}/[id].tsx`,
    `${parent}/[date].tsx`,
    `${parent}/[part].tsx`,
  ].some((file) => existsSync(join(app, file)));
}

test("the ten days are in order, and the first is the one that is asked for", () => {
  expect(ME_DAYS.map((day) => day.id)).toEqual(Array.from({ length: 10 }, (_, i) => `me-${i + 1}`));
  expect(ME_DAYS.filter((day) => day.required).map((day) => day.id)).toEqual(["me-1"]);
  expect(Object.keys(COURSE_DAYS)).toHaveLength(DAYS.length);
  for (const day of DAYS) expect(day.id).toBe(`${day.audience}-${day.number}`);
});

test("card ids are unique and belong to their day, and answers do not overwrite each other", () => {
  for (const days of [DAYS, TOGETHER]) {
    const ids = cardsOf(days).map(({ card }) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
  }
  for (const { day, card } of CARDS) expect(card.id).toMatch(new RegExp(`^${day.id}-c\\d+$`));
  for (const day of [...DAYS, ...TOGETHER]) {
    const answers = day.cards.flatMap((card) =>
      card.blocks.flatMap((b) => ("id" in b ? b.id : [])),
    );
    expect(new Set(answers).size).toBe(answers.length);
  }
});

test.each(ME_DAYS.map((day) => [day.id, day] as const))(
  "%s is short, asks for something, and ends with one thing to do",
  (_, day) => {
    for (const cards of readings(day)) {
      expect(cards.length).toBeGreaterThanOrEqual(5);
      expect(cards.length).toBeLessThanOrEqual(10);
    }
    expect(day.minutes).toBeGreaterThanOrEqual(3);
    expect(day.minutes).toBeLessThanOrEqual(6);
    const asks = day.cards.filter((card) => card.blocks.some((block) => "id" in block));
    expect(asks.length).toBeGreaterThanOrEqual(2);
    expect(day.cards.at(-1)?.blocks.at(-1)?.type).toBe("tool");
  },
);

test("every card has a button, and every tool it opens is a screen in the app", () => {
  for (const { card } of CARDS) expect(card.button.trim()).not.toBe("");
  const missing = BLOCKS.flatMap(({ card, block }) =>
    block.type === "tool" && !routeExists(block.route) ? `${card.id}: ${block.route}` : [],
  );
  expect(missing).toEqual([]);
});

test("cards stay short", () => {
  const long: string[] = [];
  const check = (where: string, count: number, limit: number) => {
    if (count > limit) long.push(`${where}: ${count} words, limit ${limit}`);
  };
  for (const { card } of CARDS)
    for (const fact of FACTS) {
      const blocks = card.blocks.filter((block) => shown(block, fact));
      const count = blocks.map(reading).reduce((a, b) => a + b, 0);
      check(`${card.id}, ${fact ?? "nothing known"}`, count, 72);
    }
  for (const { card, block } of BLOCKS) {
    if (block.type === "pick") {
      check(`${card.id} reply`, words(block.reply), 35);
      for (const o of block.options) check(`${card.id} ${o.value}`, words(o.label, o.reply), 45);
    }
    if (block.type === "sortGame") {
      check(`${card.id} done`, words(block.done), 45);
      for (const thing of block.things) check(`${card.id} ${thing.name}`, words(thing.note), 20);
    }
  }
  expect(long).toEqual([]);
});

test("cards that state something name the finding they rest on", () => {
  const evidence = readFileSync(join(REPO, "docs/research/evidence.md"), "utf8");
  for (const { card } of CARDS) {
    if (card.kind !== "practice") expect([card.id, card.evidence ?? []]).not.toEqual([card.id, []]);
    for (const code of card.evidence ?? []) expect(evidence).toContain(`**${code} ·`);
  }
});

test("whatever the app knows, a card has something on it, and a lesson ends with one thing to do", () => {
  for (const { day, card } of CARDS)
    for (const fact of FACTS) {
      const blocks = card.blocks.filter((block) => shown(block, fact));
      expect([card.id, fact, blocks.length > 0]).toEqual([card.id, fact, true]);
      if (day.audience === "me" && card === day.cards.at(-1))
        expect([card.id, fact, blocks.at(-1)?.type]).toEqual([card.id, fact, "tool"]);
    }
});

test("reminders are promised to someone who has them on, and a browser never can", () => {
  const promises = BLOCKS.filter(({ block }) =>
    /\bremind(s|er|ers)? you\b/.test(JSON.stringify(block)),
  );
  expect(promises.length).toBeGreaterThan(0);
  const toAnyone = promises.filter(({ block }) => block.when !== "reminder");
  expect(toAnyone.map(({ card }) => card.id)).toEqual([]);
});

test("a drawing is used once in a lesson, however it is read", () => {
  for (const day of ME_DAYS)
    for (const cards of readings(day)) {
      const spots = cards.flatMap((card) => card.spot ?? []);
      expect([day.id, spots.length]).toEqual([day.id, new Set(spots).size]);
    }
});

test("a drawing stands for one thing: the hands for “I’m stuck on one thing” only", () => {
  const withHands = CARDS.filter(({ card }) => card.spot === "hands");
  for (const { card } of withHands)
    expect(card.blocks.at(-1)).toMatchObject({ type: "tool", route: "/reframes" });
});

test("a card that speaks to an answer comes after the question, and the answer can be given", () => {
  const asked = (day: CourseDay, before: string, id: string) =>
    day.cards
      .slice(
        0,
        day.cards.findIndex((card) => card.id === before),
      )
      .flatMap((card) => card.blocks)
      .find((block) => "id" in block && block.id === id);
  for (const { day, card } of CARDS) {
    if (card.needs) {
      const question = asked(day, card.id, card.needs.id);
      expect([card.id, question?.type]).toEqual([card.id, card.needs.value ? "pick" : "twoSides"]);
      if (question?.type === "pick")
        expect(question.options.map((o) => o.value)).toContain(card.needs.value);
    }
    for (const block of card.blocks) {
      if (block.type !== "replies") continue;
      const sides = asked(day, card.id, block.answer);
      if (sides?.type !== "twoSides") throw new Error(`${card.id} answers nothing`);
      expect(block.to.map(({ line }) => line)).toEqual(sides.ideas.right);
    }
  }
});

test("a card that comes back after the lessons says something by itself and asks nothing", () => {
  const back = CARDS.filter(({ card }) => card.goesWith);
  for (const moment of ["tempted", "cameIn", "sorted", "away", "quiet"])
    expect(back.map(({ card }) => card.goesWith)).toContain(moment);
  // Two at least, or the same one would come every other week.
  expect(back.filter(({ card }) => card.goesWith === "quiet").length).toBeGreaterThan(1);
  for (const { card } of back)
    for (const block of card.blocks) {
      expect([card.id, block.when, block.unless]).toEqual([card.id, undefined, undefined]);
      expect(["text", "items", "key", "example"]).toContain(block.type);
    }
});

test("an example in an empty box goes on after “Such as”", () => {
  const examples = BLOCKS.flatMap(({ block }) =>
    block.type === "write" && block.placeholder ? [block.placeholder] : [],
  );
  expect(examples.length).toBeGreaterThan(0);
  for (const text of examples) expect(text).toMatch(/^[a-z“]/);
});

test("every lesson has a drawing of its own, which is the one on its first card", () => {
  const own = ME_DAYS.map((day) => day.cards[0]?.spot);
  expect(own).not.toContain(undefined);
  expect(new Set(own).size).toBe(own.length);
});

test("a lesson calls a room what the Rooms screen calls it, and has all of them", () => {
  const lists = BLOCKS.flatMap(({ block }) =>
    block.type === "pick" && block.savesTo === "profile.firstRoom" ? [block.options] : [],
  );
  expect(lists.length).toBeGreaterThan(0);
  for (const options of lists)
    for (const [kind, { name }] of Object.entries(roomWords.kinds) as [
      RoomKind,
      { name: string },
    ][])
      expect(options).toContainEqual({ value: kind, label: name });
});

test("answers the app uses elsewhere are in the app's own terms", () => {
  // The five there can be for a thing they have at home.
  const beliefs: Belief[] = ["emotional", "memory", "control", "responsibility", "repair"];
  const routes: Route[] = ["bought", "free", "gift", "found"];
  for (const { block } of BLOCKS) {
    if (block.type !== "pick" || !block.savesTo) continue;
    const values = block.options.map((option) => option.value);
    if (block.savesTo === "beliefs") expect(beliefs).toEqual(expect.arrayContaining(values));
    if (block.savesTo === "profile.acquires")
      expect(routes).toEqual(expect.arrayContaining(values));
    // What these mean is in core/course.
    if (block.savesTo === "safety.paths")
      expect(values).toEqual(["clear", "tight", "blocked", "private"]);
    if (block.savesTo === "safety.alarms")
      expect(values).toEqual(["work", "silent", "reach", "later"]);
    // "" is for "I'm not sure" on the list. "I'd rather not say" is never said back.
    if (block.last)
      expect([...values, ""]).toEqual(expect.arrayContaining(Object.keys(block.last)));
    if (block.savesTo.startsWith("safety.")) expect(Object.keys(block.last ?? {})).toHaveLength(4);
    if (block.savesTo === "reminder.time") expect(values).toEqual(["dinner", "tv", "bed", "see"]);
  }
});
