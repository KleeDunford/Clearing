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
import { Button, ChoiceList, Field, Flow, Line, Lines, More, say, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { commit, store, useData, useKept, useToday } from "@/data";
import { useDrawing } from "@/theme";
import { now } from "@/services/clock";
import { useDay } from "./dates";
import { ROOM_ART } from "./drawings";
import { useLeave } from "./leave";

interface Saved {
  use: RoomUse;
  change: RoomChange;
  /** What it brought in the clearing. Empty on most days. */
  reward: string;
}

/**
 * One question. A room that got better or harder gets a page that says so, and a place to write what
 * made the difference. Otherwise there is nothing more to say than "Saved".
 */
export function RateRoom({ room, fromRoom }: { room: Room; fromRoom: boolean }) {
  const router = useRouter();
  const leave = useLeave(`/room/${room.id}`);
  const words = roomWords.rate;
  const { spot } = useDrawing();
  // Today's answer can still be changed, so it is shown. An older one could sway this one.
  const [today] = useState(() =>
    ratingsOf(store.getData(), room.id).find((r) => r.journalDate === journalDateFor(now())),
  );
  const [use, setUse] = useState<RoomUse | null>(today?.use ?? null);
  const [note, setNote] = useState(today?.note ?? "");
  const [saved, setSaved] = useState<Saved | null>(null);

  const save = () => {
    if (!use) return;
    const data = store.getData();
    const changes = rateRoom(data, room.id, use, note, now());
    const after = applyChanges(data, changes);
    void commit(changes);
    const change = roomChange(after, room.id) ?? "first";
    const reward = rewardLine(rewardSummary(data, after));
    if (reward || change === "better" || change === "harder")
      return setSaved({ use, change, reward });
    say(Object.values(words.saved[change]).join(". "));
    leave();
  };
  const keepNote = useKept(note, (words) => {
    if (saved) void commit(rateRoom(store.getData(), room.id, saved.use, words, now()));
  });
  const then = (go: () => void) => () => {
    keepNote();
    go();
  };

  if (!saved)
    return (
      <Flow
        step="rate"
        progress={{ at: 1, of: 2 }}
        bar={false}
        title={words.question}
        help={words.about(room.name, room.purpose)}
        onClose={leave}
        next={{ label: words.button, onPress: save, needs: !use && words.needs }}
      >
        <ChoiceList
          label={words.question}
          options={ROOM_USES.map((value) => ({ value, label: words.levels[value] }))}
          value={use}
          onChange={setUse}
        />
        <Before room={room} />
      </Flow>
    );

  const { title, body } = words.saved[saved.change];
  return (
    <Flow
      step="saved"
      progress={{ at: 2, of: 2 }}
      bar={false}
      title={title}
      help={body}
      onBack={then(() => setSaved(null))}
      onClose={then(leave)}
      next={{ label: words.done, onPress: then(leave) }}
      // From the room itself, "done" already leads to its steps.
      skip={
        fromRoom
          ? undefined
          : {
              label: words.pickStep,
              onPress: then(() => router.replace(`/room/${room.id}`)),
            }
      }
    >
      <Settle>
        <Spot name={ROOM_ART[room.kind]} size={spot} />
      </Settle>
      {saved.reward ? (
        <>
          <T>{saved.reward}</T>
          <Button
            kind="secondary"
            label={words.woods}
            onPress={then(() => router.dismissTo("/glade"))}
          />
        </>
      ) : null}
      {saved.change === "better" || saved.change === "harder" ? (
        <Field label={words.note} value={note} onChangeText={setNote} multiline />
      ) : null}
    </Flow>
  );
}

/** What they answered on other days, newest first and folded away: seen first, it could sway this one. */
function Before({ room }: { room: Room }) {
  const today = useToday();
  const day = useDay();
  const before = ratingsOf(useData(), room.id)
    .filter((r) => r.journalDate !== today)
    .reverse();
  if (!before.length) return null;
  const { before: label, levels } = roomWords.rate;
  return (
    <More label={label}>
      <Lines label={label}>
        {before.map((r) => (
          <Line
            key={r.id}
            quiet
            title={levels[r.use]}
            detail={[day(r.journalDate), r.note.trim() && `“${r.note.trim()}”`]
              .filter(Boolean)
              .join("\n")}
          />
        ))}
      </Lines>
    </More>
  );
}
