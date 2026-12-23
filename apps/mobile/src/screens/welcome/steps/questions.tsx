/** The two short lists of questions, one question to a screen. */
import { onramp } from "@clearing/content/onramp";
import { FIRST_SAFETY_ITEMS, MAY_BE_MISSING, STICKING_POINTS } from "@clearing/core";
import type { HowOften, SafetyAnswer } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { ChoiceList, HelpLink, Notice, T } from "@/components";
import { space } from "@/theme";
import { GoOn } from "../go-on";
import { Subject } from "../subject";
import type { Step } from "./view";

/** What these questions are about, and how many are left. */
function Count({ about, part, of }: { about: string; part: number; of: number }) {
  return (
    <View style={styles.count}>
      <Subject>{about}</Subject>
      <T as="small" tone="inkSoft">
        {onramp.sticking.progress(part + 1, of)}
      </T>
    </View>
  );
}

const howOften = (Object.keys(onramp.sticking.answers) as HowOften[]).map((value) => ({
  value,
  label: onramp.sticking.answers[value],
}));

export const sticking: Step = ({ draft, part, answer, next, skip }) => {
  const words = onramp.sticking;
  const point = STICKING_POINTS[part]!;
  const answered = Object.keys(draft.sticking).length;
  return {
    above: <Count about={words.title} part={part} of={STICKING_POINTS.length} />,
    title: words.questions[point],
    help: part === 0 ? words.body : undefined,
    body: (
      <ChoiceList
        options={howOften}
        value={draft.sticking[point] ?? null}
        // Their own order was made from other answers, so new ones start a new order.
        onChange={(value) =>
          answer({ sticking: { ...draft.sticking, [point]: value }, order: null })
        }
        label={words.questions[point]}
      />
    ),
    footer: (
      <GoOn
        ready={point in draft.sticking}
        onNext={next}
        onSkip={skip}
        skipLabel={words.skip(answered)}
      />
    ),
  };
};

export const safety: Step = ({ draft, part, change, answer, next, skip }) => {
  const words = onramp.safety;
  const item = FIRST_SAFETY_ITEMS[part]!;
  const given = draft.safety[item] ?? null;
  const options = (Object.keys(words.answers) as SafetyAnswer[])
    .filter((value) => value !== "na" || MAY_BE_MISSING.includes(item))
    .map((value) => ({ value, label: words.answers[value] }));
  const firstNo = FIRST_SAFETY_ITEMS.find((i) => draft.safety[i] === "problem");
  return {
    above: <Count about={words.title} part={part} of={FIRST_SAFETY_ITEMS.length} />,
    title: words.questions[item],
    help: part === 0 ? words.body : undefined,
    body: (
      <>
        <ChoiceList
          options={options}
          value={given}
          onChange={(value) => {
            const patch = { safety: { ...draft.safety, [item]: value }, order: null };
            // The first "No" is met with a word of thanks, so it waits for them to go on.
            const thanks = value === "problem" && (!firstNo || firstNo === item);
            if (thanks) change(patch);
            else answer(patch);
          }}
          label={words.questions[item]}
        />
        {firstNo === item && (
          <View accessibilityLiveRegion="polite">
            <Notice kind="good" icon="heart">
              {words.note}
            </Notice>
          </View>
        )}
        <HelpLink label={words.help} />
      </>
    ),
    footer: (
      <GoOn
        ready={given !== null}
        onNext={next}
        onSkip={skip}
        skipLabel={onramp.sticking.skip(Object.keys(draft.safety).length)}
      />
    ),
  };
};

const styles = StyleSheet.create({
  count: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: space.l,
  },
});
