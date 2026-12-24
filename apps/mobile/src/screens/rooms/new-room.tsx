import { roomWords } from "@clearing/content/rooms";
import { activeRooms, addRoom, makeId } from "@clearing/core";
import type { RoomKind } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Field, Flow, LeftHere } from "@/components";
import { store, useDraft } from "@/data";
import { now } from "@/services/clock";
import { KindPicker } from "./kind-picker";
import { useLeave } from "./leave";
import { PurposePicker } from "./purpose-picker";
import { StepIdeas } from "./step-ideas";

type Step = "kind" | "name" | "purpose" | "steps";
const NOTHING = {
  kind: null as RoomKind | null,
  name: "",
  purpose: "",
  picked: [] as readonly string[],
};

/** Adds a room: what kind, what for, and one small step to begin with. */
export function NewRoom() {
  const router = useRouter();
  const leave = useLeave("/rooms");
  const words = roomWords.form;
  // Made once, so a double tap on Save can't add the room twice.
  const [id] = useState(() => makeId(now(), randomUUID()));
  const [step, setStep] = useState<Step>("kind");
  const [value, setValue, draft] = useDraft("room:new", NOTHING);
  const { kind, name, purpose, picked } = value;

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
    setValue({
      name,
      kind: next,
      purpose: ideas.includes(purpose) ? "" : purpose,
      // The first step for every kind of room is one that makes it safer.
      picked: roomWords.kinds[next].steps.slice(0, 1).map((s) => s.text),
    });
  };

  const save = () => {
    if (!kind) return;
    const steps = roomWords.kinds[kind].steps.filter((s) => picked.includes(s.text));
    void draft.save(
      addRoom(store.getData(), { id, kind, name: name.trim() || usual, purpose, steps }, now()),
    );
    router.replace(`/room/${id}`);
  };

  const shared = {
    step,
    progress: { at: at + 1, of: flow.length },
    onBack: at > 0 ? () => goTo(-1) : undefined,
    onClose: leave,
  };
  if (!kind || step === "kind")
    return (
      <Flow
        {...shared}
        title={words.kind}
        next={{ onPress: () => goTo(1), needs: !kind && words.needs }}
      >
        <LeftHere draft={draft} />
        <KindPicker value={kind} onChange={pickKind} />
      </Flow>
    );
  if (step === "name")
    return (
      <Flow
        {...shared}
        title={words.name.label}
        help={words.name.help}
        next={{ onPress: () => goTo(1) }}
        skip={() => goTo(1)}
      >
        <Field
          label={words.name.field}
          value={name}
          onChangeText={(name) => setValue({ ...value, name })}
          placeholder={words.name.placeholder}
          onSubmitEditing={() => goTo(1)}
          maxLength={60}
        />
      </Flow>
    );
  if (step === "purpose")
    return (
      <Flow
        {...shared}
        title={words.purpose.title}
        help={words.purpose.help}
        next={{ onPress: () => goTo(1), needs: !purpose.trim() && words.purpose.needs }}
        skip={() => goTo(1)}
      >
        <PurposePicker
          kind={kind}
          value={purpose}
          onChange={(purpose) => setValue({ ...value, purpose })}
        />
      </Flow>
    );
  const ideas = roomWords.kinds[kind].steps;
  return (
    <Flow
      {...shared}
      title={words.steps.title}
      help={words.steps.help}
      next={{ label: words.save, onPress: save }}
    >
      <StepIdeas
        label={words.steps.title}
        steps={ideas.map((s) => s.text)}
        added={picked}
        onChange={(text, on) =>
          setValue({
            ...value,
            picked: on ? [...picked, text] : picked.filter((t) => t !== text),
          })
        }
      />
    </Flow>
  );
}
