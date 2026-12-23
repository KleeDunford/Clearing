import {
  applyChanges,
  emptyData,
  exportData,
  gladeView,
  findings,
  guessVsReal,
  journalDateFor,
  parseBackup,
} from "@clearing/core";
import { exampleDays } from "./example-days";

// A morning and a late night, on different weekdays, and in the week the clocks change.
it.each([new Date(2027, 0, 26, 9), new Date(2027, 2, 17, 23, 50), new Date(2027, 5, 6, 1, 30)])(
  "three weeks up to last night, whole and full enough to look at (%s)",
  (when) => {
    const now = when.getTime();
    const today = journalDateFor(now);
    const data = applyChanges(emptyData(), exampleDays(now));

    // Every record has the shape the app expects, and none is from the future.
    const file = parseBackup(JSON.stringify(exportData(data, now, "")));
    expect(file).toMatchObject({ ok: true, dropped: 0 });
    const records = Object.values(data).flatMap((c) => Object.values(c));
    expect(records.filter((r) => r.updatedAt > now)).toEqual([]);

    expect(data.reflections[today]).toBeUndefined();
    expect(Object.values(data.maybeBoxes)).toHaveLength(1);
    expect(Object.values(data.sorts).some((s) => s.letGoPlan)).toBe(true);
    expect(guessVsReal(data)).toMatchObject({ ready: true, harder: 1 });
    const found = findings(data, today).map((f) => f.code);
    expect(found).toEqual(expect.arrayContaining(["easier", "roomBetter"]));
    const glade = gladeView(data, today);
    expect(glade.unseen.length).toBeGreaterThan(0);
    expect(glade.parts.length).toBeGreaterThan(1);
  },
);
