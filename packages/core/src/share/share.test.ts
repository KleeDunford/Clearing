import { emptyData } from "../data";
import { journalDateFor } from "../time";
import type { Data, PauseRecord, Reflection, SortSession } from "../types";
import { SHARE_IDS, shareIdeas } from ".";

const TODAY = "2027-01-05";
const YESTERDAY = "2027-01-04";
const at = (local: string) => new Date(local).getTime();

function data(patch: {
  reflections?: [string, string[]?][];
  sorts?: string[];
  pauses?: Partial<PauseRecord>[];
}): Data {
  const d = emptyData();
  for (const [id, things = []] of patch.reflections ?? [])
    d.reflections[id] = { id, cameIn: things.map((what) => ({ what })) } as Reflection;
  (patch.sorts ?? []).forEach((journalDate, i) => {
    d.sorts[`s${i}`] = { id: `s${i}`, journalDate, area: "Dad's desk" } as SortSession;
  });
  (patch.pauses ?? []).forEach((pause, i) => {
    d.pauses[`p${i}`] = { id: `p${i}`, waitResult: null, item: "Lamp", ...pause } as PauseRecord;
  });
  return d;
}
const idea = (d: Data, id: string, today = TODAY) => shareIdeas(d, today).find((i) => i.id === id);

test("offers every update, in the usual order, when nothing is logged", () => {
  const ideas = shareIdeas(emptyData(), TODAY);
  expect(ideas.map((i) => i.id)).toEqual(SHARE_IDS);
  expect(ideas.every((i) => i.day === "today" && !i.happened)).toBe(true);
});

test("puts what happened first and says which day it was", () => {
  const ideas = shareIdeas(
    data({
      reflections: [[YESTERDAY]],
      pauses: [{ journalDate: TODAY, outcome: "left" }],
      sorts: ["2027-01-03"],
    }),
    TODAY,
  );
  expect(ideas.slice(0, 2)).toEqual([
    { id: "lookBack", day: "yesterday", happened: true },
    { id: "leftBehind", day: "today", happened: true },
  ]);
  expect(ideas).toHaveLength(SHARE_IDS.length);
});

test("after a hard day, asking for a call comes before any news", () => {
  const d = data({ reflections: [[YESTERDAY]], sorts: [TODAY] });
  expect(shareIdeas(d, TODAY)[0]?.id).toBe("lookBack");
  d.reflections[YESTERDAY]!.dayRating = 2;
  expect(shareIdeas(d, TODAY)[0]).toEqual({ id: "badNight", day: "today", happened: false });
  d.reflections[YESTERDAY]!.dayRating = 4;
  expect(shareIdeas(d, TODAY)[0]?.id).toBe("lookBack");
});

test("something that came in is offered exactly like something left behind", () => {
  const left = data({ pauses: [{ journalDate: TODAY, outcome: "left" }] });
  const took = data({ pauses: [{ journalDate: TODAY, outcome: "took" }] });
  expect(shareIdeas(left, TODAY)[0]).toEqual({ id: "leftBehind", day: "today", happened: true });
  expect(shareIdeas(took, TODAY)[0]).toEqual({ id: "cameIn", day: "today", happened: true });
  const logged = data({ reflections: [[YESTERDAY, ["A chair"]]] });
  expect(idea(logged, "cameIn")).toMatchObject({ day: "yesterday", happened: true });
  expect(idea(data({ reflections: [[TODAY]] }), "cameIn")?.happened).toBe(false);
});

test("after waiting, the day is the one they decided on, and 2 am belongs to the night before", () => {
  const waited: Partial<PauseRecord> = { journalDate: "2026-12-20", outcome: "waiting" };
  const open = data({ pauses: [{ ...waited, journalDate: TODAY }] });
  expect(shareIdeas(open, TODAY).some((i) => i.happened)).toBe(false);

  const updatedAt = at("2027-01-06T02:00:00");
  expect(journalDateFor(updatedAt)).toBe(TODAY);
  const decided = data({ pauses: [{ ...waited, waitResult: "left", updatedAt }] });
  expect(idea(decided, "leftBehind")).toMatchObject({ day: "today", happened: true });
  expect(idea(decided, "leftBehind", "2027-01-06")).toMatchObject({ day: "yesterday" });
  expect(idea(decided, "leftBehind", "2027-02-05")?.happened).toBe(false);
  expect(idea(decided, "cameIn")?.happened).toBe(false);
});

test("carries no names, notes or amounts from the records", () => {
  const ideas = shareIdeas(
    data({
      sorts: [TODAY, TODAY],
      pauses: [{ journalDate: TODAY, outcome: "left" }],
      reflections: [[TODAY, ["A chair", "A lamp"]]],
    }),
    TODAY,
  );
  for (const i of ideas) expect(Object.keys(i).sort()).toEqual(["day", "happened", "id"]);
  expect(JSON.stringify(ideas)).not.toMatch(/lamp|desk|chair|\d/i);
});
