import { help } from "./index";
import type { HelpResource } from "./index";

const resources: HelpResource[] = [
  ...help.sections.flatMap((s) => s.resources),
  ...help.outsideUS.resources,
  ...help.animals.resources,
];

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
