import { waitingWords } from "@clearing/content/pause";
import { hopeWords } from "@clearing/content/reframes";
import { roomWords } from "@clearing/content/rooms";
import { letterWords, safetyWords } from "@clearing/content/safety";
import { learnWords } from "@clearing/content/learn";
import { wordsFor } from "@clearing/content/supporter";
import { leavingWords } from "@clearing/content/sort";
import { today as words } from "@clearing/content/today";
import {
  DAY_MS,
  patchMain,
  profileOf,
  put,
  safetyOf,
  saveLetter,
  settingsOf,
} from "@clearing/core";
import type { PauseRecord, Room, SortSession } from "@clearing/core";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { setDoubleTap } from "@/components/steady";
import { store } from "@/data";
import { TodayScreen } from "./index";

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const NOW = new Date("2027-01-08T15:00:00").getTime();
const stamp = (id: string) => ({ id, createdAt: NOW - 1, updatedAt: NOW - 1 });
const pile: SortSession = {
  ...stamp("shelf"),
  journalDate: "2027-01-07",
  area: "Hall shelf",
  roomId: null,
  category: "mixed",
  plannedMinutes: 10,
  actualSeconds: 600,
  predicted: 6,
  peak: 6,
  end: 3,
  counts: null,
  beliefs: [],
  hardest: "",
  easier: "",
  reframeHelped: null,
  // It was to leave yesterday. A pile for today is not asked about before the evening.
  letGoPlan: { way: "donate", when: "2027-01-07", done: false },
  maybeBoxId: null,
  stoppedEarly: false,
  firstTry: false,
};
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const plan = () => store.getData().sorts.shelf!.letGoPlan;

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  await store.erase();
  await store.commit([
    patchMain(
      store.getData(),
      "profile",
      { onrampDoneAt: NOW - 3 * DAY_MS, roadmap: ["pause", "sort", "place", "reflect", "safe"] },
      NOW,
    ),
    put("course", { ...stamp("me-1"), cardIndex: 0, furthest: 3, answers: {}, completedAt: NOW }),
    put("sorts", pile),
  ]);
});
afterEach(() => jest.useRealTimers());

it("answers the let-go pile in place, and takes an answer back", async () => {
  await render(<TodayScreen />);
  setDoubleTap(450);
  const { gone, keep } = leavingWords.answers(true);
  await press(keep);
  // The second tap of an unsteady hand lands on whatever took the question's place.
  await press(words.helpNow.items.tempted);
  expect(mockRouter.push).not.toHaveBeenCalled();
  setDoubleTap(0);
  expect(plan()).toBeNull();
  expect(screen.getByText("The things from the hall shelf stay.")).toBeTruthy();
  expect(screen.queryByText(gone)).toBeNull();

  await press(words.undo);
  expect(plan()).toEqual(pile.letGoPlan);
  expect(screen.queryByText("The things from the hall shelf stay.")).toBeNull();
  expect(mockRouter.push).not.toHaveBeenCalled();
});

it("keeps the three doors for right now, whatever else is going on", async () => {
  await render(<TodayScreen />);
  const { tempted, sort, stuck } = words.helpNow.items;
  for (const [title, route] of [
    [tempted, "/pause"],
    [sort, "/sort"],
    [stuck, "/reframes"],
  ] as const) {
    await press(title);
    await act(async () => jest.advanceTimersByTime(500));
    expect(mockRouter.push).toHaveBeenLastCalledWith(route);
  }
});

/** The let-go pile is out of the way, and something at home isn't safe. */
const unsafe = () =>
  store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    patchMain(store.getData(), "safety", { answers: { paths: "problem" } }, NOW),
  ]);
const { fixes } = safetyWords.items.paths;

