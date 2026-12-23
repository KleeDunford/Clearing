import { roomWords } from "@clearing/content/rooms";
import { addStep, makeId, removeStep } from "@clearing/core";
import type { Room } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Sheet, T } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { CheckList, CheckRow } from "./check-row";

/** Ideas for this kind of room to tick, and a place to write a step of one's own. */
export function AddStepSheet({
  room,
  open,
  onClose,
}: {
  room: Room;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={roomWords.room.addStep.open}>
      <AddStep room={room} onClose={onClose} />
    </Sheet>
  );
}

function AddStep({ room, onClose }: { room: Room; onClose: () => void }) {
  const words = roomWords.room.addStep;
  const [own, setOwn] = useState("");
  const waiting = (text: string) => room.steps.find((s) => s.doneAt === null && s.text === text);
  const add = (text: string, safety: boolean) => {
    const at = now();
    const id = makeId(at, randomUUID());
    void commit(addStep(store.getData(), room.id, { id, text, safety }, at));
  };
  const suggested = roomWords.kinds[room.kind].steps;
  // Steps they wrote show here too, ticked, so it is plain that they went in.
  const written = room.steps.filter(
    (s) => s.doneAt === null && !suggested.some((idea) => idea.text === s.text),
  );
  const ideas = [...suggested, ...written];
  const addOwn = () => {
    add(own, false);
    setOwn("");
  };
  return (
    <>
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
      </View>
      <View>
        <T as="label">{words.ideas}</T>
        <CheckList label={words.ideas}>
          {ideas.map(({ text, safety }, i) => {
            const step = waiting(text);
            return (
              <CheckRow
                key={text}
                on={!!step}
                label={text}
                last={i === ideas.length - 1}
                onChange={() =>
                  step
                    ? commit(removeStep(store.getData(), room.id, step.id, now()))
                    : add(text, safety)
                }
              />
            );
          })}
        </CheckList>
      </View>
      <Button label={words.close} onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({ own: { gap: space.s } });
