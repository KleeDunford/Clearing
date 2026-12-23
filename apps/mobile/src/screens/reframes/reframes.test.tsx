import { notebookWords } from "@clearing/content/notebook";
import {
  beliefLabels,
  DAY_THOUGHTS,
  dayThoughtWords,
  reframeWords,
} from "@clearing/content/reframes";
import { addOwnWords, listMemories, ownReframes, patchMain } from "@clearing/core";
import type { OwnWordsInput } from "@clearing/core";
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

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await store.erase();
});

it("says they can keep it before anything else, and takes a sentence about it", async () => {
  await render(<ReframesScreen />);
  await press(beliefLabels.memory.label);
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
  await store.commit([
    patchMain(store.getData(), "profile", { why: "Supper with my daughter" }, now),
    ...addOwnWords(store.getData(), { id: "r", kind: "rule", text: "One in, one out" }, now),
  ]);
  const deal = (belief: "memory" | "responsibility" | null) =>
    dealThoughts(store.getData(), "2027-01-05", "sort", belief).map((t) => t.kind);
  expect(new Set(deal("memory"))).toEqual(new Set(["card"]));
  expect(deal("responsibility").slice(0, 4)).toEqual(["card", "rule", "why", "card"]);
  // Not sure what makes it hard, it may be a memory: what they wrote about waste stays out of it.
  const waste = { id: "w", kind: "reframe", text: "Someone can use it", belief: "responsibility" };
  await store.commit(addOwnWords(store.getData(), { ...waste } as OwnWordsInput, now));
  expect(deal(null)).not.toContain("own");
  expect(deal("responsibility")).toContain("own");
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
  await press(beliefLabels.memory.label);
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
  await press(beliefLabels.memory.label);
  await press(reframeWords.another);
  screen.getByText("“I still have the day”");
});
