import { reflect } from "@clearing/content/reflect";
import type { Feeling } from "@clearing/core";
import { Chips, Field, Group, Groups } from "@/components";
import { DayRating } from "../day-rating";
import type { LookBack } from "../use-look-back";

const words = reflect.family;
const feelings = Object.entries(reflect.felt.feelings).map(([value, label]) => ({
  value: value as Feeling,
  label,
}));

/** For somebody who is here for another person: how the day was, how they were, and a moment to keep. */
export function FamilyStep({ draft, edit }: LookBack) {
  return (
    <Groups>
      <Group label={words.day}>
        <DayRating
          label={words.day}
          value={draft.dayRating}
          onChange={(dayRating) => edit({ dayRating })}
        />
      </Group>
      <Group label={words.you}>
        <Chips
          label={words.you}
          options={feelings}
          value={draft.feelings}
          onChange={(picked) => edit({ feelings: picked })}
        />
      </Group>
      <Field
        multiline
        label={words.moment}
        placeholder={words.example}
        value={draft.learned}
        onChangeText={(learned) => edit({ learned })}
      />
    </Groups>
  );
}
