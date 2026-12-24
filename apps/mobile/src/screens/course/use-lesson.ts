import type { CourseDay } from "@clearing/content/course";
import { finishDay, roomInFocus, saveCard } from "@clearing/core";
import type { LessonAnswers } from "@clearing/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { opening } from "./answers";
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
      ...opening(data, day),
    };
  });
  const [index, setIndex] = useState(opened.index);
  const [answers, setAnswers] = useState(opened.answers);
  const [told, setTold] = useState(opened.told);
  const [finished, setFinished] = useState(false);

  // Only what they touched is saved. A box that came filled in and was left alone changes nothing.
  const touched = useRef<LessonAnswers>({});
  const changed = useRef(new Set<string>());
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
    const change = (id: string, value: Answer) => {
      changed.current.add(id);
      touched.current = { ...touched.current, [id]: value };
      setAnswers((all) => ({ ...all, [id]: value }));
    };
    /**
     * What a room is for belongs to that room. Once they start with another one, the question is
     * about that: what they've said it is for, or an empty box.
     */
    const askAbout = (purpose: string) => {
      for (const block of day.cards.flatMap((card) => card.blocks)) {
        if (block.type !== "write" || block.savesTo !== "room.purpose") continue;
        const { id } = block;
        changed.current.delete(id);
        setAnswers((all) => ({ ...all, [id]: purpose }));
        setTold(
          (all) => new Set(purpose ? [...all, id] : [...all].filter((other) => other !== id)),
        );
      }
    };
    return {
      /** A tap: saved at once. */
      answer(id: string, value: Answer) {
        const before = roomInFocus(store.getData())?.id;
        change(id, value);
        save();
        const room = roomInFocus(store.getData());
        if (room?.id !== before) askAbout(room?.purpose ?? "");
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
        // What they changed is their answer from here on, and no longer what the app knew.
        setTold((all) => new Set([...all].filter((id) => !changed.current.has(id))));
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

  return { index, answers, told, finished, rereading: opened.rereading, ...actions };
}
