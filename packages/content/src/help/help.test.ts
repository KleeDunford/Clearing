/// <reference types="node" />
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { help, helpFor } from "./index";
import type { HelpResource } from "./index";

const resources: HelpResource[] = [
  ...help.sections.flatMap((s) => s.resources),
  ...helpFor("supporter").flatMap((s) => s.resources),
  ...help.outsideUS.resources,
  ...help.animals.resources,
];

test("starts with danger, then distress, then someone to talk to", () => {
  expect(help.sections.map((s) => s.id)).toEqual([
    "danger",
    "hardTime",
    "talk",
    "home",
    "housing",
    "person",
    "family",
  ]);
  expect(help.sections[0]?.resources[0]?.id).toBe("911");
  expect(help.sections[1]?.resources[0]?.id).toBe("988");
});

test("someone here for another person gets the same numbers, and their own pages first", () => {
  const theirs = helpFor("supporter");
  expect(theirs.map((s) => s.id).slice(0, 4)).toEqual(["danger", "hardTime", "cantWait", "talk"]);
  expect(theirs[0]?.resources[0]?.id).toBe("911");
  expect(theirs[1]?.resources[0]?.id).toBe("988");
  // It is somebody else's home: nothing in the titles or the advice says otherwise.
  const mine = theirs.flatMap(({ title, intro, tips = [], then = [], ways }) => [
    ...[title, intro, ...tips, ...then].map((text) => text.replace(/“[^”]*”/g, "")),
    ...(ways?.links ?? []).flatMap((way) => [way.title, way.detail]),
  ]);
  expect(mine.filter((text) => /\b(my|your) (home|things|smoke|city)\b|\bI\b/i.test(text))).toEqual(
    [],
  );
  for (const { id, resources: people } of help.sections)
    if (id !== "family" && id !== "talk")
      expect(theirs.find((s) => s.id === id)?.resources).toEqual(people);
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
  const pages = files.map((file) => `/${file.replace(/(\/?index)?\.tsx$/, "")}`);
  const ways = [...help.sections, ...helpFor("supporter")].flatMap((s) => s.ways?.links ?? []);
  expect(ways.length).toBeGreaterThan(0);
  for (const { route } of ways) expect(pages).toContain(route.replace(/\?.*/, ""));
});
