import { howItWent, sortOpen } from "@clearing/core";
import type { DateKey, HowItWent, Rating10, SortDraft } from "@clearing/core";
import { howItWentLine, placeName, sortFinish, sortNotes, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { Line, Lines, spoken, T, Tap, TickList, Written } from "@/components";
import { Spot } from "@/components/art";
import { Glass } from "@/components/art/glass";
import { Settle } from "@/components/motion";
import { store, useToday } from "@/data";
import { gap, space, useRoom, useTheme } from "@/theme";
import { HelpNotice } from "./help-notice";
import type { StepProps } from "./session";

const words = sortWords.done;

/** From the saved record, so the last screen can't say anything the notebook doesn't. */
export function finishOf(draft: SortDraft, today: DateKey) {
  const saved = store.getData().sorts[draft.id]!;
  // The record holds the end as the hardest moment when that was higher. The words can say so.
  return sortFinish({ ...saved, peak: draft.peak }, draft.piles, today, draft.tooMuch);
}

/**
 * The end. Whoever stopped because it was too much gets here in one press: the cup, a few kind
 * words, and a way home. What they were not asked is one row, for anyone who wants it.
 */
export function FinishStep({ draft, reward, move }: StepProps) {
  const { color } = useTheme();
  const today = useToday();
  const { body, offerHelp } = finishOf(draft, today);
  const went = howItWent(draft);
  const lines = [...body];
  const care = offerHelp ? lines.pop() : undefined;
  const line = went && howItWentLine(went);
  const rated = draft.trail.includes("after");
  const notes = sortNotes(draft);
  const offer = !rated ? "after" : notes.length ? null : "notes";
  const room = store.getData().rooms[draft.roomId ?? ""]?.name;
  return (
    <>
      {lines.map((text) => (
        <View key={text} style={styles.said}>
          {went && text === line ? <Glasses went={went} /> : null}
          <T>{text}</T>
        </View>
      ))}
      {care ? <HelpNotice>{care}</HelpNotice> : null}
      {reward ? (
        <View style={styles.reward}>
          <Spot name="spring" size={64} />
          <T tone="inkSoft" style={styles.rewardText}>
            {reward}
          </T>
        </View>
      ) : null}
      <View style={styles.extra}>
        {/* Too much, and nothing said since: the spot is kept, and there is nothing to decide. */}
        {placeName(draft, room) && (rated || !draft.tooMuch) ? (
          <TickList
            label={words.unfinished}
            options={[{ value: "more", label: words.unfinished, detail: words.unfinishedDetail }]}
            value={draft.unfinished ? ["more"] : []}
            onChange={(on) => move((d) => ({ ...d, unfinished: on.length > 0 }))}
          />
        ) : null}
        {notes.map(({ label, text }) => (
          <Tap
            key={label}
            onPress={() => move((d, at) => sortOpen(d, "notes", at))}
            accessibilityLabel={spoken(label, text)}
            style={[styles.note, { borderTopColor: color.line }]}
          >
            <T as="label" tone="inkSoft">
              {label}
            </T>
            <Written>{text}</Written>
          </Tap>
        ))}
        {offer ? (
          <Lines>
            <Line
              title={words.offer[offer].title}
              detail={words.offer[offer].detail}
              icon={offer === "after" ? "message-circle" : "edit-2"}
              onPress={() => move((d, at) => sortOpen(d, offer, at))}
            />
          </Lines>
        ) : null}
      </View>
    </>
  );
}

export const finishButtons = ({ leave }: StepProps) => ({
  next: { label: words.button, onPress: leave },
});

/** The guess, the hardest moment and the end, side by side in the glasses they were given in. */
function Glasses({ went: { predicted, peak, end } }: { went: HowItWent }) {
  const { scale } = useRoom();
  const glasses: { label: string; level: Rating10 | null; seed: number }[] = [
    { label: words.guess, level: predicted, seed: 5 },
    { label: words.hardest, level: peak, seed: 3 },
    { label: words.now, level: end, seed: 8 },
  ];
  const width = Math.round(98 * Math.min(scale, 1.3));
  return (
    // The line under it says the same in words.
    <View style={styles.glasses} aria-hidden importantForAccessibility="no-hide-descendants">
      {glasses.map(({ label, level, seed }) =>
        level === null ? null : (
          <View key={label} style={[styles.glass, { maxWidth: width }]}>
            <Glass level={level} height={72} seed={seed} />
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

/** The same for every session: it is the practice that is done, whatever was kept or let go. */
export const FinishArt = () => (
  <Settle>
    <Spot name="cup" size={140} trim />
  </Settle>
);

const styles = StyleSheet.create({
  said: { gap: space.l },
  glasses: { flexDirection: "row", gap: space.l, paddingTop: space.xs },
  glass: { flexShrink: 1, alignItems: "center", gap: 2 },
  extra: { gap: space.l, marginTop: space.s },
  /** What they wrote, as it is kept. A press goes back to it. */
  note: { gap: gap.under, borderTopWidth: 1, paddingTop: space.m },
  reward: { flexDirection: "row", alignItems: "center", gap: space.m },
  rewardText: { flex: 1 },
});
