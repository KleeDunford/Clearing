/** The word rules in docs/build/BRIEF.md §3, checked on every string in the practice tools. */
import { BELIEFS, howItWent, SORT_LADDER, UNTIL_I_STOP } from "@clearing/core";
import type { Place, SortCategory, SortSession } from "@clearing/core";
import * as maybe from "../maybe";
import * as notebook from "../notebook";
import * as reframes from "../reframes";
import * as sort from "../sort";
import * as pause from ".";

const TODAY = "2027-01-05";
const LATER = "2027-02-04";

const LEAVES: sort.Leaves[] = [
  { from: "sort", what: "jars and lids", name: "Kitchen shelf" },
  { from: "sort", what: "One dress", name: "Closet" },
  { from: "sort", what: "", name: "Kitchen drawer" },
  { from: "sort", what: "", name: "" },
  { from: "maybeBox", what: "", name: "From beside the bed" },
  { from: "maybeBox", what: "", name: "Travel books" },
  { from: "maybeBox", what: "", name: "" },
  { from: "pause", what: "", name: "", makesRoomFor: "Chair 15" },
  { from: "pause", what: "A stool", name: "" },
];

/** What each function says, for every way it can go. */
const said: unknown[] = [
  notebook.photoWords.label(""),
  notebook.photoWords.label("a lamp"),
  (["left", "waiting", "took"] as const).flatMap((outcome) =>
    [true, false].flatMap((practiceTrip) =>
      [true, false].flatMap((online) =>
        ([{}, { whereLive: "no" }] as const).map((answers) =>
          pause.pauseFinish(
            {
              outcome,
              practiceTrip,
              answers,
              online,
              homeSpot: online ? "hall hook" : "",
              waitUntil: LATER,
            },
            TODAY,
          ),
        ),
      ),
    ),
  ),
  pause.outcomeOptions("trip"),
  pause.outcomeOptions("quick", true),
  (["needed", "between", "notNeeded"] as const).flatMap((verdict) =>
    [true, false].map((both) =>
      pause.choiceTitle({ verdict, reasons: [], bothWays: both && verdict === "between" }, both),
    ),
  ),
  pause.withPrice("Winter coat", 89),
  reframes.twoSidesWords.kept("I’d wear it on Sundays", "I’d get the shelf back"),
  reframes.reframeWords.leaves.title("tomorrow"),
  (["pause", "home", "stuck"] as const).map(reframes.beliefOptions),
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
    [true, false].flatMap((rest) =>
      [true, false].map((plan) =>
        sort.sortFinish(
          {
            area: "Hall shelf",
            predicted,
            peak,
            end,
            letGoPlan: plan ? { way: "donate", when: LATER, done: false } : null,
            maybeBoxId: plan ? null : "b",
          },
          TODAY,
          { rest, boxOn: plan ? undefined : LATER },
        ),
      ),
    ),
  ),
  ...LEAVES.flatMap((it) =>
    ([null, "donate", "return"] as const).flatMap((way) => {
      const plan = { way, when: TODAY, done: false };
      return [
        sort.leavingWords.listed(it),
        sort.leavingWords.ask({ ...it, plan }, TODAY),
        sort.leavingWords.goingOut({ ...it, plan }, TODAY),
        sort.leavingWords.goingOut({ ...it, plan: { ...plan, backBy: "2027-01-06" } }, TODAY),
        sort.leavingWords.goingOut({ ...it, plan: { ...plan, backBy: TODAY } }, TODAY),
        sort.leavingWords.goingOut(
          { ...it, plan: { ...plan, when: LATER, backBy: "2027-01-06" } },
          TODAY,
        ),
        // Every day around the last one it can go back, before and after they have read that it passed.
        [LATER, "2027-01-06", TODAY, "2027-01-04", "2027-01-01", "2026-12-02"].flatMap((backBy) =>
          [true, undefined].flatMap((lateSaid) => {
            const back = { ...plan, backBy, lateSaid };
            const { many } = sort.leavingName(it);
            return [
              sort.leavingWords.goingOut({ ...it, plan: back }, TODAY),
              sort.leavingWords.ask({ ...it, plan: back }, TODAY),
              sort.leavingWords.line(back, TODAY, many),
              sort.leavingWords.line({ ...back, when: LATER }, TODAY, many),
              sort.leavingWords.line({ ...back, when: "2027-01-03" }, TODAY, many),
              [true, false].flatMap((named) => [
                sort.leavingWords.said.notToday({ ...it, plan: back }, TODAY, named),
                sort.leavingWords.said.moved(LATER, TODAY, { ...it, plan: back }, named),
              ]),
            ];
          }),
        ),
        [true, false].flatMap((named) => [
          sort.leavingWords.said.keep(it, named),
          sort.leavingWords.said.otherWay(plan, TODAY, it, named),
        ]),
        [TODAY, "2027-01-04"].map((day) => sort.leavingWords.said.gone(day, TODAY, it)),
      ];
    }),
  ),
  [true, false].flatMap((many) => [
    sort.leavingWords.answers(many),
    sort.leavingWords.afterLastDay(many),
  ]),
  [TODAY, "2027-01-04"].map((day) => sort.leavingWords.said.gone(day, TODAY)),
  sort.leavingWords.anotherDay.lastDay(LATER),
  sort.sortWords.plan.backBy.set(LATER),
  sort.sortWords.plan.other.change("the dress"),
  Object.keys(sort.categoryLabels).flatMap((category) => [
    sort.sortTips(category as SortCategory),
    sort.sortReasons(category as SortCategory),
  ]),
  ["", "Workbench"].flatMap((name) => [
    sort.resumeTitle({ trail: ["area"] }, name),
    maybe.maybeWords.ask(name),
  ]),
  maybe.maybeWords.form.beforeLetter("2027-01-29"),
  [0, 1, 12].map(sort.sortWords.sorting.timeSpoken),
  [1, 12].map(sort.sortWords.sorting.timeReached.title),
  [10, UNTIL_I_STOP].flatMap((minutes) => [
    sort.sortWords.area.size(minutes, "mixed"),
    ["Workbench", ""].map((name) => sort.sortWords.guess.over(name, minutes)),
    sort.sortWords.resume.carryOnFor(minutes),
  ]),
  [0, 1, 12].map((minutes) => [
    sort.startedWords.line({ minutes }),
    sort.startedWords.soFar({ minutes }),
  ]),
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
        maybe.maybeFinish({ ...box, tookOut: true }, LATER),
        maybe.maybeFinish({ ...box, tookOut: true, letGoPlan: null }, LATER),
        maybe.maybeDecidedLine({ ...box, tookOut: true }),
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
) => {
  const blank = { practiceTrip: false, answers: {}, homeSpot: "", waitUntil: "2027-01-06" };
  return pause.pauseFinish({ outcome, ...blank, ...patch }, TODAY);
};

