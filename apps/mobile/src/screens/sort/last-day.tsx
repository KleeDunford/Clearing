import { sayLastDay, stillLeaving } from "@clearing/core";
import type { DateKey, LeavingRef } from "@clearing/core";
import { leavingWords } from "@clearing/content/sort";
import { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Button, DayPicker, Sheet } from "@/components";
import { commit, store, useData, useToday } from "@/data";
import { now } from "@/services/clock";

const words = leavingWords.lastDay;

/**
 * The last day something can go back to the store, added or put right when the plan is there already:
 * in one press, and a month to pick it in. Nothing where it doesn't go back.
 */
export function LastDay({ of, style }: { of: LeavingRef; style?: StyleProp<ViewStyle> }) {
  const today = useToday();
  const it = stillLeaving(useData()).find(({ from, id }) => from === of.from && id === of.id);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<DateKey | null>(null);
  if (it?.plan.way !== "return") return null;
  const { backBy = null } = it.plan;
  const save = (day: DateKey | null) => {
    setOpen(false);
    void commit(sayLastDay(store.getData(), of, day, now()));
  };
  return (
    <>
      <Button
        kind="quiet"
        label={backBy ? words.change : words.add}
        onPress={() => {
          // One that has gone by can't be picked again.
          setPicked(backBy && backBy >= today ? backBy : null);
          setOpen(true);
        }}
        style={style}
      />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={words.title}
        buttons={
          <>
            <Button
              label={words.save}
              needs={!picked && words.missing}
              onPress={() => save(picked)}
            />
            {backBy ? (
              <Button kind="quiet" label={words.remove} onPress={() => save(null)} />
            ) : null}
          </>
        }
      >
        <DayPicker label={words.title} min={today} value={picked} onChange={setPicked} />
      </Sheet>
    </>
  );
}
