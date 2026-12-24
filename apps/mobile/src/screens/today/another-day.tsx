import { pauseWords, waitingWords } from "@clearing/content/pause";
import { today as words } from "@clearing/content/today";
import { createMaybeBox, maybeDayFor, waitLonger } from "@clearing/core";
import type { TodayAction, WaitTime } from "@clearing/core";
import { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Button, Sheet } from "@/components";
import { useData, useToday } from "@/data";
import { BoxDay } from "@/screens/maybe/date-choice";
import { WaitDay } from "@/screens/pause/wait-day";
import type { OnAnswer } from "./answers";

/** What can come back on another day than tomorrow. What leaves has this in <LeavingAnswers>. */
export type CanWait = Pick<Extract<TodayAction, { kind: "waiting" | "maybe" }>, "kind" | "id">;

/** "Pick another day", beside "Not today": the days that fit, or any other. */
export function AnotherDay({
  action,
  onAnswer,
  style,
}: {
  action: CanWait;
  onAnswer: OnAnswer;
  style?: StyleProp<ViewStyle>;
}) {
  const data = useData();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState<WaitTime | null>(null);
  const [day, setDay] = useState(() => maybeDayFor(data, today));
  const { id } = action;
  const label = words.waiting.another;
  const box = data.maybeBoxes[id];
  const pause = data.pauses[id];
  const waits = action.kind === "waiting";

  const save = () => {
    setOpen(false);
    if (waits && time && pause) {
      const { waitUntil, waitFrom = null } = pause;
      return onAnswer({
        label,
        said: waitingWords.done.longer(time.waitUntil, time.waitFrom, today),
        rule: (d, at) => waitLonger(d, id, time, at),
        undo: (d, at) => waitLonger(d, id, { waitUntil: waitUntil ?? today, waitFrom }, at),
      });
    }
    if (!waits && box)
      onAnswer({
        label,
        said: words.maybe.moved(day, today),
        rule: (d, at) => createMaybeBox(d, { id, label: box.label, revisitOn: day }, at),
        undo: (d, at) => createMaybeBox(d, { id, label: box.label, revisitOn: box.revisitOn }, at),
      });
  };
  return (
    <>
      <Button kind="quiet" label={label} onPress={() => setOpen(true)} style={style} />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        buttons={
          <Button
            label={pauseWords.choice.save}
            needs={waits && !time && pauseWords.choice.missingDate}
            onPress={save}
          />
        }
      >
        {waits ? (
          <WaitDay
            place={pause?.placeSkipped ? null : (pause?.place ?? null)}
            value={time}
            onChange={setTime}
          />
        ) : (
          <BoxDay label={words.maybe.pick} value={day} onChange={setDay} />
        )}
      </Sheet>
    </>
  );
}