test("every ending says what happens to the thing, in one line, and praises none of them", () => {
  const all = (["left", "waiting", "took"] as const).map((outcome) => finish(outcome));
  expect(all.map((end) => end.body.length)).toEqual([1, 1, 1]);
  expect(JSON.stringify(all)).not.toMatch(/habit|practice|decided|need/i);
  // Coming home to no empty spot, the page asks what could leave.
  expect(finish("took", { answers: { whereLive: "no" } }).body).toEqual([]);
});

test("waiting says on which day it comes back, and where it is until then", () => {
  expect(finish("waiting").body).toEqual([
    "It comes back tomorrow. You’ll find it under What’s waiting.",
  ]);
  const tonight = { waitUntil: TODAY, waitFrom: new Date("2027-01-05T18:00:00").getTime() };
  expect(finish("waiting", tonight).body[0]).toContain("It comes back today after 6:00 PM.");
});

test("a thing online is bought or not bought, and nobody left it behind", () => {
  const labels = (online: boolean) => pause.outcomeOptions("quick", online).map((o) => o.label);
  expect(labels(true)).toEqual(["Don’t buy it", "Wait", "Buy it"]);
  expect(labels(false)).toEqual(["Leave it", "Wait", "Get it"]);
  expect(finish("left", { online: true }).title).toBe("You didn’t buy it");
  expect(finish("took", { online: true }).body[0]).toMatch(/^When it comes, /);
});

