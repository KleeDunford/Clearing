/** Where a screen reader is put on a phone. Browsers: focus.web.test.tsx. */
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef, useState } from "react";
import type { RefObject } from "react";
import { AccessibilityInfo } from "react-native";
import type { TextInstance } from "react-native";
import { InFront } from "@/testing/router";
import { Flow } from "./flow";
import { Page } from "./page";
import { Button } from "./button";
import { T } from "./text";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual<{ default: object }>("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-router", () => jest.requireActual<object>("@/testing/router"));

let moved: jest.SpyInstance;
beforeEach(() => {
  jest.useFakeTimers();
  moved = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockReturnValue();
});
afterEach(() => jest.useRealTimers());
const settle = () => act(async () => jest.advanceTimersByTime(1500));
const press = async (name: string) => {
  await act(async () => fireEvent.press(screen.getByText(name)));
  await settle();
};

function App({ title }: { title: RefObject<TextInstance | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <InFront value={!open}>
        <Page>
          <T as="title">Today</T>
          <Button label="Go to Help" onPress={() => setOpen(true)} />
        </Page>
      </InFront>
      {open && (
        <Page>
          <T as="title" ref={title}>
            Help
          </T>
          <Button label="Back" onPress={() => setOpen(false)} />
        </Page>
      )}
    </>
  );
}

it("goes to the title of a page that opens, and back to the button that opened it", async () => {
  const title = createRef<TextInstance>();
  await render(<App title={title} />);
  await settle();
  // The phone itself says where the app has opened.
  expect(moved).not.toHaveBeenCalled();

  await press("Go to Help");
  expect(moved).toHaveBeenCalledTimes(1);
  expect(moved).toHaveBeenLastCalledWith(title.current, "focus");

  await press("Back");
  expect(moved).toHaveBeenCalledTimes(2);
  expect(moved.mock.lastCall[0].props.accessibilityRole).toBe("button");
});

it("says the line over the question and the step along with the question", async () => {
  await render(
    <Flow
      step="a"
      progress={{ at: 3, of: 8 }}
      above={<T as="label">Kitchen</T>}
      title="How was it?"
    >
      <T>Words</T>
    </Flow>,
  );
  expect(screen.getByText("How was it?").props.accessibilityLabel).toBe(
    "How was it? Kitchen. Step 3 of 8",
  );
  expect(screen.getByRole("progressbar")).toHaveAccessibilityValue({ text: "Step 3 of 8" });
});
