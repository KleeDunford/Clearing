import { fireEvent, render, screen } from "@testing-library/react-native";
import { Dimensions, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { unbroken } from "./breaks";
import { columnsFor } from "./choice";
import { fitsIn, widthOf } from "./word-width";
import { Button, Confirm, Field, LinkRow, ProgressBar } from "./index";

const screenOf = (width: number, height: number, fontScale: number) =>
  Dimensions.set({ window: { width, height, scale: 2, fontScale } });

it("a row keeps its drawing with large words, until its title would need three lines", async () => {
  const before = Dimensions.get("window");
  const row = (title: string) => <LinkRow title={title} art={<Text>drawn</Text>} />;
  screenOf(320, 568, 1.4);
  const { rerender } = await render(row("Something is tempting me"));
  expect(screen.getByText("drawn")).toBeTruthy();
  await rerender(row("Go on with the questions about the way you live at home"));
  expect(screen.queryByText("drawn")).toBeNull();
  Dimensions.set({ window: before });
});

it("holds back a short last word and no other, and never cuts a short word at its hyphen", () => {
  expect(unbroken("You can stop at any card and pick it up later.")).toBe(
    "You can stop at any card and pick it up\u00a0later.",
  );
  expect(unbroken("This is what they talked about yesterday.")).toBe(
    "This is what they talked about yesterday.",
  );
  // The mark itself is left out of tests: testing/setup.ts.
  expect(unbroken("Your let-go list is all here")).toBe("Your let-go list is all\u00a0here");
});

it("holds two words together only where both have room, which is less in a button", () => {
  const said = "You did your monthly check.";
  expect(unbroken(said, fitsIn("body", 1.3))).toBe(said);
  const before = Dimensions.get("window");
  screenOf(390, 844, 1);
  expect(unbroken("They’re gone", fitsIn("button", 1))).toBe("They’re gone");
  expect(unbroken("No, don’t buy it", fitsIn("button", 1))).toBe("No, don’t buy\u00a0it");
  // The title of a row knows the room it has: "me" isn't left on a line by itself.
  expect(fitsIn("strong", 1.3)("tempting me")).toBe(false);
  expect(fitsIn("strong", 1.3, 206)("tempting me")).toBe(true);
  Dimensions.set({ window: before });
  expect(unbroken("There’s no empty spot for it yet.", fitsIn("body", 1.3))).toBe(
    "There’s no empty spot for it\u00a0yet.",
  );
});

it("gives a column the room its longest word needs, and makes one list where two have none", () => {
  const feelings = ["Calm", "Hopeful", "Tired", "Lonely", "Bored", "Overwhelmed"];
  // The words, the mark before them, and the space round both.
  const need = (scale: number) => feelings.map((word) => widthOf(word, "body") * scale + 50);
  // Measured in a browser: 121.4 px, and 0.2 more for each letter.
  expect(widthOf("Overwhelmed", "body")).toBeGreaterThanOrEqual(123.5);
  expect(columnsFor(need(1), 370, 210)).toEqual([185, 185]);
  const [left = 0, right = 0] = columnsFor(need(1), 340, 210);
  expect(right).toBeGreaterThanOrEqual(need(1)[5]!);
  expect(left + right).toBeLessThanOrEqual(340);
  expect(columnsFor(need(1.3), 300, 273)).toHaveLength(1);
});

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
