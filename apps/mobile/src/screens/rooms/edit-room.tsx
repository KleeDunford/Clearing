import { roomWords } from "@clearing/content/rooms";
import { applyChanges, archiveRoom, editRoom, removeStep, stepsInOrder } from "@clearing/core";
import type { Change, Data, Room } from "@clearing/core";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { Button, Confirm, Field, Icon, More, Screen, T, Tap } from "@/components";
import { commit, store } from "@/data";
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
  const [name, setName] = useState(room.name);
  const [purpose, setPurpose] = useState(room.purpose);
  const [kind, setKind] = useState(room.kind);
  const [removed, setRemoved] = useState<string[]>([]);
  const [asking, setAsking] = useState<"leave" | "putAway" | null>(null);
  const changed =
    name !== room.name || purpose !== room.purpose || kind !== room.kind || removed.length > 0;
  const steps = stepsInOrder(room).filter((s) => s.doneAt === null);

  const back = () => (changed ? setAsking("leave") : leave());
  useEffect(() => {
    if (!changed) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setAsking("leave");
      return true;
    });
    return () => sub.remove();
  }, [changed]);

  const save = () => {
    const at = now();
    const rules: ((d: Data) => Change[])[] = [
      (d) => editRoom(d, room.id, { name, purpose, kind }, at),
      ...removed.map((id) => (d: Data) => removeStep(d, room.id, id, at)),
    ];
    const data = store.getData();
    const changes = rules.reduce<Change[]>(
      (done, rule) => [...done, ...rule(applyChanges(data, done))],
      [],
    );
    void commit(changes);
    leave();
  };

  return (
    <Screen
      title={words.title}
      back={back}
      footer={<Button label={words.save} disabled={!changed} onPress={save} />}
    >
      <Field
        label={roomWords.form.name.label}
        value={name}
        onChangeText={setName}
        placeholder={room.name}
        maxLength={60}
      />
      <T as="heading">{roomWords.form.purpose.title}</T>
      <PurposePicker kind={kind} value={purpose} onChange={setPurpose} />
      {steps.length ? (
        <View>
          <T as="heading">{words.steps}</T>
          {steps.map((step) => (
            <RemovableStep
              key={step.id}
              text={step.text}
              removed={removed.includes(step.id)}
              onChange={(off) =>
                setRemoved(off ? [...removed, step.id] : removed.filter((id) => id !== step.id))
              }
            />
          ))}
        </View>
      ) : null}
      <More label={roomWords.form.kind}>
        <KindPicker value={kind} onChange={setKind} />
      </More>
      {room.archived ? null : (
        <Button
          kind="quiet"
          icon="archive"
          label={roomWords.archive.button}
          onPress={() => setAsking("putAway")}
        />
      )}

      <Confirm
        open={asking === "leave"}
        onClose={() => setAsking(null)}
        title={roomWords.form.leave.title}
        body={roomWords.form.leave.body}
        confirmLabel={roomWords.form.leave.confirm}
        cancelLabel={roomWords.form.leave.cancel}
        onConfirm={() => {
          setAsking(null);
          leave();
        }}
      />
      <Confirm
        open={asking === "putAway"}
        onClose={() => setAsking(null)}
        title={roomWords.archive.title}
        body={roomWords.archive.body}
        confirmLabel={roomWords.archive.confirm}
        cancelLabel={roomWords.archive.cancel}
        onConfirm={() => {
          setAsking(null);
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
