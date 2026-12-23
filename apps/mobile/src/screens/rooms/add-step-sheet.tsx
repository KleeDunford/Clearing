import { roomWords } from "@clearing/content/rooms";
import { addStep, makeId, removeStep } from "@clearing/core";
import type { Room } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Group, say, Sheet } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { gap } from "@/theme";
import { StepIdeas } from "./step-ideas";

/**
 * A step of one's own, and ideas for this kind of room, in one list. Each is on the room's list as
 * soon as it says "Added". Words that were still in the box when the sheet closes go on it too, and
 * `onKept` says which step they became.
 */
export function AddStepSheet({
  room,
  open,
  onClose,
  onKept,
}: {
  room: Room;
  open: boolean;
  onClose: () => void;
  onKept: (stepId: string) => void;
}) {
  const words = roomWords.room.addStep;
  const [own, setOwn] = useState("");
  // Their own words come first and stay there, also when they are taken off again. The ideas are the
  // ones that weren't on the list yet when the sheet opened, so no line moves under a finger.
  const [written, setWritten] = useState<string[]>([]);
  const [already, setAlready] = useState<readonly string[]>([]);
  const [shown, setShown] = useState(false);
  const waiting = room.steps.filter((s) => s.doneAt === null).map((s) => s.text);
  if (shown !== open) {
    setShown(open);
    setWritten([]);
    setAlready(waiting);
  }
  const ideas = roomWords.kinds[room.kind].steps.filter((s) => !already.includes(s.text));

  const add = (text: string) => {
    const at = now();
    const id = makeId(at, randomUUID());
    const safety = ideas.some((s) => s.text === text && s.safety);
    void commit(addStep(store.getData(), room.id, { id, text, safety }, at));
    return id;
  };
  const takeOff = (text: string) => {
    const step = room.steps.find((s) => s.doneAt === null && s.text === text);
    if (step) void commit(removeStep(store.getData(), room.id, step.id, now()));
  };
  const addOwn = () => {
    const text = own.trim();
    setOwn("");
    if (!text) return null;
    say(words.added);
    if (waiting.includes(text)) return null;
    if (!written.includes(text) && !ideas.some((s) => s.text === text))
      setWritten([text, ...written]);
    return add(text);
  };
  const close = (pressed: boolean) => () => {
    const kept = addOwn();
    if (kept && !pressed) onKept(kept);
    onClose();
  };
  const list = (label: string, steps: string[]) => (
    <StepIdeas
      label={label}
      steps={steps}
      added={waiting}
      onChange={(text, on) => (on ? add(text) : takeOff(text))}
    />
  );

  return (
    <Sheet
      open={open}
      onClose={close(false)}
      title={words.open}
      buttons={<Button label={words.close} onPress={close(true)} />}
    >
      <View style={styles.wrap}>
        <View style={styles.own}>
          <Field
            label={words.label}
            help={words.help}
            value={own}
            onChangeText={setOwn}
            onSubmitEditing={addOwn}
            returnKeyType="done"
            maxLength={160}
          />
          {own.trim() ? <Button kind="secondary" label={words.button} onPress={addOwn} /> : null}
          {written.length ? list(words.label, written) : null}
        </View>
        {ideas.length ? (
          <Group label={words.ideas}>
            {list(
              words.ideas,
              ideas.map((s) => s.text),
            )}
          </Group>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: gap.group },
  own: { gap: gap.under },
});
