/** The word rules in docs/build/BRIEF.md §3, checked on every string in the practice tools. */
import type { SortPile, SortSession } from "@clearing/core";
import * as maybe from "../maybe";
import * as notebook from "../notebook";
import * as reframes from "../reframes";
import * as sort from "../sort";
import * as pause from ".";

const TODAY = "2027-01-05";
const LATER = "2027-02-04";

/** What each function says, for every way it can go. */
const said: unknown[] = [
  pause.pauseWords.questions.helpsPurpose("cook dinner at the stove"),
  notebook.photoWords.label(""),
  notebook.photoWords.label("a lamp"),
  (
    [
      [null, 3],
      [8, 3],
      [5, 5],
      [1, 1],
      [3, 6],
    ] as const
  ).map(([a, b]) => pause.pauseWords.urgeAgain.reply(a, b)),
  (["left", "waiting", "took"] as const).flatMap((outcome) =>
    [true, false].flatMap((practiceTrip) =>
      (["needed", null] as const).map((verdict) =>
        pause.pauseFinish(
          {
            outcome,
            practiceTrip,
            verdict,
            homeSpot: verdict ? "hall hook" : "",
            waitUntil: LATER,
          },
          TODAY,
        ),
      ),
    ),
  ),
  pause.outcomeOptions("trip"),
  pause.waitingWords.comesUp(LATER, TODAY),
  pause.waitingWords.done.longer("2027-01-06", TODAY),
  (["first", "afterShort", "again", "longer", "harder", "gentler", "easeIn"] as const).map(
    (reason) => sort.suggestionLine({ category: "junkMail", minutes: 15, reason }),
  ),
  (
    [
      [7, 4, 1],
      [5, 5, 5],
      [3, 9, 8],
      [3, null, null],
    ] as const
  ).flatMap(([predicted, peak, end]) =>
    ([["letGo"], ["maybe"], ["keep"], []] as const).flatMap((piles) =>
      [true, false].map((early) =>
        sort.sortFinish(
          {
            predicted,
            peak,
            end,
            stoppedEarly: early,
            letGoPlan: early ? { way: "donate", when: LATER, done: false } : null,
            maybeBoxId: early ? "b" : null,
          },
          piles,
          TODAY,
        ),
      ),
    ),
  ),
  [0, 1, 12].map(sort.sortWords.sorting.timeSpoken),
  [0, 1, 12].map(sort.sortWords.sorting.pausedAt),
  [TODAY, LATER, "2027-01-01"].map((d) => sort.letGoPlanWords.line("", "sell", d, TODAY)),
  [true, false].map(maybe.nextLabels),
  (["letGo", "keptSome", "waitMore"] as const).flatMap((outcome) =>
    [true, false].flatMap((neededAnything) => {
      const box = {
        outcome,
        neededAnything,
        journalDate: TODAY,
        revisitedAt: new Date("2027-02-04T12:00:00").getTime(),
        revisitOn: LATER,
      };
      return [maybe.maybeFinish(box), maybe.maybeDecidedLine(box)];
    }),
  ),
  maybe.maybeWords.opensOn(LATER),
  maybe.maybeWords.revisit.title("Cables"),
  reframes.evidenceLine({ kind: "easierThanGuessed", id: "s", area: "", predicted: 7, peak: 4 }),
  reframes.evidenceLine({ kind: "cameDown", id: "s", area: "Hall shelf", peak: 8, end: 2 }),
  reframes.evidenceLine({ kind: "usuallyEasier", sessions: 5, easier: 4 }),
  reframes.evidenceLine({ kind: "boxNotNeeded", id: "b", label: "Cables", days: 35 }),
  reframes.evidenceLine({ kind: "pullShrank", id: "p", from: 8, to: 3 }),
  reframes.evidenceLine({ kind: "leftBehind", id: "p", item: "a blue lamp", days: 21 }),
  reframes.reframeWords.why("Have my sister to stay"),
];

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}
const all = [...new Set(strings([pause, sort, maybe, reframes, notebook, said]))].filter((s) =>
  /\s/.test(s),
);

test("there are plenty of words to check, and none has a hole in it", () => {
  expect(all.length).toBeGreaterThan(300);
  expect(all.filter((s) => /undefined|null|NaN|\[object/.test(s))).toEqual([]);
});

test.each([
  [
    "scolding or hurrying words",
    /\b(should|just|simply|only|must|hurry|quickly|mess|messy|dirty|lazy|addict|fail(ed|ure)?|clutter(ed)?|hoard\w*)\b/i,
  ],
  ["junk, except junk mail", /\bjunk\b(?! mail)/i],
  ["hype", /\b(journey|empower\w*|unlock\w*|amazing|proven|cure\w*|treatment)\b/i],
  ["praise for throwing out", /\b(good job|well done|great job|congratulations|proud of you)\b/i],
  ["exclamation marks, dashes and emoji", /[!–—]|\p{Extended_Pictographic}/u],
  [
    "British spelling",
    /\b(practise\w*|organis\w*|realis\w*|favourite\w*|colour\w*|rubbish|grey)\b/i,
  ],
])("no %s", (_name, pattern) => {
  expect(all.filter((s) => pattern.test(s))).toEqual([]);
});

test("sentences are short enough to read when tired", () => {
  const long = all
    .flatMap((s) => s.split(/(?<=[.?:])\s/))
    .filter((s) => s.split(/\s+/).length > 26);
  expect(long).toEqual([]);
});

test("every finish says the same thing was done well, whatever was chosen", () => {
  const finish = (outcome: "left" | "waiting" | "took") =>
    pause.pauseFinish(
      {
        outcome,
        practiceTrip: false,
        verdict: null,
        homeSpot: "",
        waitUntil: "2027-01-06",
      },
      TODAY,
    ).body;
  const [left, waiting, took] = [finish("left"), finish("waiting"), finish("took")];
  expect(new Set([left[0], waiting[0], took[0]]).size).toBe(1);
  expect(new Set([left[1], waiting[1], took[1]]).size).toBe(3);
  expect(waiting[1]).toContain("come up tomorrow");
});

test("a session ends the same way whatever was kept, and claims only what was set up", () => {
  const session = { predicted: 5, peak: 4, end: 2, stoppedEarly: false } as const;
  const plan = { way: "donate", when: "2027-01-06", done: false } as const;
  const finish = (
    piles: readonly SortPile[],
    letGoPlan: SortSession["letGoPlan"],
    maybeBoxId: string | null,
  ) => sort.sortFinish({ ...session, letGoPlan, maybeBoxId }, piles, TODAY);
  const kept = finish(["keep"], null, null);
  const went = finish(["keep", "letGo"], plan, null);
  expect(went.title).toBe(kept.title);
  expect(went.body.slice(0, 2)).toEqual(kept.body.slice(0, 2));
  expect(went.body).toHaveLength(kept.body.length);
  expect(went.body[2]).toBe("The let-go pile: to donate, tomorrow.");
  // They said there was a Maybe pile and finished there: no box was saved, so none is promised.
  expect(finish(["maybe"], null, null).body.join(" ")).not.toContain("Maybe box");
  expect(finish(["maybe"], null, "b").body.join(" ")).toContain("Maybe box");
});
