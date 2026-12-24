import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button, Confirm, Field, ProgressBar } from "./index";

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

it("a button that needs an answer says so on a press, and saves once it is there", async () => {
  const save = jest.fn();
  const needs = "Pick one, and it's saved.";
  const { rerender } = await render(<Button label="Save" needs={needs} onPress={save} />);
  expect(screen.queryByText(needs)).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText(needs)).toBeTruthy();
  expect(save).not.toHaveBeenCalled();
  await rerender(<Button label="Save" needs={false} onPress={save} />);
  expect(screen.queryByText(needs)).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Save" }));
  expect(save).toHaveBeenCalledTimes(1);
});

const insets = { top: 0, bottom: 0, left: 0, right: 0 };
it("deleting comes last, after the way out", async () => {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets }}>
      <Confirm
        open
        danger
        title="Delete it?"
        body="It can't be brought back."
        confirmLabel="Delete it"
        cancelLabel="Keep it"
        onConfirm={() => {}}
        onClose={() => {}}
      />
    </SafeAreaProvider>,
  );
  const names = screen.getAllByRole("button").map((b) => b.props.accessibilityLabel as string);
  expect(names.filter((n) => /it$/.test(n))).toEqual(["Keep it", "Delete it"]);
});

it("a page to write on has a name, though the title already asks it", async () => {
  await render(<Field multiline asked label="What helped?" value="" onChangeText={() => {}} />);
  expect(screen.queryByText("What helped?")).toBeNull();
  expect(screen.getByLabelText("What helped?")).toBeTruthy();
});
