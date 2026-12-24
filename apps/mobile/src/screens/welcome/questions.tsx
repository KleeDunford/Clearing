/**
 * One hope, one room, and one question about safety. Whoever has a letter is asked about that, and
 * whoever comes for somebody else is asked whether they live together. Each can be skipped.
 */
import { onramp } from "@clearing/content/onramp";
import { roomWords } from "@clearing/content/rooms";
import { letterWords } from "@clearing/content/safety";
import { wordsFor } from "@clearing/content/supporter";
import { canContinue } from "@clearing/core";
import type { LetterSaid, RoomKind, SafetyAnswer } from "@clearing/core";
import { ChoiceList, Field, PickOrWrite } from "@/components";
import { KindPicker } from "@/screens/rooms/kind-picker";
import { LetterQuestions } from "@/screens/safety/letter-form";
import { Drawing } from "./drawing";
import type { Step } from "./step";
import { Thanks } from "./thanks";

export const together: Step = ({ draft, change, next, skip }) => {
  const words = wordsFor(false).today.liveTogether;
  return {
    title: words.title,
    help: words.detail,
    children: (
      <ChoiceList
        label={words.title}
        options={[
          { value: "yes", label: words.yes },
          { value: "no", label: words.no },
        ]}
        value={draft.together ?? null}
        onChange={(together) => change({ together })}
      />
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && onramp.needs },
    skip,
  };
};

export const hope: Step = ({ draft, change, next, skip }) => {
  const words = onramp.hope;
  const ready = [...words.options, words.letter];
  // Their own words stay in the list while they try one of ours.
  const { own } = draft;
  const say = (text: string) => {
    const hasLetter = text === words.letter;
    if (ready.includes(text))
      return change({
        values: hasLetter ? [] : [text],
        why: "",
        own: draft.why.trim() || own,
        hasLetter,
      });
    change({ values: [], why: text, hasLetter, ...(text === own ? { own: undefined } : null) });
  };
  return {
    title: words.title,
    help: words.help,
    children: (
      <PickOrWrite
        label={words.title}
        ideas={own ? [...ready, own] : ready}
        own={{ ...words.own, maxLength: 400 }}
        value={draft.hasLetter ? words.letter : (draft.values[0] ?? draft.why)}
        onChange={say}
      />
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};

const NO_LETTER: LetterSaid = { from: null, has: null, day: null };

/** The two questions of the letter's own page. Then the way out, which comes first for anybody. */
export const letter: Step = ({ draft, change, next, skip }) => {
  const said = draft.letter ?? NO_LETTER;
  const { needs, needsDay } = letterWords.ask;
  return {
    title: letterWords.name,
    help: letterWords.first,
    children: (
      <LetterQuestions value={said} onChange={(more) => change({ letter: { ...said, ...more } })} />
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && (said.from ? needsDay : needs) },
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
        <Thanks>
          {draft.safety === "problem" && (draft.hasLetter ? words.afterLetter : words.note)}
        </Thanks>
      </>
    ),
    next: { onPress: () => next(), needs: !canContinue(draft) && words.needs },
    skip,
  };
};
