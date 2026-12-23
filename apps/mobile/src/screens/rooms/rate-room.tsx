import { rewardLine } from "@clearing/content/glade";
import { roomWords } from "@clearing/content/rooms";
import {
  applyChanges,
  journalDateFor,
  rateRoom,
  ratingsOf,
  rewardSummary,
  ROOM_USES,
  roomChange,
} from "@clearing/core";
import type { Room, RoomChange, RoomUse } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, ChoiceList, Field, Flow, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { ROOM_ART } from "./drawings";
import { useLeave, useNoSwipeBack } from "./leave";
import { useSteadyTap } from "./steady-tap";

interface Saved {
  use: RoomUse;
  change: RoomChange;
  /** What it brought in the clearing. Empty on most days. */
  reward: string;
}

/** One question, then what it means. A worse day gets the same drawing and the same light. */
export function RateRoom({ room, fromRoom }: { room: Room; fromRoom: boolean }) {
  const router = useRouter();
  const leave = useLeave(`/room/${room.id}`);
  const { steady } = useSteadyTap();
  const words = roomWords.rate;
  // Today's answer can still be changed, so it is shown. An older one could sway this one.
  const [today] = useState(() =>
    ratingsOf(store.getData(), room.id).find((r) => r.journalDate === journalDateFor(now())),
  );
  const [use, setUse] = useState<RoomUse | null>(today?.use ?? null);
  const [note, setNote] = useState(today?.note ?? "");
  const [saved, setSaved] = useState<Saved | null>(null);
  // The note is kept by the buttons here.
  useNoSwipeBack(saved !== null);

  const save = () => {
    if (!use) return;
    const data = store.getData();
    const changes = rateRoom(data, room.id, use, note, now());
    const after = applyChanges(data, changes);
    void commit(changes);
    setSaved({
      use,
      change: roomChange(after, room.id) ?? "first",
      reward: rewardLine(rewardSummary(data, after)),
    });
  };
  const keepNote = () => {
    if (saved) void commit(rateRoom(store.getData(), room.id, saved.use, note, now()));
  };
  const then = (go: () => void) => () => {
    keepNote();
    go();
  };

  if (!saved)
    return (
      <Flow
        step="rate"
        progress={0.5}
        title={words.question}
        help={words.about(room.name, room.purpose)}
        onClose={leave}
        footer={<Button label={words.button} disabled={!use} onPress={() => steady(save)} />}
      >
        <ChoiceList
          label={words.question}
          options={ROOM_USES.map((value) => ({ value, label: words.levels[value] }))}
          value={use}
          onChange={setUse}
        />
      </Flow>
    );

  const { title, body } = words.saved[saved.change];
  return (
    <Flow
      step="saved"
      progress={1}
      title={title}
      help={body}
      onBack={then(() => setSaved(null))}
      onClose={then(leave)}
      footer={
        <>
          <Button label={words.done} onPress={() => steady(then(leave))} />
          {/* From the room itself, "done" already leads to its steps. */}
          {fromRoom ? null : (
            <Button
              kind="quiet"
              label={words.pickStep}
              onPress={then(() => router.replace(`/room/${room.id}`))}
            />
          )}
        </>
      }
    >
      <Settle>
        <Spot name={ROOM_ART[room.kind]} size={112} />
      </Settle>
      {saved.reward ? (
        <>
          <T>{saved.reward}</T>
          <Button
            kind="secondary"
            label={words.clearing}
            onPress={then(() => router.replace("/glade"))}
          />
        </>
      ) : null}
      {saved.change === "better" || saved.change === "harder" ? (
        <Field
          label={words.note.label}
          help={words.note.help}
          value={note}
          onChangeText={setNote}
          onBlur={keepNote}
          multiline
        />
      ) : null}
    </Flow>
  );
}
