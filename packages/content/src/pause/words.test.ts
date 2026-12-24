/** The word rules in docs/build/BRIEF.md §3, checked on every string in the practice tools. */
import { BELIEFS, howItWent, SORT_LADDER } from "@clearing/core";
import type { Place, SortPile, SortSession } from "@clearing/core";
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
  (["left", "waiting", "took"] as const).flatMap((outcome) =>
    [true, false].flatMap((practiceTrip) =>
      (["needed", null] as const).flatMap((verdict) =>
        ([{}, { whereLive: "no" }] as const).map((answers) =>
          pause.pauseFinish(
            {
              outcome,
              practiceTrip,
              verdict,
              answers,
              homeSpot: verdict ? "hall hook" : "",
              waitUntil: LATER,
            },
            TODAY,
            verdict && "20:00",
          ),
        ),
      ),
    ),
  ),
  pause.outcomeOptions("trip"),
  (["pause", "home"] as const).map(reframes.beliefOptions),
  (["yes", "no", "unsure"] as const).map((answer) =>
    pause.pauseHelpWords({ kind: "spot", answer, spot: answer === "yes" ? "hall hook" : "" }),
  ),
  pause.pauseHelpWords({ kind: "rule", id: "r", text: "Sleep on it" }),
  pause.pauseHelpWords({ kind: "lost" }),
  pause.pauseHelpWords({ kind: "purpose", roomId: "k", room: "Kitchen", text: "Cook" }),
  pause.waitingWords.comesUp(LATER, null, TODAY),
  Object.keys(pause.placeLabels).flatMap((key) => {
    const place = key as Place;
    return [pause.noNameAt(place), pause.waitingWords.seen("2027-01-04", place, TODAY)];
  }),
  pause.waitingWords.done.longer("2027-01-06", null, TODAY),
  (
    ["first", "afterShort", "again", "longer", "harder", "shorter", "gentler", "easeIn"] as const
  ).map((reason) => sort.suggestionLine({ minutes: 15, reason, idea: "junkMail" })),
  (
    [
      [7, 4, 1],
      [9, 9, 6],
      [5, 5, 5],
      [5, 6, 4],
      [3, 9, 8],
      [2, 2, 2],
      [2, 1, 3],
      [2, 4, 6],
      [null, 4, null],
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
          early,
        ),
      ),
    ),
  ),
  [0, 1, 12].map(sort.sortWords.sorting.timeSpoken),
  [1, 12].map(sort.sortWords.sorting.timeReached.title),
  sort.sortWords.area.size(10, "mixed"),
  ["Workbench", ""].map((name) => sort.sortWords.guess.over(name, 2)),
  [0, 1, 12].map((minutes) => [
    sort.startedWords.line({ minutes }),
    sort.startedWords.soFar({ minutes }),
  ]),
  sort.sortWords.resume.carryOnFor(2),
  sort.sortWords.area.changeSize("10 minutes"),
  ["old towels", ""].map((what) => sort.pileWords.out({ what, from: "the hall" })),
  sort.pileWords.some(""),
  [sort.startedWords.finished("Workbench"), sort.startedWords.gone("Workbench")],
  [0, 1, 12].map(sort.sortWords.sorting.pausedAt),
  [true, false].map(maybe.nextLabels),
  (["letGo", "keptSome", "waitMore"] as const).flatMap((outcome) =>
    [true, false].flatMap((neededAnything) => {
      const box = {
        outcome,
        neededAnything,
        journalDate: TODAY,
        revisitedAt: new Date("2027-02-04T12:00:00").getTime(),
        revisitOn: LATER,
        letGoPlan: { way: "putOut", when: LATER, done: false } as const,
      };
      return [
        maybe.maybeFinish(box, LATER),
        maybe.maybeFinish({ ...box, letGoPlan: null }, LATER),
        maybe.maybeDecidedLine(box),
      ];
    }),
  ),
  maybe.maybeWords.opensOn(LATER, TODAY),
  [TODAY, LATER].map((when) =>
    maybe.maybeWords.leaves({ way: "donate", when, done: false }, "2027-01-06"),
  ),
  maybe.maybeWords.revisit.where("the closet"),
  reframes.evidenceLine({ kind: "easierThanGuessed", id: "s", area: "", predicted: 7, peak: 4 }),
  reframes.evidenceLine({ kind: "cameDown", id: "s", area: "Hall shelf", peak: 8, end: 2 }),
  reframes.evidenceLine({ kind: "usuallyEasier", sessions: 5, easier: 4 }),
  reframes.evidenceLine({ kind: "boxNotNeeded", id: "b", label: "Cables", days: 35 }),
  reframes.evidenceLine({ kind: "pullShrank", id: "p", from: 8, to: 3 }),
  reframes.evidenceLine({ kind: "leftBehind", id: "p", item: "a blue lamp", days: 21 }),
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

