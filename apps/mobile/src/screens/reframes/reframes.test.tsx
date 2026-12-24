import { kitWords } from "@clearing/content/kit";
import { maybeWords } from "@clearing/content/maybe";
import { notebookWords } from "@clearing/content/notebook";
import {
  beliefLabels,
  REFRAME_CARDS,
  reframeWords,
  twoSidesWords,
} from "@clearing/content/reframes";
import { lastDayLine, sortWords, wayLabels } from "@clearing/content/sort";
import {
  addDays,
  addOwnWords,
  formatDate,
  journalDateFor,
  list,
  listMemories,
  ownReframes,
  patchMain,
  stillLeaving,
} from "@clearing/core";
import type { Belief, OwnWordsInput } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { ReframesScreen } from "./index";
import { dealThoughts } from "./thoughts";

let mockParams: Record<string, string> = {};
const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

const press = (label: string) => fireEvent.press(screen.getByText(label));
/** Choosing never turns the page: they press Continue. */
const stuckOn = async (belief: Belief) => {
  await press(beliefLabels[belief].label);
  screen.getByText(reframeWords.title);
  await press(kitWords.next);
};

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await store.erase();
});

const { goes, leaves } = reframeWords;

it("says they can keep it before anything else, and takes a sentence about it", async () => {
  await render(<ReframesScreen />);
  await stuckOn("memory");
  screen.getByText("You can keep this");
  await press(reframeWords.keep);
  screen.getByText(reframeWords.kept.title);
  await press(reframeWords.write);
  await press(reframeWords.sentence.save);
  screen.getByText(reframeWords.sentence.missing);
  await fireEvent.changeText(
    screen.getByLabelText(notebookWords.memories.sentenceLabel),
    "He read the paper in these",
  );
  await press(reframeWords.sentence.save);
  screen.getByText("“He read the paper in these”");
  expect(listMemories(store.getData())).toMatchObject([{ sentence: "He read the paper in these" }]);
  // They have said that it stays.
  expect(screen.queryByText(kitWords.next)).toBeNull();
});

it("never sets a thing that holds a memory against their hope, their rules or their notes", async () => {
  const now = Date.now();
  const deal = (belief: Belief | null) =>
    dealThoughts(store.getData(), "2027-01-05", "sort", belief).map((t) => t.kind);
  await store.commit([
    patchMain(store.getData(), "profile", { why: "Supper with my daughter" }, now),
  ]);
  expect(deal("responsibility").slice(0, 4)).toEqual(["card", "card", "hope", "card"]);
  const rule = { id: "r", kind: "rule", text: "One in, one out" } as const;
  await store.commit(addOwnWords(store.getData(), rule, now));
  expect(new Set(deal("memory"))).toEqual(new Set(["card"]));
  expect(deal("responsibility").slice(0, 4)).toEqual(["card", "card", "rule", "card"]);
  // Not sure what makes it hard, it may be a memory: what they wrote about waste stays out of it.
  const waste = { id: "w", kind: "reframe", text: "Someone can use it", belief: "responsibility" };
  await store.commit(addOwnWords(store.getData(), { ...waste } as OwnWordsInput, now));
  expect(deal(null)).not.toContain("own");
  expect(deal("responsibility")[0]).toBe("own");
});

it("puts their own words first, also those saved without a reason, but after “You can keep this”", async () => {
  const mine = { id: "m", kind: "reframe", text: "The day is mine, not the box" } as const;
  await store.commit(addOwnWords(store.getData(), mine, Date.now()));
  const first = (belief: Belief | null) =>
    dealThoughts(store.getData(), "2027-01-05", "sort", belief)
      .slice(0, 2)
      .map((t) => (t.kind === "card" ? t.card.title : t.text));
  for (const belief of ["control", "responsibility", "repair"] as const)
    expect(first(belief)[0]).toBe(mine.text);
  for (const belief of ["memory", "emotional", null] as const)
    expect(first(belief)).toEqual(["You can keep this", mine.text]);
});

it("has what happens to the thing one press away under every thought, also the last", async () => {
  await render(<ReframesScreen />);
  await stuckOn("repair");
  let pages = 1;
  while (screen.queryByText(reframeWords.another)) {
    screen.getByText(reframeWords.decided);
    pages++;
    await press(reframeWords.another);
  }
  expect(pages).toBeGreaterThan(2);
  await press(reframeWords.decided);
  screen.getByText(reframeWords.goes.title);
});

