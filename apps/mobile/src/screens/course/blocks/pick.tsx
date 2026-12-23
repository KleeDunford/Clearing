import { useEffect, useRef } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View } from "react-native";
import { ChoiceList, Chips, T } from "@/components";
import { Enter } from "@/components/motion";
import { space } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { Question } from "./reading";

type PickBlock = Block<"pick">;

/** Short answers can sit beside each other. Longer ones need a line each. */
const short = (block: PickBlock) => block.options.every((o) => o.label.length <= 26);

interface PickProps {
  block: PickBlock;
  value: Answer | undefined;
  onChange: (value: Answer) => void;
}

export function Pick(props: PickProps) {
  const { block, value } = props;
  const answered = block.many ? asList(value).length > 0 : asText(value) !== "";
  const chips = block.many || (short(block) && !block.options.some((o) => o.reply));
  return (
    <View style={styles.wrap}>
      <Question>{block.question}</Question>
      {chips ? <Side {...props} /> : <Rows {...props} />}
      {chips && <Reply text={answered ? block.reply : undefined} />}
    </View>
  );
}

/** Answers side by side. With one to pick, tapping it again takes it back. */
function Side({ block, value, onChange }: PickProps) {
  const label = block.question;
  if (!block.many) {
    const one = asText(value);
    const change = (next: string[]) => onChange(next[0] ?? "");
    return (
      <Chips
        single
        options={block.options}
        value={one ? [one] : []}
        onChange={change}
        label={label}
      />
    );
  }
  const picked = asList(value);
  const alone = (v: string) => block.options.some((o) => o.value === v && o.alone);
  const change = (next: string[]) => {
    const added = next.length > picked.length ? next.at(-1)! : null;
    if (added === null) onChange(next);
    else onChange(alone(added) ? [added] : next.filter((v) => !alone(v)));
  };
  return <Chips options={block.options} value={picked} onChange={change} label={label} />;
}

/** An answer to a line. The reply opens inside the one they chose, where they are looking. */
function Rows({ block, value, onChange }: PickProps) {
  const one = asText(value) || null;
  const options = block.options.map((o) => ({
    value: o.value,
    label: o.label,
    detail: o.value === one ? (o.reply ?? block.reply) : undefined,
  }));
  useAnnounce(options.find((o) => o.detail)?.detail);
  return (
    <View accessibilityLiveRegion="polite">
      <ChoiceList options={options} value={one} onChange={onChange} label={block.question} />
    </View>
  );
}

function Reply({ text }: { text?: string }) {
  useAnnounce(text);
  return (
    <View accessibilityLiveRegion="polite">
      {text ? (
        <Enter>
          <T>{text}</T>
        </Enter>
      ) : null}
    </View>
  );
}

/** iPhones have no live regions, so what appears in one is read out this way. */
function useAnnounce(text: string | undefined) {
  const heard = useRef(text);
  useEffect(() => {
    if (Platform.OS === "ios" && text && text !== heard.current)
      AccessibilityInfo.announceForAccessibility(text);
    heard.current = text;
  }, [text]);
}

const styles = StyleSheet.create({ wrap: { gap: space.m } });
