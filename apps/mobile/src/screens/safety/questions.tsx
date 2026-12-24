import { safetyAnswers, safetyWords } from "@clearing/content/safety";
import { answerSafety, openLetter, SAFETY_ITEMS, safetyOf } from "@clearing/core";
import type { SafetyItem } from "@clearing/core";
import { useState } from "react";
import { ChoiceList, Flow, More, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { useLeave } from "../rooms/leave";

/**
 * One question at a time. Each answer is saved as it is tapped, so leaving loses nothing and the
 * next visit starts from what was said before. Leaving always leads to the list.
 */
export function SafetyQuestions({ which }: { which: "all" | "rest" | SafetyItem }) {
  const leave = useLeave("/safety");
  const { answers } = safetyOf(useData());
  const [items] = useState((): readonly SafetyItem[] => {
    if (which !== "all" && which !== "rest") return [which];
    const data = store.getData();
    // Nobody is asked whether there is a letter while one is open.
    const all = SAFETY_ITEMS.filter((item) => item !== "housing" || !openLetter(data));
    return which === "all" ? all : all.filter((item) => !safetyOf(data).answers[item]);
  });
  const [at, setAt] = useState(0);
  const item = items[at] ?? SAFETY_ITEMS[0]!;
  const words = safetyWords.items[item];
  const answer = answers[item] ?? null;
  const last = at >= items.length - 1;

  const end = items.length === 1 ? safetyWords.save : safetyWords.finish;
  const go = () => (last ? leave() : setAt(at + 1));

  return (
    <Flow
      step={item}
      progress={{ at: at + 1, of: Math.max(items.length, 1) }}
      bar={items.length > 1}
      title={words.question}
      help={words.help}
      onBack={at > 0 ? () => setAt(at - 1) : undefined}
      onClose={leave}
      next={{
        label: last ? end : undefined,
        onPress: go,
        needs: !answer && (items.length > 1 ? safetyWords.needs : safetyWords.needsOne),
      }}
      // One question that they opened themselves: the X is the way out of it.
      skip={items.length > 1 ? go : undefined}
    >
      <ChoiceList
        label={words.question}
        options={safetyAnswers(item)}
        value={answer}
        onChange={(next) => commit(answerSafety(store.getData(), item, next, now()))}
      />
      <More label={safetyWords.whyTitle}>
        <T tone="inkSoft">{words.why}</T>
      </More>
    </Flow>
  );
}
