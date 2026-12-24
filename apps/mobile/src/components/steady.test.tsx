import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Button, Chips } from "./index";
import { setDoubleTap, useChanged } from "./steady";

beforeEach(() => {
  jest.useFakeTimers();
  setDoubleTap(450);
});
afterEach(() => {
  setDoubleTap(0);
  jest.useRealTimers();
});
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const rest = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

it("lets the second tap go when the same button now means something else", async () => {
  const seen: number[] = [];
  function Steps() {
    const [step, setStep] = useState(1);
    useChanged(step);
    const next = () => {
      seen.push(step);
      setStep(step + 1);
    };
    return <Button label="Continue" onPress={next} />;
  }
  await render(<Steps />);
  await press("Continue");
  await rest(200);
  await press("Continue");
  expect(seen).toEqual([1]);
  await rest(500);
  await press("Continue");
  expect(seen).toEqual([1, 2]);
});

it("lets a tap go on a button that came up under the finger", async () => {
  const give = jest.fn();
  function Thing() {
    const [open, setOpen] = useState(false);
    return open ? (
      <Button key="give" label="Give it away" onPress={give} />
    ) : (
      <Button key="look" label="Look" onPress={() => setOpen(true)} />
    );
  }
  await render(<Thing />);
  await rest(1000);
  await press("Look");
  await rest(100);
  await press("Give it away");
  expect(give).not.toHaveBeenCalled();
  await rest(500);
  await press("Give it away");
  expect(give).toHaveBeenCalledTimes(1);
});

it("counts every quick tap on a button that stays the same, but never undoes a tick", async () => {
  const later = jest.fn();
  const pick = jest.fn();
  await render(
    <>
      <Button label="Later month" onPress={later} />
      <Chips
        label="Feelings"
        options={[{ value: "sad", label: "Sad" }]}
        value={[]}
        onChange={pick}
      />
    </>,
  );
  await rest(1000);
  await press("Later month");
  await press("Later month");
  expect(later).toHaveBeenCalledTimes(2);
  await fireEvent.press(screen.getByRole("checkbox"));
  await fireEvent.press(screen.getByRole("checkbox"));
  expect(pick).toHaveBeenCalledTimes(1);
});