it("lets a thing go on a day they pick, and says where to find it", async () => {
  await render(<ReframesScreen />);
  await stuckOn("paid");
  await press(reframeWords.decided);
  await press(kitWords.next);
  screen.getByText(goes.missing);
  await press(goes.choices.letGo.label);
  await fireEvent.changeText(screen.getByLabelText(goes.itemLabel), "The blue dress");
  await press(kitWords.next);
  screen.getByText(sortWords.plan.missing);
  await press(wayLabels.return.label);
  await press(kitWords.next);
  screen.getByText(leaves.title("tomorrow"));
  screen.getByText(leaves.where);
  expect(stillLeaving(store.getData())).toMatchObject([
    { what: "The blue dress", plan: { way: "return", done: false } },
  ]);
  // Back, and they keep it after all. It is the same thing, and nothing is leaving.
  await fireEvent.press(screen.getByLabelText("Back"));
  await press(goes.choices.keep.label);
  await press(kitWords.next);
  screen.getByText(reframeWords.kept.title);
  expect(stillLeaving(store.getData())).toEqual([]);
  expect(Object.keys(store.getData().sorts)).toHaveLength(1);
});

const back = () => fireEvent.press(screen.getByLabelText("Back"));
const toWhatHappens = async () => {
  await render(<ReframesScreen />);
  await stuckOn("paid");
  await press(reframeWords.decided);
};

it("keeps the last day something can go back, and says it", async () => {
  await toWhatHappens();
  await press(goes.choices.letGo.label);
  await press(wayLabels.return.label);
  await press(sortWords.plan.backBy.add);
  // Tomorrow is always in the month that is open, or the first of the next one.
  const today = journalDateFor(Date.now());
  const last = addDays(today, 1);
  if (last.slice(0, 7) !== today.slice(0, 7))
    await fireEvent.press(screen.getByLabelText(kitWords.days.later));
  await fireEvent.press(screen.getByLabelText(formatDate(last)));
  await press(kitWords.next);
  const plan = { way: "return", when: last, backBy: last, done: false } as const;
  expect(stillLeaving(store.getData())).toMatchObject([{ plan }]);
  screen.getByText(lastDayLine(plan, today, false));
});

it("makes one Maybe box, however often they go back, and none for another answer", async () => {
  await toWhatHappens();
  await press(goes.choices.maybe.label);
  await press(kitWords.next);
  const label = () => screen.getByLabelText(maybeWords.form.labelLabel);
  await fireEvent.changeText(label(), "The green lamp");
  await press(maybeWords.form.save);
  screen.getByText(maybeWords.form.savedTitle);
  const boxes = () => list(store.getData(), "maybeBoxes").map((box) => box.label);
  expect(boxes()).toEqual(["The green lamp"]);
  // Back is the same box, as they said it.
  await back();
  screen.getByText(maybeWords.change);
  expect(label().props.value).toBe("The green lamp");
  await fireEvent.changeText(label(), "The lamp and its shade");
  await press(maybeWords.form.save);
  expect(boxes()).toEqual(["The lamp and its shade"]);
  expect(list(store.getData(), "sorts")).toMatchObject([{ piles: ["maybe"], beliefs: ["paid"] }]);
  await back();
  await back();
  await press(goes.choices.keep.label);
  await press(kitWords.next);
  expect(boxes()).toEqual([]);
  expect(list(store.getData(), "sorts")).toMatchObject([{ piles: ["keep"] }]);
  expect(mockRouter.push).not.toHaveBeenCalled();
});

it("has one note for one sentence, also after Back", async () => {
  mockParams = { belief: "memory" };
  await render(<ReframesScreen />);
  await press(reframeWords.write);
  const sentence = () => screen.getByLabelText(notebookWords.memories.sentenceLabel);
  await fireEvent.changeText(sentence(), "He read the paper");
  await press(reframeWords.sentence.save);
  await back();
  expect(sentence().props.value).toBe("He read the paper");
  await fireEvent.changeText(sentence(), "He read the paper in these");
  await press(reframeWords.sentence.save);
  expect(listMemories(store.getData()).map((m) => m.sentence)).toEqual([
    "He read the paper in these",
  ]);
});

it("saves nothing for “Not now”", async () => {
  await render(<ReframesScreen />);
  await stuckOn("responsibility");
  await press(reframeWords.decided);
  await press(goes.choices.notNow.label);
  await press(kitWords.next);
  expect(mockRouter.back).toHaveBeenCalled();
  expect(store.getData().sorts).toEqual({});
});

it("never says that they can keep, or let go, what isn’t theirs", async () => {
  await render(<ReframesScreen />);
  await stuckOn("notMine");
  screen.getByText("Ask them first");
  while (screen.queryByText(reframeWords.another)) {
    expect(screen.queryByText("You can keep this")).toBeNull();
    await press(reframeWords.another);
  }
  await press(reframeWords.decided);
  screen.getByText(goes.notMine.help);
  expect(screen.queryByText(goes.choices.maybe.label)).toBeNull();
  await press(goes.notMine.choices.keep.label);
  await press(kitWords.next);
  screen.getByText(reframeWords.kept.forNow.title);
});

