import { addDays, formatDate, maybeRevisitDate } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { StyleSheet } from "react-native";
import { Field, Group, Groups, T, Taped } from "@/components";
import { useToday } from "@/data";
import { space } from "@/theme";
import { DateChoice } from "./date-choice";

const words = maybeWords.form;

export type BoxDetails = Pick<MaybeBox, "label" | "where" | "revisitOn">;

/**
 * What's in it, where it goes and when to ask, for a box made by hand or after sorting. The label is
 * filled in as they write.
 */
export function BoxFields({
  box,
  onChange,
}: {
  box: BoxDetails;
  onChange: (box: BoxDetails) => void;
}) {
  const today = useToday();
  return (
    <Groups>
      <BoxLabel label={box.label} revisitOn={box.revisitOn} />
      <Field
        label={words.labelLabel}
        placeholder={words.labelPlaceholder}
        value={box.label}
        onChangeText={(label) => onChange({ ...box, label })}
        maxLength={60}
      />
      <Field
        label={words.whereLabel}
        placeholder={words.wherePlaceholder}
        value={box.where}
        onChangeText={(where) => onChange({ ...box, where })}
      />
      <Group label={words.dateLabel}>
        <DateChoice
          label={words.dateLabel}
          choices={[{ value: maybeRevisitDate(today), label: words.month }]}
          ownLabel={words.ownDate}
          min={addDays(today, 1)}
          value={box.revisitOn}
          onChange={(revisitOn) => onChange({ ...box, revisitOn })}
        />
      </Group>
      <T tone="inkSoft">{words.tip}</T>
    </Groups>
  );
}

/** What to write on the real box, the way it could look there. `small` is for telling which box it is. */
export function BoxLabel({
  label,
  revisitOn,
  small,
}: Pick<MaybeBox, "label" | "revisitOn"> & { small?: boolean }) {
  return (
    <Taped tilt={-1} style={[styles.label, small && styles.small]}>
      <T as={small ? "strong" : "heading"} center accessibilityRole="text">
        {label.trim() || maybeWords.noName}
      </T>
      <T as={small ? "body" : "title"} center accessibilityRole="text">
        {formatDate(revisitOn, { month: "long", day: "numeric", year: "numeric" })}
      </T>
    </Taped>
  );
}

const styles = StyleSheet.create({
  label: { paddingVertical: space.xl, paddingHorizontal: space.l, gap: space.xs },
  small: { paddingVertical: space.l, gap: 0 },
});
