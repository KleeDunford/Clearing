import { applyChanges, emptyData, keepDraft, patchMain, put } from "../data";
import { createMaybeBox, keepMaybeLook } from "../maybe";
import { newPauseDraft, savePause } from "../pause";
import { keepUnfinished, openLookBack, saveReflection, unfinishedDay } from "../reflect";
import type { ReflectionDraft } from "../reflect";
import { newSortDraft } from "../sort";
import type { Change, Data, Ms } from "../types";
import { exportData, importChanges, parseBackup } from ".";

const DAY = "2027-01-05";
const at = (local: string) => new Date(local).getTime();
const EVENING = at("2027-01-05T20:00:00");
const NIGHT = at("2027-01-05T22:00:00");
const WEEK_LATER = at("2027-01-12T09:00:00");

const run = (data: Data, ...steps: ((data: Data) => Change[])[]) =>
  steps.reduce((d, step) => applyChanges(d, step(d)), data);
const began = (now: Ms) => (d: Data) => [patchMain(d, "profile", { onrampDoneAt: now }, now)];
const day = (d: Data, patch: Partial<ReflectionDraft>, now: Ms) => {
  const { base, draft } = openLookBack(d, DAY, now);
  return { base, draft: { ...draft, ...patch } };
};
const leave = (patch: Partial<ReflectionDraft>, now: Ms) => (d: Data) =>
  keepUnfinished(d, DAY, { ...day(d, patch, now), step: "day", seen: ["cameIn", "day"] }, now);
const save = (patch: Partial<ReflectionDraft>, now: Ms) => (d: Data) => {
  const { base, draft } = day(d, patch, now);
  return saveReflection(d, draft, now, { base });
};
const lamp = { ...newPauseDraft(EVENING, "lamp", { length: "full", item: "Blue lamp" }) };
const shelf = { ...newSortDraft(emptyData(), EVENING, "shelf"), area: "The shelf" };

const old = run(
  emptyData(),
  began(at("2026-12-01T10:00:00")),
  (d) => createMaybeBox(d, { id: "box", label: "Cables", revisitOn: DAY }, EVENING - 1000),
  (d) => keepDraft(d, "pause", lamp, EVENING),
  (d) => keepDraft(d, "sort", shelf, EVENING),
  (d) => keepDraft(d, "checkIn", { step: "life", answers: { space: 2 }, note: "" }, EVENING),
  (d) =>
    keepMaybeLook(
      d,
      "box",
      { step: "next", needed: false, next: null, until: DAY, note: "" },
      EVENING,
    ),
  (d) => keepDraft(d, "words:notebook:reframe:new", { text: "It can wait" }, EVENING),
  leave({ learned: "Carol called" }, EVENING),
);
const copyOf = (d: Data, now = NIGHT) => {
  const file = parseBackup(JSON.stringify(exportData(d, now, "0.1.0")));
  if (!file.ok) throw new Error(file.problem);
  return file;
};
/** The device with the file brought in, which a second time changes nothing. */
const bringInto = (device: Data, now = NIGHT, file = copyOf(old).backup) => {
  const d = applyChanges(device, importChanges(device, file, now));
  expect(importChanges(d, file, now + 1000)).toEqual([]);
  return d;
};

test("what was started and left halfway goes into the file, and can be gone on with", () => {
  expect(copyOf(old).dropped).toBe(0);
  const there = bringInto(emptyData());
  expect(there.drafts).toEqual(old.drafts);
  expect(unfinishedDay(there, DAY)!.draft.learned).toBe("Carol called");
});

test("an evening whose day has closed by then is saved, as it would have been", () => {
  const there = bringInto(emptyData(), WEEK_LATER);
  expect(there.reflections[DAY]).toMatchObject({ learned: "Carol called", createdAt: EVENING });
  expect(unfinishedDay(there, DAY)).toBeNull();
  expect(there.ledger[`jg:${DAY}`]).toBeDefined();
});

test("nothing newer or finished here gives way to it", () => {
  const { box: _, ...noBox } = old.maybeBoxes;
  const other = newPauseDraft(NIGHT, "rug", { length: "full", item: "Rug" });
  const since = run(
    { ...old, maybeBoxes: noBox, drafts: emptyData().drafts },
    (d) => savePause(d, { ...lamp, outcome: "left", trail: ["item", "choice"] }, NIGHT),
    (d) => keepDraft(d, "pause", other, EVENING - 1000),
    (d) => keepDraft(d, "sort", { ...shelf, area: "The shelf by the door" }, NIGHT),
    (d) => createMaybeBox(d, { id: "box", label: "Cables", revisitOn: DAY }, NIGHT),
    save({ learned: "My sister called" }, NIGHT),
  );
  const { drafts, reflections } = bringInto(since, NIGHT + 1000);
  expect(Object.keys(drafts).sort()).toEqual(["checkIn", "pause", "sort"]);
  expect(drafts.pause!.value).toMatchObject({ item: "Rug" });
  expect(drafts.sort!.value).toMatchObject({ area: "The shelf by the door" });
  // The words of the same evening, which they have changed since.
  expect(reflections[DAY]!.learned).toBe("My sister called");
});

test("on a phone just set up, the evening begun there and the one in the file are one", () => {
  const fresh = (...steps: ((data: Data) => Change[])[]) =>
    run(emptyData(), began(NIGHT - 2000), ...steps);
  const half = bringInto(fresh(leave({ learned: "New phone", dayRating: 4 }, NIGHT - 1000)));
  expect(unfinishedDay(half, DAY)!.draft).toMatchObject({
    learned: "Carol called\nNew phone",
    dayRating: 4,
  });
  const saved = bringInto(fresh(save({ learned: "New phone", dayRating: 4 }, NIGHT - 1000)));
  expect(saved.drafts.lookBack).toBeUndefined();
  expect(saved.reflections[DAY]).toMatchObject({
    learned: "Carol called\nNew phone",
    dayRating: 4,
  });
});

test("one that can't be read is left out and counted", () => {
  const { drafts, ...file } = exportData(old, NIGHT, "0.1.0");
  const bad = [
    { ...old.drafts.pause!, value: { ...lamp, item: 5 } },
    { ...old.drafts.sort!, value: { ...shelf, trail: [] } },
    { ...old.drafts.lookBack!, value: { [DAY]: { draft: {}, step: "day", at: EVENING } } },
    { ...old.drafts.maybe!, shape: 2 },
    { ...old.drafts.checkIn!, id: "constructor" },
  ];
  const parsed = parseBackup(JSON.stringify({ ...file, drafts: [...bad, drafts!.at(-1)] }));
  expect(parsed).toMatchObject({ ok: true, dropped: bad.length });
  expect(parsed.ok && parsed.backup.drafts).toHaveLength(1);
  // A file from before 2027 has none.
  expect(parseBackup(JSON.stringify(file))).toMatchObject({ ok: true, dropped: 0 });
  // Half a thought is never part of what sync sends: it goes by its own list.
  expect(put("drafts", drafts![0]!).collection in file.records).toBe(false);
});
