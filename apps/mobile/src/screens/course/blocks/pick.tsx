import { StyleSheet, View } from "react-native";
import { ChoiceList, Chips, T, useReveal } from "@/components";
import { Enter } from "@/components/motion";
import { space } from "@/theme";
import { asList, asText } from "../answers";
import type { Answer, Block } from "../answers";
import { useAnnounce } from "../use-announce";
import { Question } from "./reading";

type PickBlock = Block<"pick">;

/** Short answers sit beside each other. Long ones, and those with a reply, get a row each. */
export const inRows = (block: PickBlock) =>
  !block.many && block.options.some((o) => o.reply || o.label.length > 26);

interface PickProps {
  block: PickBlock;
  value: Answer | undefined;
  onChange: (value: Answer) => void;
}

export function Pick(props: PickProps) {
  const { block, value } = props;
  const answered = block.many ? asList(value).length > 0 : asText(value) !== "";
  const rows = inRows(block);
  return (
    <View style={styles.wrap}>
      <Question>{block.question}</Question>
      {rows ? <Rows {...props} /> : <Side {...props} />}
      {!rows && <Reply text={answered ? block.reply : undefined} />}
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
  const reply = options.find((o) => o.detail)?.detail;
  useAnnounce(reply);
  // The whole list, so that a reply under the last line is in sight too.
  const list = useReveal(!!reply);
  return (
    <View ref={list} accessibilityLiveRegion="polite">
      <ChoiceList options={options} value={one} onChange={onChange} label={block.question} />
    </View>
  );
}

function Reply({ text }: { text?: string }) {
  useAnnounce(text);
  const reply = useReveal(!!text);
  return (
    <View ref={reply} accessibilityLiveRegion="polite">
      {text ? (
        <Enter>
          <T>{text}</T>
        </Enter>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: space.m } });