it("says what comes next after a safety step, and not on the button that was just pressed", async () => {
  await unsafe();
  await render(<TodayScreen />);
  // It leads when nothing else does, and its answers are right there.
  expect(screen.getByText(fixes[0]!)).toBeTruthy();
  await press(words.safety.how);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety?item=paths");

  await press(words.safety.did);
  expect(screen.getByText(words.safety.said.did(fixes[1]!))).toBeTruthy();
  // A second press finds no button there, so it can't tick off a step nobody has read.
  expect(screen.queryByRole("button", { name: words.safety.did })).toBeNull();
  expect(safetyOf(store.getData()).stepsDone?.paths).toHaveLength(1);
  // The next step waits on a row, and opens there.
  const row = screen.getByRole("button", { name: new RegExp(`Step 2 of ${fixes.length}`) });
  await fireEvent.press(row);
  await press(words.safety.did);
  expect(safetyOf(store.getData()).stepsDone?.paths).toHaveLength(2);

  await press(words.undo);
  expect(safetyOf(store.getData()).stepsDone?.paths).toHaveLength(1);
});

it("puts away what it offers with one X, for a week, and takes that back", async () => {
  await unsafe();
  await render(<TodayScreen />);
  const [step] = fixes;
  await press(
    words.putAway.label(
      words.action({ kind: "safety", route: "", item: "paths", state: "problem" }).title,
    ),
  );
  expect(screen.queryByText(step!)).toBeNull();
  expect(screen.getByText(words.putAway.said.safety)).toBeTruthy();
  await press(words.undo);
  expect(screen.getByText(step!)).toBeTruthy();
});

it("asks no more questions for a week after one X on a question about them", async () => {
  await store.commit([put("sorts", { ...pile, letGoPlan: null })]);
  await render(<TodayScreen />);
  const { title } = words.questions.home;
  expect(screen.getByText(title)).toBeTruthy();
  await press(words.putAway.label(title));
  expect(screen.queryByText(title)).toBeNull();
  expect(screen.getByText(words.putAway.said.questions)).toBeTruthy();
  // It isn't closed for good: they can still answer it another week.
  expect(profileOf(store.getData()).asked).toBeUndefined();
  await press(words.undo);
  expect(screen.getByText(title)).toBeTruthy();
});

const thing = (id: string, item: string) =>
  put("pauses", {
    ...{ ...stamp(id), journalDate: "2027-01-07", item, photoId: null, place: "shop" },
    ...{ route: "bought", price: null, answers: {}, homeSpot: "", verdict: null },
    ...{ verdictChanged: false, beliefs: [], feeling: null, reframesSeen: [], reframeHelped: null },
    ...{ urgeBefore: null, urgeAfter: null, messageToSelf: "", outcome: "waiting" },
    ...{ waitUntil: "2027-01-08", waitResult: null, practiceTrip: false },
  } as PauseRecord);

it("asks about a thing they are waiting on right on the card, and takes the answer back", async () => {
  await store.commit([put("sorts", { ...pile, letGoPlan: null }), thing("a", "Blue lamp")]);
  await render(<TodayScreen />);
  const result = () => store.getData().pauses.a!.waitResult;
  expect(screen.getByText("Do you still want “Blue lamp”?")).toBeTruthy();
  await press(words.waiting.left);
  expect(result()).toBe("left");
  await press(words.undo);
  expect(result()).toBeNull();
  await press(words.waiting.notToday);
  expect(store.getData().pauses.a!.waitUntil).toBe("2027-01-09");
});

it("begins with the note they wrote for this day, and folds on a small phone, never the answers", async () => {
  const lamp = thing("a", "Blue lamp");
  const messageToSelf = "There will be another sale";
  await store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    put("pauses", { ...(lamp.value as PauseRecord), messageToSelf, answers: { canPay: "no" } }),
  ]);
  const before = Dimensions.get("window");
  const at = async (width: number, height: number) => {
    await act(async () => Dimensions.set({ window: { width, height, scale: 2, fontScale: 1 } }));
    return render(<TodayScreen />);
  };
  const pay = waitingWords.inTheWay({ cantPay: true });
  const large = await at(390, 844);
  screen.getByText(`“${messageToSelf}”`);
  screen.getByText(pay);
  expect(screen.queryByText(waitingWords.youSaid)).toBeNull();
  await large.unmount();
  const small = await at(320, 460);
  expect(screen.getByText(`“${messageToSelf}”`).props.numberOfLines).toBe(2);
  expect(screen.queryByText(pay)).toBeNull();
  screen.getByRole("button", { name: words.waiting.left });
  await press(waitingWords.youSaid);
  screen.getByText(pay);
  expect(screen.getByText(`“${messageToSelf}”`).props.numberOfLines).toBeUndefined();
  await small.unmount();
  await act(async () => Dimensions.set({ window: before }));
});