const finish = (
  outcome: "left" | "waiting" | "took",
  patch: Partial<Parameters<typeof pause.pauseFinish>[0]> = {},
  reminder: string | null = null,
) =>
  pause.pauseFinish(
    {
      outcome,
      practiceTrip: false,
      verdict: null,
      answers: {},
      homeSpot: "",
      waitUntil: "2027-01-06",
      ...patch,
    },
    TODAY,
    reminder,
  ).body;

test("every finish says the same thing was done well, whatever was chosen", () => {
  const [left, waiting, took] = [finish("left"), finish("waiting"), finish("took")];
  expect(new Set([left[0], waiting[0], took[0]]).size).toBe(1);
  expect(new Set([left[1], waiting[1], took[1]]).size).toBe(3);
  // Coming home to no empty spot, a pat on the head is no help. The page asks what could leave.
  expect(finish("took", { answers: { whereLive: "no" } })).toEqual([]);
});

test("waiting says where it will be, and promises an alert only where there is one", () => {
  expect(finish("waiting")[1]).toBe(
    "It will be on Today when you open Clearing tomorrow. There’s no alert for it.",
  );
  expect(finish("waiting", {}, "20:00")[1]).toContain("Your evening reminder comes at 8:00 PM.");
  const tonight = { waitUntil: TODAY, waitFrom: new Date("2027-01-05T18:00:00").getTime() };
  expect(finish("waiting", tonight)[1]).toContain("when you open Clearing after 6:00 PM.");
});

test("a thing without a name goes by where it was and the day they saw it", () => {
  expect(pause.noNameAt("curbside")).toBe("Something by the curb");
  expect(pause.noNameAt(null)).toBe("Something you saw");
  const seen = (date: string, place: Place | null) => pause.waitingWords.seen(date, place, TODAY);
  expect(seen("2027-01-04", "curbside")).toBe("Seen yesterday, by the curb.");
  expect(seen(TODAY, null)).toBe("Seen today.");
  expect(seen("2027-01-02", "person")).toBe("Offered Saturday, January 2.");
});

test("a deal is a reason where something tempts them, and none for a thing at home", () => {
  const offered = (moment: "pause" | "home") =>
    reframes.beliefOptions(moment).map(({ value }) => value);
  expect(offered("pause").slice(0, 2)).toEqual(["deal", "repair"]);
  expect([...offered("pause")].sort()).toEqual([...BELIEFS].sort());
  expect(offered("home")).toEqual(BELIEFS.filter((b) => b !== "deal"));
});

test("what stands over the choices says back what they said, and leans no way", () => {
  const spot = (answer: "yes" | "no" | "unsure") =>
    pause.pauseHelpWords({ kind: "spot", answer, spot: "" });
  for (const answer of ["yes", "no", "unsure"] as const)
    expect(JSON.stringify(spot(answer))).toMatch(/You (said|weren’t sure)/);
  expect(pause.pauseHelpWords({ kind: "rule", id: "r", text: "Sleep on it" })).toEqual({
    label: "Your rule",
    own: "Sleep on it",
  });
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

test("a small step down from a very hard one is not called calm, and a rise is not hidden", () => {
  const line = (went: Pick<SortSession, "predicted" | "peak" | "end">) =>
    sort.howItWentLine(howItWent(went)!);
  expect(line({ predicted: 6, peak: 9, end: 2 })).toContain("it had come down to 2");
  const little = line({ predicted: 6, peak: 9, end: 8 });
  expect(little).toContain("It eased a little, to 8. That’s still a lot to feel.");
  expect(line({ predicted: null, peak: 6, end: 6 })).toContain("you stayed with it");
  expect(line({ predicted: null, peak: 5, end: 7 })).toContain("at its hardest at the end");
  expect(line({ predicted: null, peak: 5, end: null })).toBe("The hardest moment was 5.");
});

test("a bit of everything is first, and the other kinds are in the order of the ladder", () => {
  expect(Object.keys(sort.categoryLabels)).toEqual(["mixed", ...SORT_LADDER]);
});