test("the title says which way their answers lean, and never what they need", () => {
  const title = (verdict: "needed" | "between" | "notNeeded", bothWays = false) =>
    pause.choiceTitle({ verdict, reasons: [], bothWays });
  expect(title("needed")).toBe("Your answers lean toward getting it");
  expect(title("notNeeded")).toBe("Your answers lean toward leaving it");
  expect(title("between", true)).toBe("Your answers go both ways");
  expect(title("between")).toBe(pause.choiceTitle(null));
});

test("a price is written the way it is on the tag", () => {
  expect([89, 12.5, 1250, 1234567.25].map(pause.priceLabel)).toEqual([
    "$89",
    "$12.50",
    "$1,250",
    "$1,234,567.25",
  ]);
  expect([null, undefined, 0].map((price) => pause.withPrice("Coat", price))).toEqual([
    "Coat",
    "Coat",
    "Coat",
  ]);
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
  const offered = (moment: "pause" | "home" | "stuck") =>
    reframes.beliefOptions(moment).map(({ value }) => value);
  const aboutAThing = ["paid", "notMine"];
  const others = BELIEFS.filter((b) => !aboutAThing.includes(b));
  expect(offered("pause").slice(0, 2)).toEqual(["deal", "repair"]);
  expect([...offered("pause")].sort()).toEqual([...others].sort());
  expect(offered("home")).toEqual(others.filter((b) => b !== "deal"));
  // With one thing in their hands: they paid for it, or it isn't theirs.
  expect(offered("stuck")).toEqual([...offered("home"), ...aboutAThing]);
  expect(Object.keys(reframes.dayBeliefs).sort()).toEqual([...others].sort());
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

test("a session ends the same way whatever was kept, with one line and no sum of the numbers", () => {
  const bare = { area: "Closet", predicted: null, peak: null, end: null } as const;
  const finish = (patch: object, more: object = {}) =>
    sort.sortFinish({ ...bare, letGoPlan: null, maybeBoxId: null, ...patch }, TODAY, more);
  const plan = { way: "donate", when: "2027-01-06", done: false } as const;
  const rated = { predicted: 5, peak: 4, end: 2 } as const;
  expect(finish({ ...rated, letGoPlan: plan })).toEqual(finish(rated));
  expect(finish(rated)).toEqual({
    title: "That’s this one done",
    line: "It got easier before you stopped.",
    offerHelp: false,
  });
  // Nothing said about how it was: what they planned, and nothing they didn't.
  expect(finish({}).line).toBe("");
  expect(finish({ letGoPlan: plan, letGoWhat: "Jars and lids" }).line).toBe(
    "The jars and lids go out tomorrow.",
  );
  expect(finish({ letGoPlan: plan, letGoWhat: "a lamp" }).line).toBe("The lamp goes out tomorrow.");
  expect(finish({}, { boxOn: LATER }).line).toBe(
    "Your Maybe box comes up on Thursday, February 4.",
  );
  expect(finish({}, { rest: true }).title).toBe("That’s enough for today");
  // Nothing here has a number in it.
  const lines = [
    [9, 2],
    [9, 6],
    [5, 5],
    [6, 6],
    [5, 7],
    [3, 0],
    [0, 0],
    [4, null],
  ].map(([peak, end]) => finish({ predicted: 4, peak, end }).line);
  expect(lines.filter((line) => /\d/.test(line))).toEqual([]);
  // Zero to zero is not a lot of anything, and a high one that stayed is not called easier.
  expect(finish({ predicted: 6, peak: 6, end: 6 }).line).toContain("still there when you stopped");
  expect(finish({ predicted: 0, peak: 0, end: 0 }).line).toBe("");
  expect(finish({ predicted: 9, peak: 9, end: 8 }).offerHelp).toBe(true);
});

test("a question about what leaves is one a person would ask", () => {
  const ask = (it: Partial<sort.Leaves>) =>
    sort.leavingWords.ask({ from: "sort", what: "", name: "", plan: { way: null }, ...it }, TODAY)
      .title;
  expect(ask({ what: "Jars and lids" })).toBe("Are the jars and lids gone?");
  expect(ask({ what: "3 bags of clothes" })).toBe("Are the 3 bags of clothes gone?");
  expect(ask({ what: "A lamp" })).toBe("Is the lamp gone?");
  expect(ask({ name: "Kitchen drawer" })).toBe("Are the things from the kitchen drawer gone?");
  expect(ask({ name: "Under the bed" })).toBe("Are the things from under the bed gone?");
  expect(ask({})).toBe("Is the let-go pile gone?");
  expect(ask({ from: "maybeBox", name: "From beside the bed" })).toBe(
    "Is your Maybe box from beside the bed gone?",
  );
  expect(ask({ from: "maybeBox", name: "Travel books" })).toBe(
    "Is your Maybe box “Travel books” gone?",
  );
  expect(maybe.maybeWords.ask("From beside the bed")).toMatchObject({
    label: "Your Maybe box, from beside the bed",
    title: "Did you need anything in it?",
  });
});

test("on its day it goes out, with the way it goes, and the last day to return it", () => {
  const plan = { way: "return", when: TODAY, done: false } as const;
  const dress = { from: "sort", what: "Two dresses", name: "" } as const;
  const said = (patch: object) =>
    sort.leavingWords.goingOut({ ...dress, plan: { ...plan, ...patch } }, TODAY);
  expect(said({ way: "donate" })).toMatchObject({
    title: "Going out today: the two dresses",
    detail: "To donate.",
  });
  expect(said({ backBy: "2027-01-06" }).detail).toBe(
    "Back to the store. Tomorrow is the last day.",
  );
  expect(said({ when: LATER, backBy: "2027-01-06" })).toMatchObject({
    title: "Tomorrow is the last day to return the two dresses",
    detail: "Send them back, or take them to the store.",
  });
  expect(said({ backBy: "2027-01-14" }).detail).toBe(
    "Back to the store. They can go back until Thursday, January 14.",
  );
  // Once it has passed they read that one time, and what can be done.
  expect(said({ backBy: "2027-01-04" })).toMatchObject({
    title: "The last day to return the two dresses was yesterday",
    detail: "Some stores still take them, or they can go another way.",
  });
  expect(said({ backBy: "2027-01-04", lateSaid: true })).toMatchObject({
    title: "Going out today: the two dresses",
    detail: "Back to the store.",
  });
});

test("the last day it can go back is in the question, in the list, and in what is said back", () => {
  const boots = { from: "sort", what: "Green boots", name: "" } as const;
  const plan = { way: "return", when: TODAY, done: false } as const;
  const { ask, line, late, said } = sort.leavingWords;
  const asked = (backBy: string, lateSaid?: boolean) =>
    ask({ ...boots, plan: { ...plan, backBy, lateSaid } }, TODAY);
  expect(asked(TODAY)).toMatchObject({
    detail: "Back to the store. Today is the last day.",
    // Also where the card has no room for other words.
    stays: "Back to the store. Today is the last day.",
  });
  const help = "Some stores still take them, or they can go another way.";
  expect(asked("2027-01-02").detail).toBe(`The last day was Saturday. ${help}`);
  expect(asked("2026-12-24").detail).toBe(`The last day was Thursday, December 24. ${help}`);
  expect(asked("2027-01-02", true).detail).toBe("Back to the store.");

  const row = (patch: object) => line({ ...plan, ...patch }, TODAY, true);
  expect(row({ backBy: TODAY })).toBe("Back to the store, today, the last day");
  expect(row({ backBy: "2027-01-14" })).toBe(
    "Back to the store, today. They can go back until Thursday, January 14.",
  );
  expect(row({ when: "2027-01-04", backBy: TODAY })).toBe("Are they gone? Today is the last day.");
  expect(row({ when: "2027-01-04", backBy: "2027-01-04", lateSaid: true })).toBe(
    "Are they gone? The last day was yesterday.",
  );
  expect(late({ ...plan, backBy: "2027-01-04" }, TODAY, true)).toBe(help);
  expect(late({ ...plan, backBy: "2027-01-04", lateSaid: true }, TODAY, true)).toBe("");

  const notToday = (backBy?: string) =>
    said.notToday({ ...boots, plan: { ...plan, backBy } }, TODAY, true);
  expect(notToday()).toBe("That’s fine. The green boots will be here tomorrow.");
  expect(notToday(TODAY)).toBe(
    "That’s fine. The green boots will be here tomorrow. Today is the last day they can go back.",
  );
  expect(notToday("2027-01-06")).toBe(
    "That’s fine. The green boots will be here tomorrow, the last day they can go back.",
  );
  const plannedLater = { ...plan, when: "2027-01-20", backBy: TODAY };
  expect(said.notToday({ ...boots, plan: plannedLater }, TODAY, true)).toBe(
    "That’s fine. Today is the last day they can go back.",
  );
  const moved = (backBy: string, named = true) =>
    said.moved("2027-01-20", TODAY, { ...boots, plan: { ...plan, backBy } }, named);
  expect(moved("2027-01-30")).toBe("The green boots: Wednesday, January 20.");
  expect(moved("2027-01-14")).toBe(
    "The green boots: Wednesday, January 20. That’s after the last day they can go back.",
  );
  expect(moved("2027-01-20")).toBe(
    "The green boots: Wednesday, January 20, the last day they can go back.",
  );
  // They know that it has passed.
  expect(moved("2027-01-04", false)).toBe("Moved to Wednesday, January 20.");
});

test("what is said back on Today names the thing, and one nobody named is not called It", () => {
  const { said } = sort.leavingWords;
  const papers = { from: "sort", what: "Newspapers", name: "" } as const;
  expect(said.gone(TODAY, TODAY, papers)).toBe("The newspapers: written down.");
  expect(said.keep(papers, true)).toBe("The newspapers stay.");
  const plan = { way: "donate", when: TODAY, done: false } as const;
  expect(said.otherWay(plan, TODAY, papers, true)).toBe("The newspapers: to donate, today.");
  const nameless = { from: "pause", what: "", name: "", plan } as const;
  expect(said.moved("2027-01-06", TODAY, nameless, true)).toBe("Moved to tomorrow.");
  expect(said.gone(TODAY, TODAY, nameless)).toBe("Written down.");
  expect(said.notToday(nameless, TODAY, true)).toBe("That’s fine. It will be here tomorrow.");
});

test("the reasons and the tips know what kind of thing it is", () => {
  const labels = (kind: SortCategory) => sort.sortReasons(kind).map((r) => r.label);
  expect(labels("newThings")[0]).toBe("I paid for it");
  expect(labels("papers")).not.toContain("I could fix it");
  for (const kind of ["mixed", "clothes", "papers", "newThings"] as const)
    expect(labels(kind).at(-1)).toBe("It isn’t mine");
  const first = (["mixed", "clothes", "papers", "newThings"] as const).map(
    (k) => sort.sortTips(k)[0],
  );
  expect(new Set(first).size).toBe(4);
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
