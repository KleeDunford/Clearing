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

interface Props {
  room: Room;
  open: boolean;
  onClose: () => void;
}

/** Ideas for this kind of room to tick, and a place to write a step of one's own. */
export function AddStepSheet(props: Props) {
  // Kept here, so half a sentence is still there when the sheet is opened again.
  const [own, setOwn] = useState("");
  return (
    <Sheet open={props.open} onClose={props.onClose} title={roomWords.room.addStep.open}>
      <AddStep {...props} own={own} setOwn={setOwn} />
    </Sheet>
  );
}

function AddStep({
  room,
  onClose,
  own,
  setOwn,
}: Props & { own: string; setOwn: (own: string) => void }) {
  const words = roomWords.room.addStep;
  const waiting = room.steps.filter((s) => s.doneAt === null);
  // On the room's page a tick means done. Here it means added, so steps that were on the list
  // before the sheet opened stay out of it: ticked, they would look finished.
  const [already] = useState(() => new Set(waiting.map((s) => s.text)));
  const suggested = roomWords.kinds[room.kind].steps.filter((s) => !already.has(s.text));
  // What they write shows under the ideas, ticked, so it is plain that it went in.
  const written = waiting.filter(
    (s) => !already.has(s.text) && !suggested.some((idea) => idea.text === s.text),
  );
  const ideas = [...suggested, ...written];

  const add = (text: string, safety: boolean) => {
    const at = now();
    const id = makeId(at, randomUUID());
    void commit(addStep(store.getData(), room.id, { id, text, safety }, at));
  };
  const addOwn = () => {
    if (own.trim()) add(own, false);
    setOwn("");
  };

  return (
    <>
      {ideas.length ? (
        <View>
          <T as="label">{words.ideas}</T>
          <CheckList label={words.ideas}>
            {ideas.map(({ text, safety }, i) => {
              const step = waiting.find((s) => s.text === text);
              return (
                <CheckRow
                  key={text}
                  on={!!step}
                  label={text}
                  last={i === ideas.length - 1}
                  onChange={(on) => {
                    if (on) add(text, safety);
                    else if (step)
                      void commit(removeStep(store.getData(), room.id, step.id, now()));
                  }}
                />
              );
            })}
          </CheckList>
        </View>
      ) : null}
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
      <Button
        label={words.close}
        onPress={() => {
          addOwn();
          onClose();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({ own: { gap: space.s } });
