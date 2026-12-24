import { letterWords } from "@clearing/content/safety";
import { answerSafety, removeLetter, safetyOf, saveLetter } from "@clearing/core";
import type { DateKey, Letter, LetterFrom } from "@clearing/core";
import { useState } from "react";
import {
  Button,
  ChoiceList,
  Confirm,
  DayPicker,
  Group,
  Groups,
  LeftHere,
  Screen,
} from "@/components";
import { store, useData, useDraft, useToday } from "@/data";
import { now } from "@/services/clock";
import { useLeave } from "../rooms/leave";
import { save } from "./step-card";

const words = letterWords.ask;
const FROM: LetterFrom[] = ["landlord", "city", "court", "unsure"];

interface Draft {
  from: LetterFrom | null;
  /** Whether there is a day in it. */
  has: "yes" | "no" | null;
  day: DateKey | null;
}

/** Two questions on one page: who it is from, and whether there is a day in it. */
export function LetterForm({
  letter,
  addDay,
  onSaved,
}: {
  letter: Letter | null;
  /** They came to put in a day, so the calendar is there. */
  addDay?: boolean;
  /** When this was opened to change a letter. A new one's own page takes the place of this. */
  onSaved?: () => void;
}) {
  const today = useToday();
  const leave = useLeave("/safety");
  const { housing } = safetyOf(useData()).answers;
  const [{ from, has, day }, change, draft] = useDraft<Draft>(
    letter ? `letter:${letter.savedAt}` : "letter:new",
    {
      from: letter?.from ?? null,
      has: letter ? (letter.day || addDay ? "yes" : "no") : null,
      day: letter?.day ?? null,
    },
  );
  const [removing, setRemoving] = useState(false);
  const needsDay = has === "yes" && !day;
  const keep = () => {
    if (!from) return;
    const answers = { from, day: has === "yes" ? day : null };
    void draft.save(saveLetter(store.getData(), answers, now()));
    onSaved?.();
  };

  return (
    <Screen
      back
      backTo="/safety"
      title={letter ? letterWords.change : letterWords.title}
      footer={
        <Button
          label={words.save}
          needs={(!from && words.needs) || (needsDay && words.needsDay)}
          onPress={keep}
        />
      }
    >
      <LeftHere draft={draft} />
      <Groups>
        <Group label={words.from}>
          <ChoiceList
            label={words.from}
            options={FROM.map((value) => ({ value, label: words.who[value] }))}
            value={from}
            onChange={(from) => change((was) => ({ ...was, from }))}
          />
        </Group>
        <Group label={words.day} help={words.dayHelp}>
          <ChoiceList
            label={words.day}
            options={[
              { value: "yes", label: words.yes },
              { value: "no", label: words.no },
            ]}
            value={has}
            onChange={(has) => change((was) => ({ ...was, has }))}
          />
          {has === "yes" ? (
            <DayPicker
              label={words.pick}
              value={day}
              min={today}
              onChange={(day) => change((was) => ({ ...was, day }))}
            />
          ) : null}
        </Group>
      </Groups>
      {letter ? (
        <Button kind="quiet" label={letterWords.remove} onPress={() => setRemoving(true)} />
      ) : housing === "problem" || housing === "unsure" ? (
        <Button
          kind="quiet"
          label={words.none}
          onPress={() => {
            save((d, at) => answerSafety(d, "housing", "ok", at));
            leave();
          }}
        />
      ) : null}
      <Confirm
        open={removing}
        onClose={() => setRemoving(false)}
        title={letterWords.removeSure.title}
        body={letterWords.removeSure.body}
        confirmLabel={letterWords.removeSure.yes}
        cancelLabel={letterWords.removeSure.no}
        danger
        onConfirm={() => {
          setRemoving(false);
          void draft.save(removeLetter(store.getData(), now()));
          leave();
        }}
      />
    </Screen>
  );
}
