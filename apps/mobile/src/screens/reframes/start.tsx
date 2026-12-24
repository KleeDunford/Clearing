import { kitWords } from "@clearing/content/kit";
import { beliefOptions, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import type { Belief } from "@clearing/core";
import { Button, ChoiceList, Line, Lines, Screen, Section, Sections } from "@/components";

/** What makes it hard, or that they aren't sure. */
export type Reason = Belief | "notSure";

/** Opened in the middle of a hard moment: what makes it hard, in one tap, and then on. */
export function Start({
  reason,
  onReason,
  onNext,
  onSides,
  onAll,
  onBack,
}: {
  reason: Reason | null;
  onReason: (reason: Reason) => void;
  onNext: () => void;
  onSides: () => void;
  onAll: () => void;
  onBack: () => void;
}) {
  const options = [
    ...beliefOptions("stuck"),
    { value: "notSure" as const, ...reframeWords.notSure },
  ];
  return (
    <Screen
      title={reframeWords.title}
      lede={reframeWords.lede}
      back={onBack}
      sheet
      footer={<Button label={kitWords.next} onPress={onNext} />}
    >
      <Sections>
        <Section title={reframeWords.filterLabel}>
          <ChoiceList<Reason>
            label={reframeWords.filterLabel}
            options={options}
            value={reason}
            onChange={onReason}
          />
        </Section>
        <Lines>
          <Line
            spot="scales"
            title={twoSidesWords.title}
            detail={twoSidesWords.detail}
            onPress={onSides}
          />
          <Line spot="page" title={reframeWords.showAll} onPress={onAll} />
        </Lines>
      </Sections>
    </Screen>
  );
}