it("never hides what they said they'd come back to: it says how many, and opens them there", async () => {
  const all = ["Lamp", "Chair", "Mug", "Radio", "Coat", "Vase"];
  await store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    ...all.map((name) => thing(name, name)),
  ]);
  await render(<TodayScreen />);
  // On the card its name is in the question, and on a row the question stands under its name.
  const shown = () =>
    all.filter(
      (name) =>
        screen.queryByText(`Do you still want “${name}”?`) ?? screen.queryByText(`“${name}”`),
    );
  // One on the card and three rows.
  expect(shown()).toHaveLength(4);
  await press(words.waitingMore(2));
  expect(shown()).toHaveLength(6);
});

it("asks how a room is working in one tap, right on its row, and takes the answer back", async () => {
  const room = {
    ...stamp("k"),
    kind: "kitchen",
    name: "Kitchen",
    purpose: "",
    steps: [],
    order: 0,
  };
  await store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    put("rooms", { ...room, createdAt: NOW - 20 * DAY_MS, archived: false } as Room),
    patchMain(store.getData(), "settings", { reminderOffered: "2027-01-01" }, NOW),
    // Their six answers and the short ones about home are given.
    patchMain(
      store.getData(),
      "profile",
      { asked: { habits: "2027-01-06", home: "2027-01-07" }, onrampDoneAt: NOW - 10 * DAY_MS },
      NOW,
    ),
  ]);
  await render(<TodayScreen />);
  const said = () => Object.values(store.getData().roomRatings).map(({ use }) => use);
  await fireEvent.press(screen.getByText(roomWords.rate.ask("Kitchen")));
  await fireEvent.press(screen.getByRole("radio", { name: roomWords.rate.levels[2] }));
  expect(said()).toEqual([2]);
  expect(screen.getByText(words.room.said)).toBeTruthy();
  await press(words.undo);
  expect(said()).toEqual([]);
  expect(screen.getByText(roomWords.rate.ask("Kitchen"))).toBeTruthy();
});

const letterFor = (day: string, about = "") =>
  store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    ...saveLetter(store.getData(), { from: "landlord", day, about }, NOW - 9 * DAY_MS),
  ]);
const { letter } = words.safety;

it("on the day of the inspection that is the card, with their words, and it says the day once", async () => {
  await letterFor("2027-01-08", "10 in the morning");
  await render(<TodayScreen />);
  expect(screen.getAllByText("Inspection today")).toHaveLength(1);
  expect(screen.getByText("10 in the morning")).toBeTruthy();
  await press(letterWords.show);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety/send");
  await act(async () => jest.advanceTimersByTime(500));
  await press(letter);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety/letter");
});

it("with names hidden, the day of the inspection says that there is something, and not what", async () => {
  await letterFor("2027-01-08", "10 in the morning");
  await store.commit([patchMain(store.getData(), "settings", { discreet: true }, NOW)]);
  await render(<TodayScreen />);
  expect(screen.getAllByText("Something is planned for today")).toHaveLength(1);
  for (const shown of ["Inspection today", "10 in the morning", letterWords.show])
    expect(screen.queryByText(shown)).toBeNull();
  await press(letterWords.quiet.see);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety/letter");
});

it("after They're coming back no step returns, and one row asks for the new day", async () => {
  await letterFor("2027-01-07");
  await render(<TodayScreen />);
  await press(letterWords.went.back("landlord"));
  expect(screen.getByText(letterWords.went.said.back)).toBeTruthy();
  expect(screen.queryByText(safetyWords.items.housing.name)).toBeNull();
  await press(`${letterWords.went.back("landlord")}. ${letterWords.newDay}`);
  expect(mockRouter.push).toHaveBeenLastCalledWith("/safety/letter?edit=new");
});

