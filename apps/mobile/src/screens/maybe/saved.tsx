import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { Button, Screen, T } from "@/components";
import { BoxLabel } from "./box-fields";

const { form } = maybeWords;

/** The box is made. What to write on it stays up until they have. */
export function Saved({
  box,
  onBack,
  onDone,
}: {
  box: MaybeBox;
  /** Where it is one step of something longer: back to what they said about the box. */
  onBack?: () => void;
  onDone: () => void;
}) {
  return (
    <Screen
      title={form.savedTitle}
      back={onBack}
      sheet={onBack && true}
      footer={<Button label={maybeWords.done} onPress={onDone} />}
    >
      <T>{form.tip}</T>
      <BoxLabel label={box.label} revisitOn={box.revisitOn} />
      <T tone="inkSoft">{form.saved}</T>
    </Screen>
  );
}
