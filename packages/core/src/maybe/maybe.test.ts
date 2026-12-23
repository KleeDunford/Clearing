import { applyChanges, emptyData } from "../data";
import { DAY_MS } from "../time";
import {
  closedMaybeBoxes,
  createMaybeBox,
  dueMaybeBoxes,
  openMaybeBoxes,
  revisitMaybeBox,
} from ".";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const box = createMaybeBox(emptyData(), { id: "b", label: " Cables " }, NOW);
const data = applyChanges(emptyData(), box);

test("a box comes up in about a month, or on the day they picked", () => {
  expect(data.maybeBoxes["b"]).toMatchObject({ label: "Cables", revisitOn: "2027-02-04" });
  expect(dueMaybeBoxes(data, "2027-02-03")).toEqual([]);
  expect(dueMaybeBoxes(data, "2027-02-04")).toHaveLength(1);
  const sooner = createMaybeBox(emptyData(), { id: "c", label: "", revisitOn: "2027-01-12" }, NOW);
  expect(sooner[0]?.value).toMatchObject({ revisitOn: "2027-01-12" });
});

test("waiting longer brings it back later; deciding closes it", () => {
  const then = NOW + 30 * DAY_MS;
  let d = applyChanges(data, revisitMaybeBox(data, "b", { needed: false, next: "waitMore" }, then));
  expect(openMaybeBoxes(d)[0]).toMatchObject({ revisitOn: "2027-03-06", neededAnything: false });
  expect(dueMaybeBoxes(d, "2027-02-04")).toEqual([]);

  d = applyChanges(
    d,
    revisitMaybeBox(d, "b", { needed: true, next: "keptSome", note: "The tape" }, then),
  );
  expect(openMaybeBoxes(d)).toEqual([]);
  expect(closedMaybeBoxes(d)[0]).toMatchObject({ outcome: "keptSome", note: "The tape" });
  expect(revisitMaybeBox(d, "nothing", { needed: false, next: "letGo" }, then)).toEqual([]);
});

test("renaming a box keeps its date made and what was answered", () => {
  const answered = applyChanges(
    data,
    revisitMaybeBox(data, "b", { needed: false, next: "letGo" }, NOW),
  );
  const [change] = createMaybeBox(answered, { id: "b", label: "Leads" }, NOW + DAY_MS);
  expect(change?.value).toMatchObject({ label: "Leads", createdAt: NOW, outcome: "letGo" });
});
