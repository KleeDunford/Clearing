/** What they'd like, which room, and how things come in. */
import { onramp } from "@clearing/content/onramp";
import { toOptions } from "@clearing/content/pause";
import { canContinue } from "@clearing/core";
import type { OnrampDraft, RoomKind } from "@clearing/core";
import { Chips, Field } from "@/components";
import { GoOn } from "../go-on";
import { Subject } from "../subject";
import { Ticks } from "../ticks";
import type { Step } from "./view";

const asOptions = (sentences: readonly string[]) =>
  sentences.map((label) => ({ value: label, label }));

export const wishes: Step = ({ draft, change, next, skip }) => {
  const words = onramp.wishes;
  return {
    title: words.title,
    help: words.body,
    body: (
      <>
        <Ticks
          options={asOptions(words.options)}
          value={draft.values}
          onChange={(values) => change({ values })}
          label={words.title}
        />
        <Field
          {...words.why}
          value={draft.why}
          onChangeText={(why) => change({ why })}
          multiline
          maxLength={400}
        />
      </>
    ),
    footer: <GoOn ready={canContinue(draft)} onNext={next} onSkip={skip} />,
  };
};

const KINDS = (Object.keys(onramp.room.kinds) as RoomKind[]).map((value) => ({
  value,
  label: onramp.room.kinds[value],
}));

export const room: Step = (o) => (o.part === 0 ? whichRoom(o) : whatFor(o));

const whichRoom: Step = ({ draft, change, next, skip }) => {
  const words = onramp.room;
  const picked = draft.room;
  // A purpose belongs to its kind of room, so another kind starts without one.
  const pick = (kind: RoomKind | undefined) =>
    change({ room: kind ? { kind, name: words.kinds[kind], purpose: "" } : null });
  const own = picked?.kind === "other";
  return {
    title: words.title,
    help: words.body,
    body: (
      <>
        <Chips
          single
          options={KINDS}
          value={picked ? [picked.kind] : []}
          onChange={([kind]) => pick(kind)}
          label={words.title}
        />
        {own && (
          <Field
            {...words.name}
            value={picked.name === words.kinds.other ? "" : picked.name}
            onChangeText={(name) =>
              change({ room: { ...picked, name: name || words.kinds.other } })
            }
            maxLength={40}
            returnKeyType="next"
            onSubmitEditing={() => next()}
          />
        )}
      </>
    ),
    footer: <GoOn ready={canContinue(draft)} onNext={next} onSkip={skip} />,
  };
};

const whatFor: Step = ({ draft, change, next }) => {
  const words = onramp.room;
  const chosen = draft.room!;
  const ideas = words.purposes[chosen.kind];
  const set = (purpose: string): Partial<OnrampDraft> => ({ room: { ...chosen, purpose } });
  const own = ideas.includes(chosen.purpose) ? "" : chosen.purpose;
  return {
    above: <Subject>{chosen.name}</Subject>,
    title: words.purposeTitle,
    body: (
      <>
        <Ticks
          single
          options={asOptions(ideas)}
          value={[chosen.purpose]}
          onChange={([purpose = ""]) => change(set(purpose))}
          label={words.purposeTitle}
        />
        <Field
          {...words.own}
          value={own}
          onChangeText={(text) => change(set(text))}
          maxLength={80}
          returnKeyType="next"
          onSubmitEditing={() => next()}
        />
      </>
    ),
    footer: (
      <GoOn ready={chosen.purpose.trim() !== ""} onNext={next} onSkip={() => next(set(""))} />
    ),
  };
};

export const comesIn: Step = ({ draft, change, next, skip }) => {
  const words = onramp.comesIn;
  return {
    title: words.title,
    help: words.body,
    body: (
      <Ticks
        options={toOptions(words.options)}
        value={draft.acquires}
        onChange={(acquires) => change({ acquires })}
        label={words.title}
      />
    ),
    footer: <GoOn ready={canContinue(draft)} onNext={next} onSkip={skip} />,
  };
};