it("keeps the line of a card and never its question, and asks only once", async () => {
  const card = REFRAME_CARDS.find((c) => c.id === "afraid-to-forget")!;
  const keepIt = async () => {
    const shown = await render(<ReframesScreen />);
    await stuckOn("memory");
    while (!screen.queryByText(card.title)) await press(reframeWords.another);
    await press(reframeWords.helps);
    return shown;
  };
  const first = await keepIt();
  await press(reframeWords.save);
  expect(ownReframes(store.getData()).map((w) => w.text)).toEqual([card.keep]);
  await first.unmount();
  await keepIt();
  screen.getByText(goes.title);
});

it("has two lined pages that go in the notebook, and loses none of it without", async () => {
  mockParams = { page: "sides" };
  const { sides, save, saved, done, missing, kept } = twoSidesWords;
  const first = await render(<ReframesScreen />);
  await press(save);
  screen.getByText(missing);
  await fireEvent.changeText(screen.getByLabelText(sides.keep.label), "I’d wear it");
  await press(done);
  await first.unmount();
  await render(<ReframesScreen />);
  expect(screen.getByLabelText(sides.keep.label).props.value).toBe("I’d wear it");
  await fireEvent.changeText(screen.getByLabelText(sides.letGo.label), "I’d get the shelf back");
  await press(save);
  screen.getByText(saved);
  expect(listMemories(store.getData())).toMatchObject([
    { item: twoSidesWords.title, sentence: kept("I’d wear it", "I’d get the shelf back") },
  ]);
});

it("shows the thoughts for a thing at home, or for one in a store, and never both", async () => {
  const titles = (moment: "pause" | "sort") =>
    REFRAME_CARDS.filter((c) => c.moment === moment).map((c) => c.title);
  const shows = (title: string) => !!screen.queryByText(title);
  mockParams = { page: "all" };
  const home = await render(<ReframesScreen />);
  expect(titles("sort").every(shows)).toBe(true);
  expect(titles("pause").some(shows)).toBe(false);
  await home.unmount();
  mockParams = { from: "pause", page: "all" };
  await render(<ReframesScreen />);
  expect(titles("pause").every(shows)).toBe(true);
  expect(titles("sort").some(shows)).toBe(false);
});

it("opens on every thought for somebody who comes from “Find more like these”", async () => {
  mockParams = { from: "pause", page: "all" };
  await render(<ReframesScreen />);
  screen.getByText(reframeWords.allTitle);
  await fireEvent.press(screen.getByLabelText("Back"));
  expect(mockRouter.back).toHaveBeenCalled();
});

it("keeps the sentence they began when they go away without saving it", async () => {
  mockParams = { belief: "memory" };
  const sentence = () => screen.getByLabelText(notebookWords.memories.sentenceLabel);
  const first = await render(<ReframesScreen />);
  await press(reframeWords.write);
  await fireEvent.changeText(sentence(), "He read the paper in these");
  // The phone's own back, a reload, the app put away: none of them asks first.
  await first.unmount();
  await render(<ReframesScreen />);
  await press(reframeWords.write);
  expect(sentence().props.value).toBe("He read the paper in these");
  // Written down, and they haven't said yet what happens to the thing.
  await press(reframeWords.sentence.save);
  await press(kitWords.next);
  screen.getByText(goes.title);
});

it("keeps a thought in their own words, and shows it early the next time", async () => {
  const first = await render(<ReframesScreen />);
  await stuckOn("memory");
  await press(reframeWords.another);
  await press(reframeWords.helps);
  await fireEvent.changeText(
    screen.getByLabelText(reframeWords.helped.ownLabel),
    "I still have the day",
  );
  await press(reframeWords.save);
  screen.getByText(reframeWords.written.title);
  // Done never saves the same words twice, and Back comes to the line that is in the notebook.
  await press(kitWords.next);
  await fireEvent.press(screen.getByLabelText("Back"));
  screen.getByText(reframeWords.written.title);
  expect(screen.queryByText(reframeWords.save)).toBeNull();
  await press(kitWords.next);
  await press(goes.choices.notNow.label);
  await press(kitWords.next);
  expect(ownReframes(store.getData())).toMatchObject([
    { text: "I still have the day", belief: "memory" },
  ]);
  expect(mockRouter.back).toHaveBeenCalled();
  await first.unmount();

  await render(<ReframesScreen />);
  await stuckOn("memory");
  await press(reframeWords.another);
  screen.getByText("“I still have the day”");
});
