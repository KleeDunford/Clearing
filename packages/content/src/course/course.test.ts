/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Belief, RoomKind, Route } from "@clearing/core";
import { COURSE_DAYS, ME_DAYS, SUPPORTER_DAYS } from ".";
import type { CardBlock } from ".";
import { roomWords } from "../rooms";

const REPO = join(__dirname, "../../../..");
const DAYS = [...ME_DAYS, ...SUPPORTER_DAYS];
const CARDS = DAYS.flatMap((day) => day.cards.map((card) => ({ day, card })));
const BLOCKS = CARDS.flatMap(({ day, card }) => card.blocks.map((block) => ({ day, card, block })));

const words = (...texts: (string | undefined)[]) =>
  texts.filter(Boolean).join(" ").split(/\s+/).filter(Boolean).length;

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
      return words(block.question);
    case "write":
      return words(block.label, block.help);
    case "twoSides":
      return words(block.left, block.right, block.help);
    case "sortGame":
      return words(block.prompt);
    case "tool":
      return 0;
  }
}

/** The route file Expo Router would use, "/reflect/today" being reflect/[date].tsx. */
function routeExists(route: string): boolean {
  const app = join(REPO, "apps/mobile/src/app");
  const parent = route.slice(0, route.lastIndexOf("/"));
  return [
    `${route}.tsx`,
    `${route}/index.tsx`,
    `(tabs)${route}.tsx`,
    `${parent}/[id].tsx`,
    `${parent}/[date].tsx`,
  ].some((file) => existsSync(join(app, file)));
}

test("the ten days are in order, and the first is the one that is asked for", () => {
  expect(ME_DAYS.map((day) => day.id)).toEqual(Array.from({ length: 10 }, (_, i) => `me-${i + 1}`));
  expect(ME_DAYS.filter((day) => day.required).map((day) => day.id)).toEqual(["me-1"]);
  expect(Object.keys(COURSE_DAYS)).toHaveLength(DAYS.length);
  for (const day of DAYS) expect(day.id).toBe(`${day.audience}-${day.number}`);
});

test("card ids are unique and belong to their day, and answers do not overwrite each other", () => {
  const ids = CARDS.map(({ card }) => card.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const { day, card } of CARDS) expect(card.id).toMatch(new RegExp(`^${day.id}-c\\d+$`));
  for (const day of DAYS) {
    const answers = day.cards.flatMap((card) =>
      card.blocks.flatMap((b) => ("id" in b ? b.id : [])),
    );
    expect(new Set(answers).size).toBe(answers.length);
  }
});

test.each(ME_DAYS.map((day) => [day.id, day] as const))(
  "%s is short, asks for something, and ends with one thing to do",
  (_, day) => {
    expect(day.cards.length).toBeGreaterThanOrEqual(6);
    expect(day.cards.length).toBeLessThanOrEqual(10);
    expect(day.minutes).toBeGreaterThanOrEqual(4);
    expect(day.minutes).toBeLessThanOrEqual(7);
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
  for (const { card } of CARDS) {
    check(
      card.id,
      card.blocks.map(reading).reduce((a, b) => a + b, 0),
      72,
    );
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

test("a lesson calls a room what the Rooms screen calls it", () => {
  const names = BLOCKS.flatMap(({ block }) =>
    block.type === "pick" && block.startsWith === "firstRoom" ? block.options : [],
  ).filter((option) => option.value !== "unsure");
  expect(names.length).toBeGreaterThan(0);
  for (const { value, label } of names) expect(label).toBe(roomWords.kinds[value as RoomKind].name);
});

test("answers the app uses elsewhere are in the app's own terms", () => {
  const beliefs: Belief[] = ["emotional", "memory", "control", "responsibility"];
  const routes: Route[] = ["bought", "free", "gift", "found"];
  for (const { block } of BLOCKS) {
    if (block.type !== "pick" || !block.savesTo) continue;
    const values = block.options.map((option) => option.value);
    if (block.savesTo === "beliefs") expect(beliefs).toEqual(expect.arrayContaining(values));
    if (block.savesTo === "profile.acquires")
      expect(routes).toEqual(expect.arrayContaining(values));
    // The times for these are in core/course.
    if (block.savesTo === "reminder.time") expect(values).toEqual(["dinner", "tv", "bed", "see"]);
  }
});
