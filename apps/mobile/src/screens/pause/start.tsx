import { kitWords } from "@clearing/content/kit";
import {
  answerLabels,
  lengthLabels,
  pauseWords,
  toOptions,
  waitingWords,
} from "@clearing/content/pause";
import { pauseNext, waitingList } from "@clearing/core";
import type { PauseAnswer, PauseDraft, PauseLength, PauseQuestionId } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import {
  Button,
  ChoiceList,
  Group,
  Line,
  Lines,
  Screen,
  Section,
  Sections,
  T,
  useReveal,
} from "@/components";
import type { SpotName } from "@/components/art";
import { Enter } from "@/components/motion";
import { useData, useNow } from "@/data";
import { space } from "@/theme";

export type LongPause = Exclude<PauseLength, "quick">;

export const lengthArt: Record<LongPause, SpotName> = { full: "scales", trip: "emptyBag" };

/** What a half-finished one is called: the thing in it, or which kind it is. */
export const nameOfDraft = ({ item, length }: PauseDraft): string =>
  item.trim() ? `“${item.trim()}”` : length === "quick" ? "" : lengthLabels[length].label;

/**
 * The first page asks where it would live, and that is all somebody in a hurry is asked. It can
 * stay open. The longer ways are under it, and one of those left half-way is over it, by its name.
 */
export function Start({
  draft,
  kept,
  onDraft,
  onCarryOn,
  onLong,
  onBack,
}: {
  draft: PauseDraft;
  /** One of the longer ones, left half-way. */
  kept: PauseDraft | null;
  onDraft: (draft: PauseDraft) => void;
  onCarryOn: (draft: PauseDraft) => void;
  onLong: (length: LongPause) => void;
  onBack: () => void;
}) {
  const router = useRouter();
  const waiting = waitingList(useData(), useNow()).length > 0;
  const { start, spot } = pauseWords;
  const { whereLive, replacesLost } = draft.answers;
  const answer = (q: PauseQuestionId, said: PauseAnswer) =>
    onDraft({ ...draft, answers: { ...draft.answers, [q]: said } });
  const lost = useReveal(whereLive === "yes");
  return (
    <Screen
      title={start.title}
      lede={start.lede}
      back={onBack}
      sheet
      footer={
        <Button
          label={kept ? start.startAnother : kitWords.next}
          onPress={() => onDraft(pauseNext(draft))}
        />
      }
    >
      <Sections>
        {kept ? (
          <Lines>
            <Line
              spot="notebook"
              title={start.carryOn}
              detail={nameOfDraft(kept)}
              onPress={() => onCarryOn(kept)}
            />
          </Lines>
        ) : null}
        <Section title={kept ? start.another : spot.title} note={spot.help}>
          <ChoiceList
            label={spot.choiceLabel}
            options={toOptions(spot.choices)}
            value={whereLive ?? null}
            onChange={(said) => answer("whereLive", said)}
          />
          {/* In a home that was emptied there is a spot for everything. Then this is what matters. */}
          <View ref={lost}>
            {whereLive === "yes" ? (
              <Enter style={styles.lost}>
                <ReplacesLost
                  value={replacesLost}
                  onChange={(said) => answer("replacesLost", said)}
                />
              </Enter>
            ) : null}
          </View>
        </Section>
        <Section title={start.moreTitle}>
          <Lines>
            {toOptions(lengthLabels).map(({ value, label, detail }) => (
              <Line
                key={value}
                spot={lengthArt[value]}
                title={label}
                detail={detail}
                onPress={() => onLong(value)}
              />
            ))}
            {waiting ? (
              <Line
                spot="priceTag"
                title={waitingWords.title}
                onPress={() => router.push("/pause/waiting")}
              />
            ) : null}
          </Lines>
        </Section>
      </Sections>
    </Screen>
  );
}

const YES_OR_NO = toOptions(answerLabels).filter((o) => o.value !== "unsure");

/** Asked wherever there is an empty spot for it. */
export function ReplacesLost({
  value = null,
  onChange,
}: {
  value?: PauseAnswer | null;
  onChange: (said: PauseAnswer) => void;
}) {
  const { lost, lostSaid } = pauseWords.spot;
  return (
    <>
      <Group label={lost}>
        <ChoiceList label={lost} options={YES_OR_NO} value={value} onChange={onChange} />
      </Group>
      {value === "yes" ? <T>{lostSaid}</T> : null}
    </>
  );
}

const styles = StyleSheet.create({ lost: { gap: space.m, paddingTop: space.m } });
