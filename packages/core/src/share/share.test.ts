import { emptyData } from "../data";
import type { Data, PauseRecord, Reflection, SortSession } from "../types";
import { SHARE_IDS, shareIdeas } from ".";

const TODAY = "2027-01-05";
const YESTERDAY = "2027-01-04";

function data(patch: {
  reflections?: string[];
  sorts?: string[];
  pauses?: [string, PauseRecord["outcome"]][];
}): Data {
  const d = emptyData();
  for (const id of patch.reflections ?? []) d.reflections[id] = { id } as Reflection;
  (patch.sorts ?? []).forEach((journalDate, i) => {
    d.sorts[`s${i}`] = { id: `s${i}`, journalDate, area: "Dad's desk" } as SortSession;
  });
  (patch.pauses ?? []).forEach(([journalDate, outcome], i) => {
    d.pauses[`p${i}`] = { id: `p${i}`, journalDate, outcome, item: "Blue lamp" } as PauseRecord;
  });
  return d;
}

test("offers every update, in the usual order, when nothing is logged", () => {
  const ideas = shareIdeas(emptyData(), TODAY);
  expect(ideas.map((i) => i.id)).toEqual(SHARE_IDS);
  expect(ideas.every((i) => i.day === "today" && !i.happened)).toBe(true);
});

test("puts what happened first and says which day it was", () => {
  const ideas = shareIdeas(
    data({ reflections: [YESTERDAY], pauses: [[TODAY, "left"]], sorts: ["2027-01-03"] }),
    TODAY,
  );
  expect(ideas.slice(0, 2)).toEqual([
    { id: "lookBack", day: "yesterday", happened: true },
    { id: "leftBehind", day: "today", happened: true },
  ]);
  expect(ideas).toHaveLength(SHARE_IDS.length);
});

test("does not say something was left behind when it was taken or is waiting", () => {
  const ideas = shareIdeas(
    data({
      pauses: [
        [TODAY, "took"],
        [TODAY, "waiting"],
      ],
    }),
    TODAY,
  );
  expect(ideas.find((i) => i.id === "leftBehind")?.happened).toBe(false);
});

test("carries no names, notes or amounts from the records", () => {
  const ideas = shareIdeas(data({ sorts: [TODAY, TODAY], pauses: [[TODAY, "left"]] }), TODAY);
  for (const idea of ideas) expect(Object.keys(idea).sort()).toEqual(["day", "happened", "id"]);
  expect(JSON.stringify(ideas)).not.toMatch(/lamp|desk|\d/i);
});
