import { beliefLabels, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import { toOptions } from "@clearing/content/pause";
import type { Belief } from "@clearing/core";
import { Button, HelpLink, Line, Lines, Screen, Section, Sections } from "@/components";
import { beliefArt } from "./thought-page";

/** Opened in the middle of a hard moment: one tap on what makes it hard, or on not being sure. */
export function Start({
  onPick,
  onSides,
  onAll,
  onBack,
}: {
  /** Null for someone who isn't sure. */
  onPick: (belief: Belief | null) => void;
  onSides: () => void;
  onAll: () => void;
  onBack: () => void;
}) {
  const { notSure } = reframeWords;
  return (
    <Screen title={reframeWords.title} lede={reframeWords.lede} back={onBack}>
      <Sections>
        <Section title={reframeWords.filterLabel}>
          <Lines>
            {toOptions(beliefLabels).map(({ value, label, detail }) => (
              <Line
                key={value}
                spot={beliefArt[value]}
                title={label}
                detail={detail}
                onPress={() => onPick(value)}
              />
            ))}
            <Line
              spot="cup"
              title={notSure.label}
              detail={notSure.detail}
              onPress={() => onPick(null)}
            />
          </Lines>
        </Section>
        <Lines>
          <Line
            spot="scales"
            title={twoSidesWords.title}
            detail={twoSidesWords.detail}
            onPress={onSides}
          />
        </Lines>
      </Sections>
      <Button kind="quiet" label={reframeWords.showAll} onPress={onAll} />
      <HelpLink />
    </Screen>
  );
}
