import {
  activeRooms,
  FIRST_TRY_MINUTES,
  SORT_MINUTES,
  sortNext,
  suggestSession,
} from "@clearing/core";
import type { SortCategory } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { categoryLabels, minutesLabel, sortWords, suggestionLine } from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, ChoiceList, Chips, Field, Sheet, T, Tap } from "@/components";
import { store, useData } from "@/data";
import { now } from "@/services/clock";
import { radius, space, useTheme } from "@/theme";
import { Question } from "./question";
import type { StepProps } from "./session";

const words = sortWords.area;
const LENGTHS = [FIRST_TRY_MINUTES, ...SORT_MINUTES].map((value) => ({
  value,
  label: minutesLabel(value),
}));

export function AreaStep({ draft, edit }: StepProps) {
  const data = useData();
  const rooms = activeRooms(data).map((r) => ({ value: r.id, label: r.name }));
  const [suggested] = useState(() => suggestSession(store.getData(), now()));
  // Once they pick something else, the reason for the first idea no longer fits.
  const asSuggested = draft.category === suggested.category && draft.minutes === suggested.minutes;
  return (
    <View style={styles.step}>
      <Field
        label={words.areaLabel}
        placeholder={words.areaPlaceholder}
        value={draft.area}
        onChangeText={(area) => edit({ area })}
        returnKeyType="done"
      />
      {rooms.length ? (
        <Question label={words.roomLabel}>
          <Chips
            single
            label={words.roomLabel}
            options={rooms}
            value={draft.roomId ? [draft.roomId] : []}
            onChange={([roomId = null]) => edit({ roomId })}
          />
        </Question>
      ) : null}
      <Question label={words.categoryLabel}>
        <CategoryField value={draft.category} onChange={(category) => edit({ category })} />
      </Question>
      <Question label={words.minutesLabel}>
        <Chips
          single
          label={words.minutesLabel}
          options={LENGTHS}
          value={[draft.minutes]}
          onChange={([minutes]) => minutes && edit({ minutes })}
        />
      </Question>
      <T tone="inkSoft">{asSuggested ? suggestionLine(suggested) : words.anyKind}</T>
    </View>
  );
}

/** The kind on offer. Tapping it opens all of them. */
function CategoryField({
  value,
  onChange,
}: {
  value: SortCategory;
  onChange: (value: SortCategory) => void;
}) {
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  const { label, detail } = categoryLabels[value];
  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        accessibilityLabel={`${words.categoryLabel} ${label}`}
        accessibilityHint={words.change}
        style={[styles.kind, { backgroundColor: color.card, borderColor: color.lineStrong }]}
      >
        <View style={styles.kindText}>
          <T as="strong">{label}</T>
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        </View>
        <T as="label" tone="brand">
          {words.change}
        </T>
      </Tap>
      <Sheet open={open} onClose={() => setOpen(false)} title={words.categoryLabel}>
        <ChoiceList
          label={words.categoryLabel}
          options={toOptions(categoryLabels)}
          value={value}
          onChange={(picked) => {
            onChange(picked);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

export function AreaFooter({ move }: StepProps) {
  return <Button label={sortWords.next} onPress={() => move(sortNext)} />;
}

const styles = StyleSheet.create({
  step: { gap: space.xl },
  kind: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 64,
    borderRadius: radius.field,
    borderWidth: 1.5,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  kindText: { flex: 1, gap: 2 },
});
