import { applyChanges, emptyData, newPauseDraft, patchMain, savePause } from "@clearing/core";
import type { Data } from "@clearing/core";
import { declineNudge, nudgeOffer } from "./nudge-offer";

const at = (day: number, hour: number) => new Date(2027, 0, day, hour).getTime();
/** Nine Pauses, all in the morning, seven of them on Saturdays. */
function saturdays(): Data {
  let data = emptyData();
  for (const day of [2, 9, 16, 23, 30, 37, 44, 4, 6]) {
    const now = at(day, 9);
    const draft = newPauseDraft(now, `p${day}`, { item: "A lamp", place: "curbside" });
    data = applyChanges(data, savePause(data, { ...draft, outcome: "left" }, now));
  }
  return data;
}
const today = "2027-02-14";

it("offers the time and day that stand out, and nothing when nothing does", () => {
  expect(nudgeOffer(emptyData(), today)).toBeNull();
  expect(nudgeOffer(saturdays(), today)).toEqual({
    weekday: 6,
    part: "morning",
    time: "09:00",
    weekdays: [6],
  });
});

it("a no lasts twelve weeks, and one that is already on is not offered", () => {
  const data = saturdays();
  const no = applyChanges(data, declineNudge(data, today, at(45, 12)));
  expect(nudgeOffer(no, today)).toBeNull();
  expect(nudgeOffer(no, "2027-03-20")).toBeNull();
  expect(no.settings.main?.nudgeAskAgain).toBe("2027-05-09");
  const nudge = { on: true, time: "10:00", weekdays: [1] };
  const on = applyChanges(data, [patchMain(data, "settings", { nudge }, at(45, 12))]);
  expect(nudgeOffer(on, today)).toBeNull();
});
