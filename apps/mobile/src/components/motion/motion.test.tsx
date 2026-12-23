import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { T } from "../text";
import { StepSwap } from "./index";
import { arrive } from "./timing";

const Flow = ({ step }: { step: number }) => (
  <StepSwap stepKey={step}>
    <T as="title">{`Step ${step}`}</T>
    <T as="heading">More</T>
  </StepSwap>
);

describe("StepSwap", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("moves a screen reader to the new step's title, but leaves the first step alone", async () => {
    const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockReturnValue();
    const { rerender } = await render(<Flow step={1} />);
    await act(async () => jest.advanceTimersByTime(500));
    expect(focus).not.toHaveBeenCalled();

    await rerender(<Flow step={2} />);
    await act(async () => jest.advanceTimersByTime(500));
    expect(screen.getByText("Step 2")).toBeTruthy();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), "focus");
  });
});

it("nothing travels when the person asked for less movement", () => {
  expect(JSON.stringify(arrive(false, { x: 24 }))).toContain("translateX");
  const calm = arrive(true, { x: 24, delay: 200 });
  expect(JSON.stringify(calm)).not.toMatch(/translate|scale/);
  expect(calm.animationDelay).toBe(0);
});
