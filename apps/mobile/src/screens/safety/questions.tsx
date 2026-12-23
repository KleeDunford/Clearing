import { safetyWords } from "@clearing/content/safety";
import { answerSafety, SAFETY_ITEMS, safetyOf } from "@clearing/core";
import type { SafetyAnswer, SafetyItem } from "@clearing/core";
import { useState } from "react";
import { Button, ChoiceList, Flow, HelpLink, More, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { useLeave } from "../rooms/leave";
import { useSteadyTap } from "../rooms/steady-tap";

/**
 * One question at a time. Each answer is saved as it is tapped, so leaving loses nothing and the
 * next visit starts from what was said before. Leaving always leads to the list.
 */
export function SafetyQuestions({ which }: { which: "all" | "rest" | SafetyItem }) {
  const leave = useLeave("/safety");
  const { steady } = useSteadyTap();
  const { answers } = safetyOf(useData());
  const [items] = useState(() =>
    which === "all"
      ? SAFETY_ITEMS
      : which === "rest"
        ? SAFETY_ITEMS.filter((item) => !safetyOf(store.getData()).answers[item])
        : [which],
  );
  const [at, setAt] = useState(0);
  const item = items[at] ?? SAFETY_ITEMS[0]!;
  const words = safetyWords.items[item];
  const answer = answers[item] ?? null;
  const last = at >= items.length - 1;

  const options: { value: SafetyAnswer; label: string }[] = [
    { value: "ok", label: safetyWords.answers.ok },
    { value: "problem", label: safetyWords.answers.problem },
    { value: "unsure", label: safetyWords.answers.unsure },
    ...(words.none ? [{ value: "na" as const, label: words.none }] : []),
  ];
  const end = items.length === 1 ? safetyWords.done : safetyWords.finish;
  const label = !answer ? safetyWords.skip : last ? end : safetyWords.next;

  return (
    <Flow
      step={item}
      progress={(at + 1) / Math.max(items.length, 1)}
      title={words.question}
      help={words.help}
      onBack={at > 0 ? () => setAt(at - 1) : undefined}
      onClose={leave}
      footer={
        <Button
          label={label}
          kind={answer ? "primary" : "secondary"}
          onPress={() => steady(() => (last ? leave() : setAt(at + 1)))}
        />
      }
    >
      <ChoiceList
        label={words.question}
        options={options}
        value={answer}
        onChange={(next) => commit(answerSafety(store.getData(), item, next, now()))}
      />
      {answer === "problem" || answer === "unsure" ? (
        <T tone="inkSoft" accessibilityLiveRegion="polite">
          {safetyWords.noted}
        </T>
      ) : null}
      <More label={safetyWords.whyTitle}>
        <T tone="inkSoft">{words.why}</T>
      </More>
      <HelpLink />
    </Flow>
  );
}
