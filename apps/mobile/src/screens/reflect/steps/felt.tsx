import { toOptions } from "@clearing/content/pause";
import { reflect } from "@clearing/content/reflect";
import { sortFeltLine } from "@clearing/content/sort";
import { beliefsIntroduced, closingFor, FEELINGS_AFTER_A_HARD_DAY, sortFelt } from "@clearing/core";
import type { Feeling, ReflectionDraft } from "@clearing/core";
import { useState } from "react";
import { Chips, Group, Groups, T, TickList } from "@/components";
import { useData } from "@/data";
import type { LookBack } from "../use-look-back";

const words = reflect.felt;
const USUAL = Object.keys(words.feelings) as Feeling[];
const isHard = ({ dayRating }: ReflectionDraft) => dayRating !== null && dayRating <= 2;

/** Whether they decided about anything themselves. What somebody else took was no decision. */
const decided = (day: ReflectionDraft) =>
  ["cameIn", "practice"].includes(closingFor({ ...day, dayRating: null, feelings: [] }));

/**
 * How they were. The other question is about deciding, so it only comes up on a day that had some,
 * and not after a hard one: then this is the last thing they are asked, and it is one row of words.
 */
export function FeltStep({ draft, edit }: LookBack) {
  const data = useData();
  // The order they come in stays while they pick.
  const [feelings] = useState(() => (isHard(draft) ? FEELINGS_AFTER_A_HARD_DAY : USUAL));
  const sort = sortFelt(data, draft);
  const askWhy =
    !isHard(draft) && (draft.beliefs.length > 0 || (beliefsIntroduced(data) && decided(draft)));
  /** Ticks that were there before they pressed any: the page says where those came from. */
  const [filled] = useState(draft.beliefs.length > 0 && !data.reflections[draft.id]);
  return (
    <Groups>
      <Chips
        label={words.body}
        options={feelings.map((value) => ({ value, label: words.feelings[value] }))}
        value={draft.feelings}
        onChange={(picked) => edit({ feelings: picked })}
      />
      {askWhy && (
        <Group label={words.reasons.title} help={filled ? words.reasons.filled : undefined}>
          <TickList
            label={words.reasons.title}
            options={toOptions(words.reasons.options)}
            value={draft.beliefs}
            onChange={(beliefs) => edit({ beliefs })}
          />
        </Group>
      )}
      {sort ? <T tone="inkSoft">{sortFeltLine(sort)}</T> : null}
    </Groups>
  );
}
