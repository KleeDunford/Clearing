/** One hope, one room, and one question about safety. Each can be skipped. */
import { onramp } from "@clearing/content/onramp";
import { roomWords } from "@clearing/content/rooms";
import { canContinue } from "@clearing/core";
import type { RoomKind, SafetyAnswer } from "@clearing/core";
import { ChoiceList, Field, PickOrWrite } from "@/components";
import { KindPicker } from "@/screens/rooms/kind-picker";
import { Drawing } from "./drawing";
import type { Step } from "./step";
import { Thanks } from "./thanks";

export const hope: Step = ({ draft, change, next, skip }) => {
  const words = onramp.hope;
  // Their own words stay in the list while they try one of ours.
  const { own } = draft;
  const say = (text: string) =>
    words.options.includes(text)
      ? change({ values: [text], why: "", own: draft.why.trim() || own })
      : change({ values: [], why: text, ...(text === own ? { own: undefined } : null) });
  return {
    title: words.title,
    children: (
      <PickOrWrite
        label={words.title}
        ideas={own ? [...words.options, own] : words.options}
        own={{ ...words.own, maxLength: 400 }}
        value={draft.values[0] ?? draft.why}
        onChange={say}
      />
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};

export const room: Step = ({ draft, change, next, skip }) => {
  const words = onramp.room;
  const picked = draft.room;
  const unnamed = roomWords.kinds.other.name;
  const pick = (kind: RoomKind) =>
    change({ room: { kind, name: roomWords.kinds[kind].name, purpose: "" } });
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

export const safety: Step = ({ draft, change, next, skip }) => {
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
          onChange={(value) => change({ safety: value })}
          label={words.title}
        />
        <Thanks>{draft.safety === "problem" && words.note}</Thanks>
      </>
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};
