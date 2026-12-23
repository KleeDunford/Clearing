import { roomWords } from "@clearing/content/rooms";
import { activeRooms, addRoom, makeId } from "@clearing/core";
import type { RoomKind } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, Confirm, Field, Flow } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { CheckList, CheckRow } from "./check-row";
import { KindPicker } from "./kind-picker";
import { useLeave, useNoSwipeBack } from "./leave";
import { PurposePicker } from "./purpose-picker";
import { useSteadyTap } from "./steady-tap";

type Step = "kind" | "name" | "purpose" | "steps";

/** Adds a room: what kind, what for, and one small step to begin with. */
export function NewRoom() {
  const router = useRouter();
  const leave = useLeave("/rooms");
  const { steady } = useSteadyTap();
  const words = roomWords.form;
  // Made once, so a double tap on Save can't add the room twice.
  const [id] = useState(() => makeId(now(), randomUUID()));
  const [step, setStep] = useState<Step>("kind");
  const [kind, setKind] = useState<RoomKind | null>(null);
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  useNoSwipeBack(kind !== null);

  // A name is asked for only when the kind of room doesn't tell this one apart.
  const usual = kind ? roomWords.kinds[kind].name : "";
  const taken = activeRooms(store.getData()).some((r) => r.name === usual);
  const flow: Step[] =
    kind === "other" || taken ? ["kind", "name", "purpose", "steps"] : ["kind", "purpose", "steps"];
  const at = flow.indexOf(step);
  const goTo = (by: 1 | -1) => setStep(flow[at + by]!);

  const pickKind = (next: RoomKind) => {
    if (next === kind) return;
    // What was picked for a kitchen says nothing about a bedroom. Words typed in stay.
    const ideas = kind ? roomWords.kinds[kind].purposes : [];
    if (ideas.includes(purpose)) setPurpose("");
    // The first step for every kind of room is one that makes it safer.
    setPicked(roomWords.kinds[next].steps.slice(0, 1).map((s) => s.text));
    setKind(next);
  };

  const save = () => {
    if (!kind) return;
    const steps = roomWords.kinds[kind].steps.filter((s) => picked.includes(s.text));
    void commit(
      addRoom(store.getData(), { id, kind, name: name.trim() || usual, purpose, steps }, now()),
    );
    router.replace(`/room/${id}`);
  };

  const shared = {
    step,
    progress: (at + 1) / flow.length,
    onBack: at > 0 ? () => goTo(-1) : undefined,
    onClose: () => (kind ? setLeaving(true) : leave()),
  };
  const next = (answered: boolean) => (
    <Button
      kind={answered ? "primary" : "secondary"}
      label={answered ? words.next : words.skip}
      onPress={() => steady(() => goTo(1))}
    />
  );
  const confirm = (
    <Confirm
      open={leaving}
      onClose={() => setLeaving(false)}
      title={words.leave.title}
      body={words.leave.body}
      confirmLabel={words.leave.confirm}
      cancelLabel={words.leave.cancel}
      onConfirm={() => {
        setLeaving(false);
        leave();
      }}
    />
  );

  if (!kind || step === "kind")
    return (
      <Flow
        {...shared}
        title={words.kind}
        footer={
          <Button label={words.next} disabled={!kind} onPress={() => steady(() => goTo(1))} />
        }
      >
        <KindPicker value={kind} onChange={pickKind} />
        {confirm}
      </Flow>
    );
  if (step === "name")
    return (
      <Flow
        {...shared}
        title={words.name.label}
        help={words.name.help}
        footer={next(!!name.trim())}
      >
        <Field
          label={words.name.field}
          value={name}
          onChangeText={setName}
          placeholder={words.name.placeholder}
          onSubmitEditing={() => goTo(1)}
          maxLength={60}
        />
        {confirm}
      </Flow>
    );
  if (step === "purpose")
    return (
      <Flow
        {...shared}
        title={words.purpose.title}
        help={words.purpose.help}
        footer={next(!!purpose.trim())}
      >
        <PurposePicker kind={kind} value={purpose} onChange={setPurpose} />
        {confirm}
      </Flow>
    );
  const ideas = roomWords.kinds[kind].steps;
  return (
    <Flow
      {...shared}
      title={words.steps.title}
      help={words.steps.help}
      footer={<Button label={words.save} onPress={() => steady(save)} />}
    >
      <View>
        <CheckList label={words.steps.title}>
          {ideas.map(({ text }, i) => (
            <CheckRow
              key={text}
              on={picked.includes(text)}
              label={text}
              last={i === ideas.length - 1}
              onChange={(on) =>
                setPicked(on ? [...picked, text] : picked.filter((t) => t !== text))
              }
            />
          ))}
        </CheckList>
      </View>
      {confirm}
    </Flow>
  );
}
