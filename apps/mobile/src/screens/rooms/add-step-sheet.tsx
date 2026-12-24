import { roomWords } from "@clearing/content/rooms";
import { addStep, makeId, removeStep } from "@clearing/core";
import type { Room } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AddField, Button, Group, say, Sheet } from "@/components";
import { commit, store, useDraft } from "@/data";
import { now } from "@/services/clock";
import { gap } from "@/theme";
import { StepIdeas } from "./step-ideas";

/**
 * A step of one's own, and ideas for this kind of room, in one list. Each is on the room's list as
 * soon as it says "Added". "Done" adds what is in the box as well. Closed another way, the words wait
 * in the box for the next time.
 */
export function AddStepSheet({
  room,
  open,
  onClose,
}: {
  room: Room;
  open: boolean;
  onClose: () => void;
}) {
  const words = roomWords.room.addStep;
  const [own, setOwn] = useDraft(`room:${room.id}:step`, "");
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
    const safety = ideas.some((s) => s.text === text && s.safety);
    const step = { id: makeId(at, randomUUID()), text, safety };
    void commit(addStep(store.getData(), room.id, step, at));
  };
  const takeOff = (text: string) => {
    const step = room.steps.find((s) => s.doneAt === null && s.text === text);
    if (step) void commit(removeStep(store.getData(), room.id, step.id, now()));
  };
  const addOwn = (text: string) => {
    if (waiting.includes(text)) return;
    if (!written.includes(text) && !ideas.some((s) => s.text === text))
      setWritten([text, ...written]);
    add(text);
  };
  const done = () => {
    const text = own.trim();
    if (text) {
      addOwn(text);
      say(words.added);
      setOwn("");
    }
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
      onClose={onClose}
      title={words.open}
      buttons={<Button label={words.close} onPress={done} />}
    >
      <View style={styles.wrap}>
        <View style={styles.own}>
          <AddField
            label={words.label}
            help={words.help}
            value={own}
            onChangeText={setOwn}
            onAdd={addOwn}
            maxLength={160}
          />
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
