import { kitWords } from "@clearing/content/kit";
import { lengthLabels, pauseWords, toOptions, waitingWords } from "@clearing/content/pause";
import { pauseNext, waitingList } from "@clearing/core";
import type { PauseAnswer, PauseDraft, PauseLength } from "@clearing/core";
import { useRouter } from "expo-router";
import { Line, Lines, Screen, Section, Sections, Tick } from "@/components";
import type { SpotName } from "@/components/art";
import { useData, useToday } from "@/data";

export type LongPause = Exclude<PauseLength, "quick">;

export const lengthArt: Record<LongPause, SpotName> = { full: "scales", trip: "door" };

/** What a half-finished one is called: the thing in it, or which kind it is. */
export const nameOfDraft = ({ item, length }: PauseDraft): string =>
  item.trim() ? `“${item.trim()}”` : length === "quick" ? "" : lengthLabels[length].label;

/** The first page asks where it would live, and one tap answers. The longer ways are under that. */
export function Start({
  draft,
  kept,
  onAnswer,
  onCarryOn,
  onLong,
  onBack,
}: {
  draft: PauseDraft;
  /** One of the longer ones, left half-way. */
  kept: PauseDraft | null;
  onAnswer: (draft: PauseDraft) => void;
  onCarryOn: (draft: PauseDraft) => void;
  onLong: (length: LongPause) => void;
  onBack: () => void;
}) {
  const router = useRouter();
  const waiting = waitingList(useData(), useToday()).length > 0;
  const { start, spot } = pauseWords;
  const answer = (whereLive: PauseAnswer) =>
    onAnswer(pauseNext({ ...draft, answers: { ...draft.answers, whereLive } }));
  return (
    <Screen
      title={start.title}
      lede={start.lede}
      back={onBack}
      action={{
        icon: "life-buoy",
        label: kitWords.help,
        onPress: () => router.push("/help"),
      }}
    >
      <Sections>
        <Section title={spot.title} note={spot.help}>
          <Lines label={spot.choiceLabel}>
            {toOptions(spot.choices).map(({ value, label }) => (
              <Line
                key={value}
                title={label}
                // They came back to this page: the answer they gave.
                end={draft.answers.whereLive === value ? <Tick /> : undefined}
                onPress={() => answer(value)}
              />
            ))}
          </Lines>
        </Section>
        <Section title={start.moreTitle}>
          <Lines>
            {kept ? (
              <Line
                spot="notebook"
                title={start.carryOn}
                detail={nameOfDraft(kept)}
                onPress={() => onCarryOn(kept)}
              />
            ) : null}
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
                spot="calendar"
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
