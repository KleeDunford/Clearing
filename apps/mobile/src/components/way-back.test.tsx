/** The way back of an Android phone. The browser's own is in way-back.web.test.tsx. */
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import type { ReactNode } from "react";
import { BackHandler } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Flow } from "./flow";
import { Sheet } from "./sheet";
import { T } from "./text";

jest.mock("expo-router", () => jest.requireActual<object>("@/testing/router"));

const insets = { top: 0, bottom: 0, left: 0, right: 0 };
const frame = { x: 0, y: 0, width: 390, height: 844 };
const show = (app: ReactNode) =>
  render(<SafeAreaProvider initialMetrics={{ frame, insets }}>{app}</SafeAreaProvider>);

/** Asks whatever asked last, as Android does, until one says it has seen to it. */
const pressBack = () => {
  const asked = jest.mocked(BackHandler.addEventListener).mock;
  const live = asked.calls.filter(
    (_, i) => !jest.mocked((asked.results[i]!.value as { remove: jest.Mock }).remove).mock.calls[0],
  );
  return act(async () => void live.reverse().some(([, hear]) => hear({} as never)));
};
beforeEach(() => {
  jest
    .spyOn(BackHandler, "addEventListener")
    .mockImplementation(() => ({ remove: jest.fn() }) as never);
});
afterEach(() => jest.restoreAllMocks());

it("closes the panel on top, and then the one under it", async () => {
  function Two() {
    const [open, setOpen] = useState(["Plant something", "Who is the meal for?"]);
    return open.map((title, i) => (
      <Sheet key={title} open title={title} onClose={() => setOpen(open.slice(0, i))} />
    ));
  }
  await show(<Two />);
  // As Android does: the panel in front is told, and nothing else on the page.
  const panel = (title: string) => {
    let at = screen.getByText(title);
    while (at.parent && !("onRequestClose" in at.props)) at = at.parent;
    return at;
  };
  await fireEvent(panel("Who is the meal for?"), "requestClose");
  expect(screen.queryByText("Who is the meal for?")).toBeNull();
  screen.getByText("Plant something");
  await fireEvent(panel("Plant something"), "requestClose");
  expect(screen.queryByText("Plant something")).toBeNull();
});

it("goes one step back in a flow, and leaves it on the first", async () => {
  const leave = jest.fn();
  function Steps() {
    const [at, setAt] = useState(3);
    return (
      <Flow
        step={`${at}`}
        progress={{ at, of: 3 }}
        title={`Step ${at}`}
        onBack={at > 1 ? () => setAt(at - 1) : undefined}
        onClose={leave}
      >
        <T>…</T>
      </Flow>
    );
  }
  await show(<Steps />);
  await pressBack();
  screen.getByText("Step 2");
  await pressBack();
  screen.getByText("Step 1");
  expect(leave).not.toHaveBeenCalled();
  await pressBack();
  expect(leave).toHaveBeenCalledTimes(1);
});
