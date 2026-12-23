import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Steady } from "./steady";

it("lets the second half of a double tap go when the step has changed under the finger", async () => {
  jest.useFakeTimers();
  const press = jest.fn();
  const step = (name: string) => (
    <Steady on={name}>
      <Text onPress={() => press(name)}>{name}</Text>
    </Steady>
  );
  const { rerender } = await render(step("one"));
  await fireEvent.press(screen.getByText("one"));
  await rerender(step("two"));
  await fireEvent.press(screen.getByText("two"));
  expect(press.mock.calls).toEqual([["one"]]);
  await act(async () => jest.advanceTimersByTime(500));
  await fireEvent.press(screen.getByText("two"));
  expect(press.mock.calls).toEqual([["one"], ["two"]]);
  jest.useRealTimers();
});
