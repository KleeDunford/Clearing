import { roomWords } from "@clearing/content/rooms";
import { applyChanges, archiveRoom, editRoom, removeStep, stepsInOrder } from "@clearing/core";
import type { Change, Data, Id, Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Confirm,
  Field,
  Icon,
  LeftHere,
  More,
  Screen,
  Section,
  T,
  Tap,
} from "@/components";
import { commit, store, useDraft } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { KindPicker } from "./kind-picker";
import { useLeave } from "./leave";
import { PurposePicker } from "./purpose-picker";

/** Change a room's name, purpose or kind, take steps off its list, or put it away. */
export function EditRoom({ room }: { room: Room }) {
  const router = useRouter();
  const leave = useLeave(`/room/${room.id}`);
  const words = roomWords.edit;
  const [value, setValue, draft] = useDraft(`room:${room.id}`, {
    name: room.name,
    purpose: room.purpose,
    kind: room.kind,
    /** Steps to take off its list. */
    removed: [] as Id[],
  });
  const { name, purpose, kind, removed } = value;
  const [asking, setAsking] = useState(false);
  const steps = stepsInOrder(room).filter((s) => s.doneAt === null);

  const save = () => {
    const at = now();
    // Only what they changed here. The rest can have been changed in another tab meanwhile.
    const { removed: _, ...edits } = draft.edits;
    const rules: ((d: Data) => Change[])[] = [
      (d) => editRoom(d, room.id, edits, at),
      ...removed.map((id) => (d: Data) => removeStep(d, room.id, id, at)),
    ];
    const data = store.getData();
    const changes = rules.reduce<Change[]>(
      (done, rule) => [...done, ...rule(applyChanges(data, done))],
      [],
    );
    void draft.save(changes);
    leave();
  };

  return (
    <Screen
      title={words.title}
      back={leave}
      footer={<Button label={words.save} needs={!draft.changed && words.needs} onPress={save} />}
    >
      <LeftHere draft={draft} />
      <Field
        label={roomWords.form.name.label}
        value={name}
        onChangeText={(name) => setValue({ ...value, name })}
        placeholder={room.name}
        maxLength={60}
      />
      <Section title={roomWords.form.purpose.title}>
        <PurposePicker
          kind={kind}
          value={purpose}
          onChange={(purpose) => setValue({ ...value, purpose })}
        />
      </Section>
      {steps.length ? (
        <Section title={words.steps}>
          <View>
            {steps.map((step) => (
              <RemovableStep
                key={step.id}
                text={step.text}
                removed={removed.includes(step.id)}
                onChange={(off) =>
                  setValue({
                    ...value,
                    removed: off ? [...removed, step.id] : removed.filter((id) => id !== step.id),
                  })
                }
              />
            ))}
          </View>
        </Section>
      ) : null}
      <More label={roomWords.form.kind}>
        <KindPicker value={kind} onChange={(kind) => setValue({ ...value, kind })} />
      </More>
      {room.archived ? null : (
        <Button
          kind="quiet"
          icon="archive"
          label={roomWords.archive.button}
          onPress={() => setAsking(true)}
        />
      )}

      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={roomWords.archive.title}
        body={roomWords.archive.body}
        confirmLabel={roomWords.archive.confirm}
        cancelLabel={roomWords.archive.cancel}
        onConfirm={() => {
          setAsking(false);
          void commit(archiveRoom(store.getData(), room.id, true, now()));
          router.dismissTo("/rooms");
        }}
      />
    </Screen>
  );
}

/** Taken off the list only when the page is saved, so a slip can be put right. */
function RemovableStep({
  text,
  removed,
  onChange,
}: {
  text: string;
  removed: boolean;
  onChange: (removed: boolean) => void;
}) {
  const { color } = useTheme();
  return (
    <View style={[styles.step, { borderBottomColor: color.line }]}>
      <T tone={removed ? "inkQuiet" : "ink"} style={[styles.text, removed && styles.removed]}>
        {text}
      </T>
      <Tap
        onPress={() => onChange(!removed)}
        accessibilityLabel={
          removed ? roomWords.edit.keepStep(text) : roomWords.edit.removeStep(text)
        }
        style={styles.button}
      >
        <Icon name={removed ? "rotate-ccw" : "x"} color={color.inkSoft} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", alignItems: "center", gap: space.s, borderBottomWidth: 1 },
  text: { flex: 1, paddingVertical: space.m },
  removed: { textDecorationLine: "line-through" },
  button: { alignItems: "center", justifyContent: "center" },
});
