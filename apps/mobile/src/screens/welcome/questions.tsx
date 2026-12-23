/** One hope, one room, and one question about safety. Each can be skipped. */
import { onramp } from "@clearing/content/onramp";
import { roomWords } from "@clearing/content/rooms";
import { canContinue } from "@clearing/core";
import type { RoomKind, SafetyAnswer } from "@clearing/core";
import { ChoiceList, Field, HelpLink } from "@/components";
import { KindPicker } from "@/screens/rooms/kind-picker";
import { Drawing } from "./drawing";
import type { Step } from "./step";
import { Thanks } from "./thanks";

const HOPES = onramp.hope.options.map((label) => ({ value: label, label }));

export const hope: Step = ({ draft, change, next, skip }) => {
  const words = onramp.hope;
  return {
    title: words.title,
    help: words.body,
    children: (
      <>
        <ChoiceList
          options={HOPES}
          value={draft.values[0] ?? null}
          // Their own words and a picked sentence say the same thing, so one takes the other's place.
          onChange={(value) => change({ values: [value], why: "" })}
          label={words.title}
        />
        <Field
          {...words.own}
          value={draft.why}
          onChangeText={(why) => change({ why, values: why.trim() ? [] : draft.values })}
          multiline
          maxLength={400}
        />
      </>
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};

export const room: Step = ({ draft, change, answer, next, skip }) => {
  const words = onramp.room;
  const picked = draft.room;
  const unnamed = roomWords.kinds.other.name;
  const pick = (kind: RoomKind) => {
    const patch = { room: { kind, name: roomWords.kinds[kind].name, purpose: "" } };
    // Another room has a name to give first.
    if (kind === "other") change(patch);
    else answer(patch);
  };
  return {
    title: words.title,
    help: words.body,
    children: (
      <>
        <KindPicker value={picked?.kind ?? null} onChange={pick} />
        {picked?.kind === "other" && (
          <Field
            {...words.name}
            value={picked.name === unnamed ? "" : picked.name}
            onChangeText={(name) => change({ room: { ...picked, name: name || unnamed } })}
            maxLength={40}
            returnKeyType="next"
            onSubmitEditing={() => next()}
          />
        )}
      </>
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};

const ANSWERS = (["ok", "problem", "unsure"] as const satisfies readonly SafetyAnswer[]).map(
  (value) => ({ value, label: onramp.safety.answers[value] }),
);

export const safety: Step = ({ draft, change, answer, next, skip }) => {
  const words = onramp.safety;
  return {
    above: <Drawing name="hall" />,
    title: words.title,
    help: words.body,
    children: (
      <>
        <ChoiceList
          options={ANSWERS}
          value={draft.safety as (typeof ANSWERS)[number]["value"] | null}
          // A "no" is met with a word of thanks, so it waits for them to go on.
          onChange={(value) =>
            value === "problem" ? change({ safety: value }) : answer({ safety: value })
          }
          label={words.title}
        />
        <Thanks>{draft.safety === "problem" && words.note}</Thanks>
        <HelpLink label={words.help} />
      </>
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};