it("asks about a settled habit in plain words, and puts that away with an X", async () => {
  await store.commit([
    put("sorts", { ...pile, letGoPlan: null }),
    patchMain(
      store.getData(),
      "profile",
      {
        roadmap: ["safe", "pause", "sort", "place", "reflect"],
        onrampDoneAt: NOW - 9 * DAY_MS,
        asked: { habits: "2027-01-02", home: "2027-01-02" },
      },
      NOW,
    ),
    patchMain(store.getData(), "settings", { reminderOffered: "2027-01-01" }, NOW),
    patchMain(
      store.getData(),
      "safety",
      { answers: { paths: "ok" }, fixedAt: { paths: NOW } },
      NOW,
    ),
  ]);
  await render(<TodayScreen />);
  const title = "Does your home feel safe to you now?";
  await press(words.putAway.label(title));
  expect(screen.queryByText(title)).toBeNull();
  expect(screen.getByText(words.putAway.said.questions)).toBeTruthy();
  await press(words.undo);
  expect(screen.getByText(title)).toBeTruthy();
});

it("shows their own words in the first days, and lets them take those away", async () => {
  const why = "nothing. they took it all";
  await store.commit([patchMain(store.getData(), "profile", { why, onrampDoneAt: NOW }, NOW)]);
  await render(<TodayScreen />);
  await fireEvent.press(screen.getByRole("button", { name: new RegExp(why) }));
  await press(hopeWords.takeAway);
  expect(profileOf(store.getData()).why).toBe("");
  expect(screen.getByText(hopeWords.gone)).toBeTruthy();
  await press(hopeWords.putBack);
  expect(profileOf(store.getData()).why).toBe(why);
});

