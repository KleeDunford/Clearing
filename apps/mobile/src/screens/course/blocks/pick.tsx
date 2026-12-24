import { lessonWords } from "@clearing/content/learn";
import { placeMost } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Chips, T, TickList, useReveal, useSay } from "@/components";
import { Enter } from "@/components/motion";
import { useData, useToday } from "@/data";
import { gap } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { Question } from "./reading";
import { RoomPick } from "./room-pick";

type PickBlock = Block<"pick">;

/** Short answers sit beside each other. Sentences get a line each, and so do two lines of words. */
export const asPills = (block: PickBlock) =>
  block.options.every((o) => o.label.length <= 26 && !o.detail && (block.many || !o.reply));

export interface PickProps {
  block: PickBlock;
  value: Answer | undefined;
  /** The answer the app knew when the lesson was opened. */
  told: Answer | undefined;
  onChange: (value: Answer) => void;
}

export function Pick(props: PickProps) {
  const { block, value, told, onChange } = props;
  const data = useData();
  const today = useToday();
  const [before] = useState(value);
  if (block.savesTo === "profile.firstRoom") return <RoomPick {...props} />;
  // What they said another day is only shown. An answer they give now is answered.
  const given = value !== before;
  const known = told !== undefined;
  const said = known && !given ? undefined : replyTo(block, value, data, today);
  const again = known ? (block.last?.[asText(told)] ?? block.again) : undefined;
  const one = asText(value);
  return (
    <View style={styles.wrap}>
      <Question>{again ?? block.question}</Question>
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
      <Reply text={said} fresh={given} />
    </View>
  );
}

function replyTo(block: PickBlock, value: Answer | undefined, data: Data, today: DateKey) {
  if (block.many) return asList(value).length ? block.reply : undefined;
  const picked = block.options.find((o) => o.value === asText(value));
  if (!picked) return undefined;
  if (block.tells !== "places") return picked.reply ?? block.reply;
  return lessonWords.told.places(placeMost(data, today));
}

/** Any that fit. */
function Many({
  block,
  picked,
  onChange,
}: {
  block: PickBlock;
  picked: string[];
  onChange: (value: string[]) => void;
}) {
  const Kind = asPills(block) ? Chips : TickList;
  return <Kind options={block.options} value={picked} onChange={onChange} label={block.question} />;
}

/**
 * What is said back. It comes under the answers, so that none of them moves. It is there again when
 * they come back to the card, and is said aloud once: when they answer.
 */
function Reply({ text, fresh }: { text?: string; fresh: boolean }) {
  const said = fresh ? text : undefined;
  useSay(said);
  const reply = useReveal(!!said);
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
