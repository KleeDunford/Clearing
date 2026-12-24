import { DRAFT_SHAPE, draftOf, put } from "@clearing/core";
import type { Change, OwnWords } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";
import { store, useDraft, useIsLeft } from "./index";

const PAGE = "notebook:reframe:new";
const left = () => draftOf(store.getData(), `words:${PAGE}`);
const words = (text: string, belief: OwnWords["belief"] = null): OwnWords => ({
  id: "a",
  createdAt: 1,
  updatedAt: 1,
  kind: "reframe",
  text,
  belief,
});
type Thought = Pick<OwnWords, "text" | "belief">;
const open = (start: Thought = { text: "", belief: null }) =>
  renderHook((from: Thought) => useDraft(PAGE, from), { initialProps: start });

beforeEach(async () => {
  jest.useFakeTimers();
  await store.erase();
  await store.load();
});
afterEach(() => jest.useRealTimers());

test("what is typed is there again when the page is, and says that it is", async () => {
  const first = await open();
  expect(first.result.current[2]).toMatchObject({ back: false, changed: false });
  await act(() => first.result.current[1]({ text: "The letters stay", belief: null }));
  expect(first.result.current[2]).toMatchObject({ back: false, changed: true });
  // The phone's Back, a moment later or sooner.
  await first.unmount();

  const again = await open();
  expect(again.result.current[0]).toEqual({ text: "The letters stay", belief: null });
  expect(again.result.current[2].back).toBe(true);
});

test("it is kept as they stop typing, and when the app is put away", async () => {
  const hear = jest.spyOn(AppState, "addEventListener");
  const { result } = await open();
  await act(() => result.current[1]((now) => ({ ...now, text: "One" })));
  expect(left()).toBeNull();
  await act(() => jest.advanceTimersByTime(600));
  expect(left()).toEqual({ text: "One" });

  await act(() => result.current[1]((now) => ({ ...now, text: "One more" })));
  await act(() => hear.mock.calls.forEach(([, away]) => away("background")));
  expect(left()).toEqual({ text: "One more" });
  // It is on the disk, and not only in memory.
  expect(await AsyncStorage.getItem(`clearing/r/drafts/words:${PAGE}`)).toContain("One more");
});

test("saved or not wanted, it is gone, and stays gone when the page closes", async () => {
  const one = await open();
  await act(() => one.result.current[1]({ text: "Kept", belief: "memory" }));
  const record: Change = put("ownWords", words("Kept", "memory"));
  await act(() => one.result.current[2].save([record]));
  expect(store.getData().ownWords.a?.text).toBe("Kept");
  // It is still on the page, for as long as that takes to close.
  expect(one.result.current[0].text).toBe("Kept");
  await one.unmount();
  expect(left()).toBeNull();

  const two = await open();
  await act(() => two.result.current[1]({ text: "Not this", belief: null }));
  let putBack = () => {};
  await act(() => void (putBack = two.result.current[2].drop()));
  expect(two.result.current[0].text).toBe("");
  expect(left()).toBeNull();
  await act(() => putBack());
  expect(two.result.current[0].text).toBe("Not this");
  await act(() => void two.result.current[2].drop());
  await two.unmount();
  expect(left()).toBeNull();
});

test("a record changed somewhere else keeps that change: only what they touched is theirs", async () => {
  const { result, rerender } = await open(words("Old"));
  await act(() => result.current[1]((now) => ({ ...now, belief: "control" })));
  // Another tab saves other words.
  await rerender(words("New"));
  expect(result.current[0]).toMatchObject({ text: "New", belief: "control" });
  expect(result.current[2].edits).toEqual({ belief: "control" });
});

test("typing it back to how it was leaves nothing behind", async () => {
  const { result } = await open();
  const hasLeft = await renderHook(() => useIsLeft(PAGE));
  await act(() => result.current[1]({ text: "A", belief: null }));
  await act(() => jest.advanceTimersByTime(600));
  expect(hasLeft.result.current).toBe(true);
  await act(() => result.current[1]({ text: "", belief: null }));
  await act(() => jest.advanceTimersByTime(600));
  expect(hasLeft.result.current).toBe(false);
});

test("one line of words needs no object, and a draft of another shape is left alone", async () => {
  const line = await renderHook(() => useDraft("a:line", ""));
  await act(() => line.result.current[1]("Twelve jam jars"));
  await line.unmount();
  const now = await renderHook(() => useDraft("a:line", { text: "" }));
  expect(now.result.current[0]).toEqual({ text: "" });
  expect(now.result.current[2].back).toBe(false);
});

test("from a copy that was changed by hand, only what the page can show is taken", async () => {
  const value = { text: { not: "words" }, belief: "memory", more: 1 };
  const draft = { id: `words:${PAGE}`, shape: DRAFT_SHAPE, value, createdAt: 1, updatedAt: 1 };
  await store.commit([put("drafts", draft)]);
  const { result } = await open();
  expect(result.current[0]).toEqual({ text: "", belief: "memory" });
});