describe("for a supporter", () => {
  const plan = (answers: Record<string, string>) =>
    store.commit([
      patchMain(
        store.getData(),
        "profile",
        { audience: "supporter", answers, liveTogether: "no" },
        NOW,
      ),
    ]);
  const { visit, after, fight, throwing, say, across, quiet, hiding } = wordsFor(false).today;
  const link = (title: string) => screen.queryByRole("button", { name: new RegExp(title) });

  it("asks once whether they live together, and then speaks of their week", async () => {
    await store.commit([patchMain(store.getData(), "profile", { audience: "supporter" }, NOW)]);
    const { liveTogether, visit: week, home } = wordsFor(true).today;
    await render(<TodayScreen />);
    expect(screen.getByText(liveTogether.title)).toBeTruthy();
    // Nobody knows yet whether it is about a visit.
    expect(link(visit.title)).toBeNull();
    await press(liveTogether.yes);
    expect(screen.queryByText(liveTogether.title)).toBeNull();
    expect(link(week.title)).toBeTruthy();
    expect(link(home.title.replace("?", ""))).toBeTruthy();
    expect(link(visit.title)).toBeNull();
    // Pressed by mistake.
    await press(words.undo);
    expect(screen.getByText(liveTogether.title)).toBeTruthy();
    expect(screen.queryByText(hiding.ask)).toBeNull();
  });

  it("offers to hide names on the day they say so, and on no other", async () => {
    await plan({});
    await store.commit([patchMain(store.getData(), "profile", { liveTogether: "yes" }, NOW)]);
    const first = await render(<TodayScreen />);
    expect(screen.getByText(hiding.ask)).toBeTruthy();
    await press(hiding.button);
    expect(settingsOf(store.getData()).discreet).toBe(true);
    expect(screen.getByText(hiding.said)).toBeTruthy();
    expect(screen.queryByText(hiding.ask)).toBeNull();
    await press(words.undo);
    expect(settingsOf(store.getData()).discreet).toBe(false);
    await first.unmount();

    jest.setSystemTime(NOW + DAY_MS);
    await render(<TodayScreen />);
    expect(screen.queryByText(hiding.ask)).toBeNull();
  });

  it("says when something of their own waits, never what, and leads across", async () => {
    await plan({ "visit:when": "2027-01-08", "visit:together": "Lunch" });
    await render(<TodayScreen />);
    const { own, helping } = across.due;
    expect(screen.queryByText(/Hall shelf/)).toBeNull();
    // The row stands in place of the way across at the foot.
    expect(screen.queryByText(across.own)).toBeNull();
    await fireEvent.press(link(own.title)!);
    expect(profileOf(store.getData()).audience).toBe("me");
    // And the same the other way round: there is a visit today.
    expect(screen.queryByText("Lunch")).toBeNull();
    expect(screen.queryByText(across.helping)).toBeNull();
    await fireEvent.press(link(helping.title)!);
    expect(profileOf(store.getData()).audience).toBe("supporter");
    // Nothing waits any more, so the way across is at the foot again.
    await act(() => store.commit([put("sorts", { ...pile, letGoPlan: null })]));
    expect(link(own.title)).toBeNull();
    expect(screen.getByText(across.own)).toBeTruthy();
  });

  it("never calls a week that is over this week, and has all of it for the next", async () => {
    const week = wordsFor(true).today.visit;
    await plan({ "visit:since": "2026-12-01", "visit:together": "Breakfast out" });
    await store.commit([
      patchMain(store.getData(), "profile", { liveTogether: "yes" }, NOW),
      put("course", {
        ...stamp("supporter-1"),
        cardIndex: 0,
        furthest: 9,
        answers: {},
        completedAt: NOW,
      }),
    ]);
    await render(<TodayScreen />);
    expect(link(week.been)).toBeTruthy();
    expect(screen.getByText(week.title)).toBeTruthy();
    await press(week.anew);
    expect(mockRouter.push).toHaveBeenLastCalledWith("/share/visit?new=1");
  });

  it("has the head and the foot of everybody's Today, without the tools", async () => {
    await plan({});
    // Nothing of their own is waiting, so the way across is at the foot.
    await store.commit([put("sorts", { ...pile, letGoPlan: null })]);
    await render(<TodayScreen />);
    expect(screen.getByText(/^Friday, January.8$/)).toBeTruthy();
    expect(screen.getByText(learnWords.start)).toBeTruthy();
    expect(screen.getByText(say.title)).toBeTruthy();
    expect(screen.getByText(throwing.title)).toBeTruthy();
    expect(screen.getByText(across.own)).toBeTruthy();
    expect(screen.getByText(words.links.settings)).toBeTruthy();
    expect(screen.queryByText(words.links.tools)).toBeNull();
    // Nothing says there will be a fight.
    expect(screen.queryByText(fight.title)).toBeNull();
  });

  it("leads with the visit on its day, then asks how it went, with the plan still at hand", async () => {
    await plan({ "visit:when": "2027-01-08", "visit:part": "midday", "visit:together": "Lunch" });
    const noon = await render(<TodayScreen />);
    expect(screen.getByText(visit.title)).toBeTruthy();
    expect(screen.getByText("Lunch")).toBeTruthy();
    // It has begun, and it may be going badly.
    expect(screen.getByText(fight.title)).toBeTruthy();
    await noon.unmount();

    jest.setSystemTime(new Date("2027-01-08T20:30:00"));
    await render(<TodayScreen />);
    expect(screen.getByText(after.title)).toBeTruthy();
    expect(screen.getByText("Lunch")).toBeTruthy();
    await fireEvent.press(link(visit.been)!);
    expect(mockRouter.push).toHaveBeenLastCalledWith("/share/visit");
    expect(screen.getByText(fight.title)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: after.skip }));
    expect(screen.queryByText(after.title)).toBeNull();
    // Pressed by mistake: it is all there again.
    await fireEvent.press(screen.getByRole("button", { name: words.undo }));
    expect(screen.getByText(after.title)).toBeTruthy();
  });

  it("hides what they planned from other people's eyes, if they like", async () => {
    await plan({ "visit:when": "2027-01-08", "visit:together": "Lunch" });
    await store.commit([patchMain(store.getData(), "settings", { discreet: true }, NOW)]);
    await render(<TodayScreen />);
    expect(screen.getByText(quiet.visit)).toBeTruthy();
    expect(screen.getByText(quiet.throwing)).toBeTruthy();
    for (const shown of ["Lunch", visit.title, throwing.title, fight.title, say.title])
      expect(screen.queryByText(shown)).toBeNull();
  });
});
