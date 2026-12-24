import { howItWent, offersAnother, sortOpen } from "@clearing/core";
import type { DateKey, HowItWent, Rating10, SortDraft } from "@clearing/core";
import { howItWentLine, sortFinish, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, T } from "@/components";
import { Spot } from "@/components/art";
import { Glass } from "@/components/art/glass";
import { Settle } from "@/components/motion";
import { store, useToday } from "@/data";
import { now } from "@/services/clock";
import { space, useRoom } from "@/theme";
import { HelpNotice } from "./help-notice";
import type { StepProps } from "./session";

const words = sortWords.done;

/** From the saved record, so the last screen can't say anything the notebook doesn't. */
export function finishOf(draft: SortDraft, today: DateKey) {
  const data = store.getData();
  const saved = data.sorts[draft.id]!;
  const boxOn = data.maybeBoxes[saved.maybeBoxId ?? ""]?.revisitOn;
  // The record holds the end as the hardest moment when that was higher. The words can say so.
  return sortFinish({ ...saved, peak: draft.peak }, today, { rest: draft.tooMuch, boxOn });
}

/**
 * The end: the glasses they gave, and one line. Whoever stopped because it was too much gets here in
 * one press, and what they were not asked is one row, for anyone who wants it.
 */
export function FinishStep({ draft, move }: StepProps) {
  const { line, offerHelp } = finishOf(draft, useToday());
  const went = howItWent(draft);
  return (
    <>
      {went ? <Glasses went={went} /> : null}
      {offerHelp ? <HelpNotice>{line}</HelpNotice> : line ? <T>{line}</T> : null}
      {draft.trail.includes("piles") ? null : (
        <LinkRow
          boxed
          spot="bundle"
          title={words.piles.title}
          detail={words.piles.detail}
          onPress={() => move((d, at) => sortOpen(d, "piles", at))}
        />
      )}
    </>
  );
}

/**
 * Another one and stopping are as good as each other, so neither is the solid one. Late in the
 * evening, and after a hard one, there is only the way home.
 */
export const finishButtons = ({ draft, leave, another }: StepProps) =>
  offersAnother(draft, now())
    ? { footer: <Finishing onAnother={another} onStop={leave} /> }
    : { next: { label: words.button, onPress: leave } };

function Finishing({ onAnother, onStop }: { onAnother: () => void; onStop: () => void }) {
  const beside = useRoom().width >= 360;
  const fill = beside && styles.fill;
  return (
    <View style={beside ? styles.beside : styles.under}>
      <Button kind="secondary" label={words.another} onPress={onAnother} style={fill} />
      <Button kind="secondary" label={words.stop} onPress={onStop} style={fill} />
    </View>
  );
}

/** The guess, the hardest moment and the end, side by side in the glasses they were given in. */
function Glasses({ went }: { went: HowItWent }) {
  const { scale } = useRoom();
  const { predicted, peak, end } = went;
  const glasses: { label: string; level: Rating10 | null; seed: number }[] = [
    { label: words.guess, level: predicted, seed: 5 },
    { label: words.hardest, level: peak, seed: 3 },
    { label: words.now, level: end, seed: 8 },
  ];
  const width = Math.round(98 * Math.min(scale, 1.3));
  return (
    // Someone who listens gets the numbers in one sentence.
    <View role="img" accessibilityLabel={howItWentLine(went)} style={styles.glasses}>
      {glasses.map(({ label, level, seed }) =>
        level === null ? null : (
          <View key={label} style={[styles.glass, { maxWidth: width }]}>
            <Glass level={level} height={96} seed={seed} />
            <T as="strong" center>
              {level}
            </T>
            <T as="small" tone="inkSoft" center>
              {label}
            </T>
          </View>
        ),
      )}
    </View>
  );
}

/** Where they gave no glasses. The same for every session, whatever was kept or let go. */
export const FinishArt = ({ draft }: { draft: SortDraft }) =>
  howItWent(draft) ? null : (
    <Settle>
      <Spot name="cup" size={140} trim />
    </Settle>
  );

const styles = StyleSheet.create({
  glasses: { flexDirection: "row", gap: space.l, paddingVertical: space.s },
  glass: { flexShrink: 1, alignItems: "center", gap: 2 },
  under: { gap: space.s },
  beside: { flexDirection: "row", gap: space.s },
  fill: { flex: 1, paddingHorizontal: space.s },
});
