import type { CourseDay } from "@clearing/content/course";
import { finishDay, saveCard } from "@clearing/core";
import type { LessonAnswers } from "@clearing/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { openingAnswers } from "./answers";
import type { Answer } from "./answers";

/** Long enough not to save at every letter, short enough that nothing typed is lost. */
const PAUSE_IN_TYPING = 500;

/** Where someone is in a lesson, and what they've answered. Saved as they go. */
export function useLesson(day: CourseDay) {
  const [opened] = useState(() => {
    const data = store.getData();
    const progress = data.course[day.id];
    const rereading = Boolean(progress?.completedAt);
    return {
      rereading,
      // A finished lesson is read from the start.
      index: rereading ? 0 : Math.min(progress?.cardIndex ?? 0, day.cards.length - 1),
      answers: openingAnswers(data, day),
    };
  });
  const [index, setIndex] = useState(opened.index);
  const [answers, setAnswers] = useState(opened.answers);
  const [finished, setFinished] = useState(false);

  // Only what they touched is saved, so a box that came filled in never undoes a newer choice.
  const touched = useRef<LessonAnswers>({});
  const place = useRef(opened.index);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const actions = useMemo(() => {
    const keep = (given: LessonAnswers) => {
      const card = opened.rereading ? 0 : place.current;
      void commit(saveCard(store.getData(), day, card, given, now()));
    };
    const take = () => {
      clearTimeout(timer.current);
      const given = touched.current;
      touched.current = {};
      return given;
    };
    const save = () => {
      const given = take();
      if (Object.keys(given).length) keep(given);
    };
    /**
     * A box that came filled in from elsewhere is first saved as it came. Without that, clearing
     * it would look the same as skipping it, and the words would come back.
     */
    const started = new Set<string>();
    const start = (id: string) => {
      if (started.has(id)) return;
      started.add(id);
      const cameWith = opened.answers[id];
      const saved = store.getData().course[day.id]?.answers[id];
      if (cameWith !== undefined && JSON.stringify(cameWith) !== JSON.stringify(saved))
        keep({ [id]: cameWith });
    };
    const change = (id: string, value: Answer) => {
      start(id);
      touched.current = { ...touched.current, [id]: value };
      setAnswers((all) => ({ ...all, [id]: value }));
    };
    return {
      /** A tap: saved at once. */
      answer(id: string, value: Answer) {
        change(id, value);
        save();
      },
      /** Words being typed: saved when the typing stops. */
      type(id: string, value: Answer) {
        change(id, value);
        clearTimeout(timer.current);
        timer.current = setTimeout(save, PAUSE_IN_TYPING);
      },
      goTo(card: number) {
        place.current = card;
        setIndex(card);
        if (opened.rereading) save();
        else keep(take());
      },
      save,
      finish() {
        // Reading it again changes nothing, unless they gave a new answer.
        if (opened.rereading) return save();
        void commit(finishDay(store.getData(), day, take(), now()));
        setFinished(true);
      },
    };
  }, [day, opened]);

  // Leaving by any door keeps what was typed, and so does putting the phone down.
  useEffect(() => {
    const away = AppState.addEventListener("change", (state) => {
      if (state !== "active") actions.save();
    });
    return () => {
      away.remove();
      actions.save();
    };
  }, [actions]);

  return { index, answers, finished, rereading: opened.rereading, ...actions };
}
