import { history } from "@clearing/content/history";
import { notebookWords } from "@clearing/content/notebook";
import { reflect } from "@clearing/content/reflect";
import { changeWords, wordsOfDay } from "@clearing/core";
import type { DateKey, SortNotes, WordsOfDay } from "@clearing/core";
import { useState } from "react";
import { Field, say, TickList } from "@/components";
import { store, useDraft, useToday } from "@/data";
import { FormPage } from "@/screens/notebook/form-page";
import { now } from "@/services/clock";
import { dateName } from "./when";

const words = history.day;
const KEEP = [{ value: "keep", label: reflect.thought.keep }] as const;

export const wordsDraft = (date: DateKey) => `day:${date}`;

/**
 * Their own words of one day, to change, however long ago it was. What came in and went out isn't
 * here: on a day that has closed it stays the way it was. In the order of the day's page.
 */
export function ChangeWords({ date, onLeave }: { date: DateKey; onLeave: () => void }) {
  const today = useToday();
  const [before] = useState(() => wordsOfDay(store.getData(), date));
  const [thought] = useState(() => store.getData().reflections[date]?.question ?? words.thought);
  const [value, setValue, draft] = useDraft<WordsOfDay>(wordsDraft(date), before);
  const setNote = (id: string, which: keyof SortNotes, text: string) => {
    const note = { hardest: "", easier: "", ...value.notes[id], [which]: text };
    setValue({ ...value, notes: { ...value.notes, [id]: note } });
  };
  const save = () => {
    void draft.save(changeWords(store.getData(), date, value, now()));
    say(notebookWords.saved);
    onLeave();
  };
  return (
    <FormPage
      title={history.edit}
      help={dateName(date, today)}
      saveLabel={notebookWords.save}
      draft={draft}
      onSave={save}
      onLeave={onLeave}
    >
      {before.learned ? (
        <Field
          multiline
          label={history.wrote}
          value={value.learned}
          onChangeText={(learned) => setValue({ ...value, learned })}
        />
      ) : null}
      {Object.entries(before.notes).flatMap(([id, said]) =>
        (["hardest", "easier"] as const).map((which) =>
          said[which] ? (
            <Field
              key={`${id}:${which}`}
              multiline
              label={words[which]}
              value={value.notes[id]?.[which] ?? ""}
              onChangeText={(text) => setNote(id, which, text)}
            />
          ) : null,
        ),
      )}
      {before.reframe ? (
        <>
          <Field
            multiline
            label={thought}
            value={value.reframe}
            onChangeText={(reframe) => setValue({ ...value, reframe })}
          />
          {value.reframe.trim() ? (
            <TickList
              label={thought}
              options={KEEP}
              value={value.keepThought ? ["keep"] : []}
              onChange={(kept) => setValue({ ...value, keepThought: kept.length > 0 })}
            />
          ) : null}
        </>
      ) : null}
    </FormPage>
  );
}
