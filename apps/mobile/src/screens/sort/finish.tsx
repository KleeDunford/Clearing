import type { DateKey, SortDraft } from "@clearing/core";
import { gapLine, sortFinish, sortFinishDone, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { Button, HelpLink, Notice, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { store, useToday } from "@/data";
import { space, useTheme } from "@/theme";
import { Gap } from "./gap";
import { gapOf } from "./notes";
import type { StepProps } from "./session";

/** From the saved record, so the last screen can't say anything the notebook doesn't. */
export function finishOf(draft: SortDraft, today: DateKey) {
  const saved = store.getData().sorts[draft.id]!;
  return sortFinish(saved, draft.piles, today);
}

export function FinishStep({ draft, reward }: StepProps) {
  const { color } = useTheme();
  const today = useToday();
  const { body, offerHelp } = finishOf(draft, today);
  const gap = gapOf(draft);
  // Whoever came through the notes has seen the gap. For anyone else, this is where it is.
  const showGap = !draft.trail.includes("notes");
  const lines = body.filter((line) => !gap || line !== gapLine(gap));
  const care = offerHelp ? lines.pop() : undefined;
  const [opening, ...rest] = lines;
  return (
    <View style={styles.step}>
      <T>{opening}</T>
      {gap && showGap ? <Gap gap={gap} /> : null}
      {rest.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {care ? (
        <Notice kind="help">
          <T>{care}</T>
          <HelpLink label={sortWords.after.helpLink} />
        </Notice>
      ) : null}
      {reward ? (
        <View style={[styles.reward, { borderTopColor: color.line }]}>
          <Spot name="spring" size={72} />
          <T tone="inkSoft" style={styles.rewardText}>
            {reward}
          </T>
        </View>
      ) : null}
    </View>
  );
}

export function FinishFooter({ leave }: StepProps) {
  return <Button label={sortFinishDone} onPress={leave} />;
}

/** The same for every session: it is the practice that is done, whatever was kept or let go. */
export const FinishArt = () => (
  <Settle>
    <Spot name="cup" size={140} />
  </Settle>
);

const styles = StyleSheet.create({
  step: { gap: space.l },
  reward: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.l,
    borderTopWidth: 1,
    paddingTop: space.l,
    marginTop: space.s,
  },
  rewardText: { flex: 1 },
});
