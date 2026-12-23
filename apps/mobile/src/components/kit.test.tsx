import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button, ProgressBar } from "./index";

it("a flow with no steps yet reads as 0 percent, not as nonsense", async () => {
  await render(<ProgressBar value={0 / 0} />);
  expect(screen.getByRole("progressbar").props.accessibilityValue).toMatchObject({ now: 0 });
});

it("a busy button keeps its words, and a second press does nothing", async () => {
  const save = jest.fn();
  const { rerender } = await render(<Button label="Save" onPress={save} />);
  await fireEvent.press(screen.getByRole("button", { name: "Save" }));
  await rerender(<Button label="Save" busy onPress={save} />);
  expect(screen.getByText("Save")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Save" }));
  expect(save).toHaveBeenCalledTimes(1);
});
