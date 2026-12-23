import { kitWords } from "@clearing/content/kit";
import type { Rating10 } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { StyleSheet } from "react-native";
import { fillGlass } from "@/testing/glass";
import { levelAt } from "./art/glass";
import { RatingTen } from "./index";

const seen: Rating10[] = [];
function Question({ first = null }: { first?: Rating10 | null }) {
  const [value, setValue] = useState<Rating10 | null>(first);
  const change = (to: Rating10) => {
    seen.push(to);
    setValue(to);
  };
  return (
    <RatingTen label="How was it?" low="not at all" high="a lot" value={value} onChange={change} />
  );
}
const glass = () => screen.getByRole("adjustable", { name: "How was it?" });
const spoken = () => glass().props["aria-valuetext"];
beforeEach(() => void (seen.length = 0));

it("has no answer until it is touched, and says so", async () => {
  await render(<Question />);
  expect(glass().props["aria-valuenow"]).toBeUndefined();
  expect(spoken()).toBe(kitWords.glass.none);
  await fillGlass("How was it?", 6);
  expect(spoken()).toBe("6 of 10");
});

it("stops at the foot and at the rim, and says what they stand for", async () => {
  await render(<Question first={9} />);
  await fillGlass("How was it?", 10);
  expect(spoken()).toBe("10 of 10, a lot");
  await fireEvent(glass(), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
  expect(seen).toEqual([10]);
  await fillGlass("How was it?", 0);
  expect(spoken()).toBe("0 of 10, not at all");
});

it("a finger fills it to where it is, and sliding on says each number once", async () => {
  await render(<Question />);
  const touch = (name: string, down: number) =>
    fireEvent(glass(), name, { nativeEvent: { locationY: 6 + down * (glassHeight() - 12) } });
  // Six more above the drawing and under it, for a finger that is not exact.
  const glassHeight = () => StyleSheet.flatten(glass().props.style).height as number;
  await touch("responderGrant", 0.4);
  await touch("responderMove", 0.41);
  await touch("responderMove", 0);
  await touch("responderMove", 1.4);
  expect(seen).toEqual([levelAt(0.4), 10, 0]);
});
