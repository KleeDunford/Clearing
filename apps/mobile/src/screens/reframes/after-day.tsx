import { DAY_THOUGHTS, dayThoughtWords } from "@clearing/content/reframes";
import { addDays, closingFor, dayThoughts } from "@clearing/core";
import { useState } from "react";
import { Button, HelpLink, Screen } from "@/components";
import { StepSwap } from "@/components/motion";
import { store, useToday } from "@/data";
import { AppThought } from "./thought-page";

/** Enough for one evening, and no more than core moves on by each day: tomorrow opens on a new one. */
const MOST = 3;

/**
 * /reframes?from=reflect. After the look-back: one kind thought about the day, at once, and another
 * for whoever wants it. It asks nothing, and it is never about a thing.
 */
export function AfterDay({ onDone }: { onDone: () => void }) {
  const today = useToday();
  // Dealt once, so the order holds while they read.
  const [{ thoughts, hard }] = useState(() => {
    const data = store.getData();
    // Written after midnight, a look-back is still about the evening before.
    const day = data.reflections[today] ? today : addDays(today, -1);
    const looked = data.reflections[day];
    return {
      thoughts: dayThoughts(DAY_THOUGHTS, data, looked ? day : today).slice(0, MOST),
      hard: !!looked && closingFor(looked) === "hard",
    };
  });
  const [at, setAt] = useState(0);
  const { title, body } = thoughts[at]!;
  return (
    <Screen
      back={at ? () => setAt(at - 1) : onDone}
      step={`${at}`}
      footer={
        <>
          <Button label={dayThoughtWords.done} onPress={onDone} />
          {at < thoughts.length - 1 ? (
            <Button kind="quiet" label={dayThoughtWords.another} onPress={() => setAt(at + 1)} />
          ) : null}
        </>
      }
    >
      <StepSwap stepKey={at} question>
        <AppThought title={title} body={body} art="lamp" alone />
        {hard ? <HelpLink need="talk" /> : null}
      </StepSwap>
    </Screen>
  );
}
