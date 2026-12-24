/** The two-minute try: pick a thing and guess, decide and say how it feels, and see both glasses. */
import { onramp } from "@clearing/content/onramp";
import { canContinue, firstTryResult } from "@clearing/core";
import type { FirstTry } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Chips, Group, RatingTen, T, useReveal } from "@/components";
import { Enter } from "@/components/motion";
import { now } from "@/services/clock";
import { gap } from "@/theme";
import { Jars } from "./jars";
import type { Step } from "./step";

const fresh = (): FirstTry => ({
  thing: onramp.tryThing.unnamed,
  predicted: null,
  decision: null,
  end: null,
  startedAt: now(),
  endedAt: null,
});

export const tryThing: Step = ({ draft, change, next, skip }) => {
  const words = onramp.tryThing;
  const mine = draft.firstTry ?? fresh();
  return {
    // No drawing: the glass, and how to fill it, have to be in sight.
    title: words.title,
    help: words.body,
    children: (
      <Group label={words.question}>
        <RatingTen
          {...onramp.discomfort}
          value={mine.predicted}
          onChange={(predicted) => change({ firstTry: { ...mine, predicted } })}
          label={words.question}
        />
      </Group>
    ),
    next: {
      onPress: () => next({ firstTry: { ...mine, startedAt: now() } }),
      needs: !canContinue(draft) && words.needs,
    },
    skip: { label: words.skip, onPress: skip },
  };
};

const DECISIONS = (["keep", "letGo", "maybe"] as const).map((value) => ({
  value,
  label: onramp.tryDecide.options[value],
}));

export const tryDecide: Step = ({ draft, change, next, skip }) => {
  const words = onramp.tryDecide;
  const mine = draft.firstTry!;
  return {
    title: words.title,
    help: words.body,
    children: (
      <>
        <Chips
          single
          options={DECISIONS}
          value={mine.decision ? [mine.decision] : []}
          // Tapping the one that is picked leaves it picked: the question under it stays.
          onChange={([decision = mine.decision]) =>
            change({ firstTry: { ...mine, decision, endedAt: now() } })
          }
          label={words.title}
        />
        <HowNow
          open={mine.decision !== null}
          value={mine.end}
          onChange={(end) => change({ firstTry: { ...mine, end } })}
        />
      </>
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};

/** Comes up once they have decided, and into sight if it lands under the buttons. */
function HowNow({
  open,
  value,
  onChange,
}: {
  open: boolean;
  value: FirstTry["end"];
  onChange: (value: NonNullable<FirstTry["end"]>) => void;
}) {
  const { question } = onramp.tryDecide;
  const wrap = useReveal(open);
  return (
    <View ref={wrap} style={styles.now}>
      {open && (
        <Enter>
          <Group label={question}>
            <RatingTen {...onramp.discomfort} value={value} onChange={onChange} label={question} />
          </Group>
        </Enter>
      )}
    </View>
  );
}

export const tryResult: Step = ({ draft, next }) => {
  const { predicted, end, decision } = draft.firstTry ?? {};
  // Whoever wasn't sure yet hasn't decided, however it felt.
  const how = decision === "maybe" ? "unsure" : (firstTryResult(draft) ?? "same");
  const words = onramp.tryResult[how];
  return {
    title: words.title,
    children: (
      <>
        <Jars guess={predicted ?? 0} end={end ?? 0} />
        {words.text ? (
          <Enter index={5}>
            <T center>{words.text}</T>
          </Enter>
        ) : null}
      </>
    ),
    next: { onPress: () => next() },
  };
};

const styles = StyleSheet.create({ now: { paddingTop: gap.under } });
