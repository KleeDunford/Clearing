import { toOptions } from "@clearing/content/pause";
import { reflect } from "@clearing/content/reflect";
import { beliefsIntroduced, guessAndEnd, isQuiet } from "@clearing/core";
import type { Feeling } from "@clearing/core";
import { useState } from "react";
import { Chips, Group, Groups, HelpLink, T, TickList } from "@/components";
import { useData } from "@/data";
import type { LookBack } from "../use-look-back";

const words = reflect.felt;
const FEELINGS = (Object.keys(words.feelings) as Feeling[]).map((value) => ({
  value,
  label: words.feelings[value],
}));

/**
 * How the day felt. The other question is about practice, so it only comes up on a day that had
 * some: most evenings this is one row of words.
 */
export function FeltStep({ draft, edit }: LookBack) {
  const data = useData();
  const rated = guessAndEnd(data, draft);
  const practiced = draft.pauseIds.length + draft.sortIds.length + draft.urgesRidden > 0;
  const askWhy = beliefsIntroduced(data) && (practiced || !isQuiet(draft));
  /** Ticks that were there before they pressed any: the page says where those came from. */
  const [filled] = useState(draft.beliefs.length > 0 && !data.reflections[draft.id]);
  return (
    <Groups>
      <Chips
        label={words.body}
        options={FEELINGS}
        value={draft.feelings}
        onChange={(feelings) => edit({ feelings })}
      />
      {(askWhy || draft.beliefs.length > 0) && (
        <Group label={words.reasons.title} help={filled ? words.reasons.filled : undefined}>
          <TickList
            label={words.reasons.title}
            options={toOptions(words.reasons.options)}
            value={draft.beliefs}
            onChange={(beliefs) => edit({ beliefs })}
          />
        </Group>
      )}
      {rated && <T>{words.guess(rated.guess, rated.end)}</T>}
      <HelpLink />
    </Groups>
  );
}
