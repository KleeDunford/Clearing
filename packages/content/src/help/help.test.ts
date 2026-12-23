import { help } from "./index";
import type { HelpResource } from "./index";

const resources: HelpResource[] = [
  ...help.sections.flatMap((s) => s.resources),
  ...help.outsideUS.resources,
  ...help.animals.resources,
];

/** Every string on the screen, found by walking the object. `source` and `href` aren't shown. */
function words(value: unknown, key = ""): string[] {
  if (["source", "href", "id", "kind", "checkedOn"].includes(key)) return [];
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap((v) => words(v));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([k, v]) => words(v, k));
  return [];
}

test("starts with danger, then distress, then the home", () => {
  expect(help.sections.map((s) => s.id)).toEqual([
    "danger",
    "hardTime",
    "home",
    "housing",
    "person",
    "family",
  ]);
  expect(help.sections[0]?.resources[0]?.id).toBe("911");
  expect(help.sections[1]?.resources[0]?.id).toBe("988");
});

test("every number on a button is the number it dials", () => {
  for (const { id, actions } of resources) {
    expect(actions.length).toBeGreaterThan(0);
    for (const { kind, label, spoken, href } of actions) {
      if (kind === "web") {
        expect(href).toMatch(/^https:\/\//);
        continue;
      }
      expect(href).toMatch(kind === "call" ? /^tel:\+?\d+$/ : /^sms:\d+$/);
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

test("keeps to the brief's words", () => {
  const banned =
    /hoarder|\bclutter|\bjunk\b|\bmess\b|\bdirty\b|\blazy\b|addict|failure|\bshould\b|\bjust\b|\bsimply\b|\bonly\b|!|—|empower|journey/i;
  expect(words(help).filter((text) => banned.test(text))).toEqual([]);
});
