/// <reference types="node" />
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { help, helpFor, openFirst } from "./index";
import type { HelpResource } from "./index";

const every = [...help.sections, ...helpFor("supporter"), ...helpFor("supporter", true), help.hurt];
const resources: HelpResource[] = [
  ...every.flatMap((s) => [...s.resources, ...(s.parts ?? []).flatMap((p) => p.resources ?? [])]),
  ...help.outsideUS.resources,
  ...help.animals.resources,
];

test("starts with danger, then distress, then someone to talk to", () => {
  expect(help.sections.map((s) => s.id)).toEqual([
    "danger",
    "hardTime",
    "talk",
    "housing",
    "home",
    "person",
    "therapist",
    "money",
    "shopping",
    "cleared",
    "family",
  ]);
  expect(help.sections[0]?.resources[0]?.id).toBe("911");
  expect(help.sections[1]?.resources[0]?.id).toBe("988");
});

test("someone here for another person gets the same numbers, and their own pages first", () => {
  const theirs = helpFor("supporter");
  expect(theirs.map((s) => s.id).slice(0, 5)).toEqual([
    "danger",
    "hardTime",
    "cantWait",
    "far",
    "talk",
  ]);
  expect(theirs[0]?.resources[0]?.id).toBe("911");
  expect(theirs[1]?.resources[0]?.id).toBe("988");
  // It is somebody else's home: nothing in the titles or the advice says otherwise.
  const mine = theirs.flatMap(({ title, intro, tips = [], then = [], ways, before, ...rest }) => [
    ...[title, intro, ...tips, ...then, ...(before?.tips ?? [])].map((text) =>
      text.replace(/“[^”]*”/g, ""),
    ),
    ...(ways?.links ?? []).flatMap((way) => [way.title, way.detail]),
    ...rest.resources.flatMap(({ name, what, note = "" }) => [name, what, note]),
  ]);
  expect(mine.filter((text) => /\b(my|your) (home|things|smoke|city)\b|\bI\b/i.test(text))).toEqual(
    [],
  );
  // The people and their numbers are the same. What is said of them can differ.
  const reached = (section?: { resources: HelpResource[] }) =>
    section?.resources.map(({ id, actions }) => ({ id, actions }));
  for (const section of help.sections)
    if (!["family", "talk", "cleared", "money", "shopping"].includes(section.id))
      expect(reached(theirs.find((s) => s.id === section.id))).toEqual(reached(section));
});

test("for someone who lives there it is their home too, and nothing is about another town", () => {
  const theirs = helpFor("supporter", true);
  expect(theirs.map((s) => s.id)).not.toContain("far");
  const text = JSON.stringify(
    theirs.map(({ title, intro, tips, ways }) => [title, intro, tips, ways]),
  );
  expect(text).not.toMatch(/their (home|town|ZIP)|where they (live|sleep)/);
  expect(text).toMatch(/Is our home safe/);
});

test("whoever was hurt or frightened gets the number for that, with 911 beside it", () => {
  expect(help.hurt.resources.map((r) => r.id)).toEqual(["911", "hotline"]);
  // It is behind one line, and doesn't make either list longer.
  for (const sections of [help.sections, helpFor("supporter")])
    expect(sections.map((s) => s.id)).not.toContain("hurt");
});

test("what is open now stands first, and a closed line says when it opens", () => {
  const { resources: people } = helpFor("supporter").find((s) => s.id === "talk")!;
  expect(people.map((r) => r.id)).toEqual(["nami-family", "988", "iocdf-family"]);
  // Thursday, December 24, 2026, at 11 in the evening and at 3 in the afternoon in New York.
  const late = openFirst(people, Date.UTC(2026, 11, 25, 4));
  expect(late.map((r) => r.resource.id)).toEqual(["988", "iocdf-family", "nami-family"]);
  expect(late.at(-1)?.opens).toBe(Date.UTC(2026, 11, 25, 15));
  const day = openFirst(people, Date.UTC(2026, 11, 24, 20));
  expect(day.map((r) => r.resource.id)).toEqual(["nami-family", "988", "iocdf-family"]);
  expect(day.every((r) => r.opens === null)).toBe(true);
});

test("every number on a button is the number it dials", () => {
  for (const { id, actions } of resources) {
    expect(actions.length).toBeGreaterThan(0);
    for (const { kind, label, spoken, href } of actions) {
      if (kind === "web") {
        expect(href).toMatch(/^https:\/\//);
        continue;
      }
      expect(href).toMatch(kind === "call" ? /^tel:\+?\d+$/ : /^sms:\d+(\?&body=[A-Z]+)?$/);
      // The word filled in for them is the word the button names.
      expect(/body=(\w+)/.exec(href)?.[1]).toBe(/^Text ([A-Z]+) to/.exec(label)?.[1]);
      const dialled = href.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
      const digits = (text = "") => text.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
      expect({ id, shown: digits(label), said: digits(spoken) }).toEqual({
        id,
        shown: dialled,
        said: dialled,
      });
    }
  }
});

test("every resource says where and when it was checked", () => {
  for (const { source, checkedOn } of resources) {
    expect(source).toMatch(/^https:\/\//);
    expect(checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const shown = new Date(`${checkedOn}T00:00:00Z`).toLocaleDateString("en-US", {
      dateStyle: "long",
      timeZone: "UTC",
    });
    expect(help.checked).toContain(shown);
  }
});

test("every page a line in Help opens is there", () => {
  const app = join(__dirname, "../../../../apps/mobile/src/app");
  const files = readdirSync(app, { recursive: true, encoding: "utf8" });
  // A folder in brackets, such as (tabs), isn't part of an address.
  const pages = files.map(
    (file) => `/${file.replace(/\([^)]*\)\//g, "").replace(/(\/?index)?\.tsx$/, "")}`,
  );
  const ways = every.flatMap((s) => [
    ...(s.ways?.links ?? []),
    ...(s.parts ?? []).flatMap((p) => p.links ?? []),
  ]);
  expect(ways.length).toBeGreaterThan(0);
  for (const { route } of ways) expect(pages).toContain(route.replace(/\?.*/, ""));
});

test("somebody who asks for a hand or about a letter isn't given a name for themselves", () => {
  for (const audience of ["me", "supporter"] as const)
    for (const { id, title, intro, tips = [], ways, resources: who } of helpFor(audience)) {
      if (!["person", "housing", "home", "money", "shopping"].includes(id)) continue;
      const first = [
        title,
        intro,
        ...tips,
        ...(ways?.links ?? []).flatMap((w) => [w.title, w.detail]),
      ];
      const all = [...first, ...who.flatMap((r) => [r.name, r.what, r.note ?? ""])];
      expect({ audience, id, named: all.filter((s) => /hoard|disab/i.test(s)) }).toEqual({
        audience,
        id,
        named: [],
      });
    }
});
