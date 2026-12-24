import {
  applyChanges,
  emptyData,
  GLADE_SPOTS,
  gladeOf,
  list,
  patchMain,
  profileOf,
  put,
  remove,
} from ".";
import { addDays, daysBetween, isDateKey, journalDateFor, weekdayOf } from "../time";
import { draw, pickWeighted } from "../random";

const at = (iso: string) => new Date(iso).getTime();

test("changes apply together and leave other collections alone", () => {
  const start = emptyData();
  const a = applyChanges(start, [
    put("ownWords", {
      id: "a",
      createdAt: 1,
      updatedAt: 1,
      kind: "rule",
      text: "One in, one out",
      belief: null,
    }),
  ]);
  expect(list(a, "ownWords").map((r) => r.text)).toEqual(["One in, one out"]);
  expect(a.pauses).toBe(start.pauses);
  expect(start.ownWords).toEqual({});
  expect(applyChanges(a, [remove("ownWords", "a")]).ownWords).toEqual({});
});

test("a made-up id in a link finds nothing, whatever JavaScript calls its own", () => {
  const changed = applyChanges(emptyData(), [remove("rooms", "x")]);
  for (const id of ["constructor", "toString", "__proto__", "hasOwnProperty"])
    for (const { rooms } of [emptyData(), changed]) {
      expect(rooms[id]).toBeUndefined();
      expect(id in rooms).toBe(false);
    }
});

test("a single record is created from its default the first time it is edited", () => {
  const d = applyChanges(emptyData(), [
    patchMain(emptyData(), "profile", { why: "Have my sister to stay" }, 5),
  ]);
  expect(profileOf(d)).toMatchObject({
    id: "main",
    why: "Have my sister to stay",
    createdAt: 5,
    audience: "me",
  });
  expect(gladeOf(d).spots).toHaveLength(GLADE_SPOTS);
});

test("the journal day turns over at 4 am", () => {
  expect(journalDateFor(at("2027-01-05T03:59:00"))).toBe("2027-01-04");
  expect(journalDateFor(at("2027-01-05T04:00:00"))).toBe("2027-01-05");
});

test("calendar math crosses months and years", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(daysBetween("2027-03-01", "2027-02-27")).toBe(-2);
  expect(weekdayOf("2027-01-05")).toBe(2);
  expect(isDateKey("2027-02-30")).toBe(false);
});

test("draws are repeatable, and zero weight is never picked", () => {
  expect(draw("2027-01-05", "x")).toBe(draw("2027-01-05", "x"));
  for (let i = 0; i < 200; i++)
    expect(pickWeighted(["a", "b"], (x) => (x === "a" ? 0 : 1), i)).toBe("b");
});
