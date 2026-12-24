import { kitWords } from "@clearing/content/kit";
import { notebookWords } from "@clearing/content/notebook";
import {
  beliefLabels,
  DAY_THOUGHTS,
  dayThoughtWords,
  reframeWords,
} from "@clearing/content/reframes";
import { addOwnWords, listMemories, ownReframes, patchMain } from "@clearing/core";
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
});

it("never sets a thing that holds a memory against their hope, their rules or their notes", async () => {
  const now = Date.now();
  const deal = (belief: Belief | null) =>
    dealThoughts(store.getData(), "2027-01-05", "sort", belief).map((t) => t.kind);
  await store.commit([
    patchMain(store.getData(), "profile", { why: "Supper with my daughter" }, now),
  ]);
  expect(deal("responsibility").slice(0, 3)).toEqual(["card", "hope", "card"]);
  const rule = { id: "r", kind: "rule", text: "One in, one out" } as const;
  await store.commit(addOwnWords(store.getData(), rule, now));
  expect(new Set(deal("memory"))).toEqual(new Set(["card"]));
  expect(deal("responsibility").slice(0, 3)).toEqual(["card", "rule", "card"]);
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

it("has “I’m keeping it” under every thought, whatever makes it hard", async () => {
  await render(<ReframesScreen />);
  await stuckOn("repair");
  let pages = 0;
  while (screen.queryByText(reframeWords.another)) {
    screen.getByText(reframeWords.keep);
    pages++;
    await press(reframeWords.another);
  }
  expect(pages).toBeGreaterThan(2);
  screen.getByText(reframeWords.end.title);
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
});

it("opens on a kind thought after the look-back, and it runs out", async () => {
  mockParams = { from: "reflect" };
  await render(<ReframesScreen />);
  const shown = () => DAY_THOUGHTS.filter((t) => screen.queryByText(t.title)).map((t) => t.id);
  const read = new Set(shown());
  expect(read.size).toBe(1);
  while (screen.queryByText(dayThoughtWords.another)) {
    await press(dayThoughtWords.another);
    shown().forEach((id) => read.add(id));
  }
  expect(read.size).toBe(3);
  await press(dayThoughtWords.done);
  expect(mockRouter.back).toHaveBeenCalled();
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
  screen.getByText(reframeWords.saved);
  // Done never saves the same words twice.
  await press(reframeWords.helped.done);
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
