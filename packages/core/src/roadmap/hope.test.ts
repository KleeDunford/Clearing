import { changeHope, finishOnramp, hopeOf, newOnramp, openOnramp, stopOnramp } from ".";
import type { OnrampDraft } from ".";
import { applyChanges, emptyData, patchMain, profileOf, safetyOf } from "../data";

const NOW = new Date("2027-01-05T20:30:00").getTime();
const me = (patch: Partial<OnrampDraft>): OnrampDraft => ({
  ...newOnramp(),
  audience: "me",
  ...patch,
});

test("a hope can be changed and taken away, and nothing brings it back", () => {
  const draft = me({ step: "hope", values: ["Cook a real meal"] });
  let d = applyChanges(emptyData(), stopOnramp(emptyData(), draft, NOW));
  // Another they picked in a lesson.
  d = applyChanges(d, [
    patchMain(d, "profile", { values: [...profileOf(d).values, "Sleep in my own bed"] }, NOW),
  ]);
  expect(hopeOf(d)).toBe("Cook a real meal");
  expect(changeHope(d, " Cook a real meal ", NOW)).toEqual([]);

  const other = applyChanges(d, changeHope(d, " Sit by the window ", NOW + 1));
  expect(profileOf(other)).toMatchObject({
    why: "Sit by the window",
    values: ["Sleep in my own bed"],
  });
  expect(openOnramp(other)).toMatchObject({ step: "hope", values: [], why: "Sit by the window" });

  const none = applyChanges(other, changeHope(other, "", NOW + 2));
  expect(hopeOf(none)).toBe("");
  // They finish the welcome another day.
  const done = applyChanges(none, finishOnramp(none, openOnramp(none), NOW + 3));
  expect(hopeOf(done)).toBe("");
});

test("finishing the welcome again says what they say now about the way out", () => {
  let d = applyChanges(emptyData(), finishOnramp(emptyData(), me({ safety: "problem" }), NOW));
  d = applyChanges(d, finishOnramp(d, me({ safety: "ok" }), NOW + 1));
  expect(safetyOf(d)).toMatchObject({ answers: { paths: "ok" }, fixedAt: { paths: NOW + 1 } });
});
