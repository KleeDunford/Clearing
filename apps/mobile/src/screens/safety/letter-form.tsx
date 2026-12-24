import { letterWords } from "@clearing/content/safety";
import { answerSafety, isBetween, removeLetter, safetyOf, saveLetter } from "@clearing/core";
import type { Letter, LetterFrom, LetterSaid } from "@clearing/core";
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

/** Two questions on one page: who it is from, and whether there is a day in it. */
export function LetterQuestions({
  value: { from, has, day },
  onChange,
}: {
  value: LetterSaid;
  onChange: (said: Partial<LetterSaid>) => void;
}) {
  const today = useToday();
  return (
    <Groups>
      <Group label={words.from}>
        <ChoiceList
          label={words.from}
          options={FROM.map((value) => ({ value, label: words.who[value] }))}
          value={from}
          onChange={(from) => onChange({ from })}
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
          onChange={(has) => onChange({ has })}
        />
        {has === "yes" ? (
          <DayPicker
            label={words.pick}
            value={day}
            min={today}
            onChange={(day) => onChange({ day })}
          />
        ) : null}
      </Group>
    </Groups>
  );
}

/** Their letter, to put in or to change, or the calendar alone for a day to put in. */
export function LetterForm({
  letter,
  addDay,
  onSaved,
}: {
  letter: Letter | null;
  /** They came to put in a day, so that is all there is on the page. */
  addDay?: boolean;
  /** When this was opened to change a letter. A new one's own page takes the place of this. */
  onSaved?: () => void;
}) {
  const leave = useLeave("/safety");
  const { housing } = safetyOf(useData()).answers;
  const [said, change, draft] = useDraft<LetterSaid>(
    letter ? `letter:${letter.savedAt}` : "letter:new",
    {
      from: letter?.from ?? null,
      has: letter ? (letter.day || addDay ? "yes" : "no") : null,
      day: letter?.day ?? null,
    },
  );
  const [removing, setRemoving] = useState(false);
  const today = useToday();
  const dayOnly = !!letter && !!addDay;
  const { day } = said;
  const from = dayOnly ? letter.from : said.from;
  const has = dayOnly ? "yes" : said.has;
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
      title={
        !letter
          ? letterWords.title
          : !dayOnly
            ? letterWords.change
            : isBetween(letter)
              ? letterWords.newDay
              : letterWords.addDay
      }
      lede={dayOnly ? words.dayHelp : undefined}
      footer={
        <Button
          label={words.save}
          needs={(!from && words.needs) || (needsDay && words.needsDay)}
          onPress={keep}
        />
      }
    >
      <LeftHere draft={draft} />
      {dayOnly ? (
        <DayPicker
          label={words.pick}
          value={day}
          min={today}
          onChange={(day) => change((was) => ({ ...was, has: "yes", day }))}
        />
      ) : (
        <LetterQuestions value={said} onChange={(more) => change((was) => ({ ...was, ...more }))} />
      )}
      {dayOnly ? null : letter ? (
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
