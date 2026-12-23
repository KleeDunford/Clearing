import { lessonWords } from "@clearing/content/learn";
import { whenItComesIn } from "@clearing/core";
import type { Data, DateKey, Place } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Chips, T, TickList, useReveal, useSay } from "@/components";
import { Enter } from "@/components/motion";
import { useData, useToday } from "@/data";
import { gap } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { MaybeFixed } from "./maybe-fixed";
import { Question } from "./reading";
import { RoomPick } from "./room-pick";

type PickBlock = Block<"pick">;

/** Short answers sit beside each other. Sentences get a line each. */
export const asPills = (block: PickBlock) =>
  block.options.every((o) => o.label.length <= 26 && (block.many || !o.reply));

export interface PickProps {
  block: PickBlock;
  value: Answer | undefined;
  /** The app knew the answer when the lesson was opened. */
  told: boolean;
  onChange: (value: Answer) => void;
}

export function Pick(props: PickProps) {
  const { block, value, told, onChange } = props;
  const data = useData();
  const today = useToday();
  const [before] = useState(value);
  if (block.savesTo === "profile.firstRoom") return <RoomPick {...props} />;
  // What they said another day is only shown. An answer they give now is answered.
  const said = told && value === before ? undefined : replyTo(block, value, data, today);
  const one = asText(value);
  const safety =
    block.savesTo === "safety.paths" || block.savesTo === "safety.alarms" ? block.savesTo : null;
  return (
    <View style={styles.wrap}>
      <Question>{(told && block.again) || block.question}</Question>
      {block.many ? (
        <Many block={block} picked={asList(value)} onChange={onChange} />
      ) : asPills(block) ? (
        <Chips
          single
          options={block.options}
          value={one ? [one] : []}
          onChange={(next) => onChange(next[0] ?? "")}
          label={block.question}
        />
      ) : (
        <ChoiceList
          options={block.options.map(({ value, label }) => ({ value, label }))}
          value={one || null}
          onChange={onChange}
          label={block.question}
        />
      )}
      <Reply text={said} />
      {safety ? <MaybeFixed savesTo={safety} answer={one} /> : null}
    </View>
  );
}

function replyTo(block: PickBlock, value: Answer | undefined, data: Data, today: DateKey) {
  if (block.many) return asList(value).length ? block.reply : undefined;
  const picked = block.options.find((o) => o.value === asText(value));
  if (!picked) return undefined;
  if (block.tells !== "places") return picked.reply ?? block.reply;
  const guess = picked.value === "unsure" ? null : (picked.value as Place);
  const { place } = whenItComesIn(data, today);
  return lessonWords.told.places(guess, place.ready ? place.top : null);
}

/** Any that fit. One that stands alone, such as "Nothing", clears the others. */
function Many({
  block,
  picked,
  onChange,
}: {
  block: PickBlock;
  picked: string[];
  onChange: (value: string[]) => void;
}) {
  const alone = (v: string) => block.options.some((o) => o.value === v && o.alone);
  const change = (next: string[]) => {
    const added = next.length > picked.length ? next.at(-1)! : null;
    if (added === null) onChange(next);
    else onChange(alone(added) ? [added] : next.filter((v) => !alone(v)));
  };
  const Kind = asPills(block) ? Chips : TickList;
  return <Kind options={block.options} value={picked} onChange={change} label={block.question} />;
}

/** What is said back. It comes under the answers, so that none of them moves. */
function Reply({ text }: { text?: string }) {
  useSay(text);
  const reply = useReveal(!!text);
  if (!text) return null;
  return (
    <View ref={reply} style={styles.reply}>
      <Enter key={text}>
        <T>{text}</T>
      </Enter>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: gap.under },
  reply: { marginTop: gap.under },
});
