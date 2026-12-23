import { addDays, formatDate, maybeRevisitDate } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { StyleSheet, View } from "react-native";
import { Field, T } from "@/components";
import { useToday } from "@/data";
import { Taped } from "@/screens/notebook/taped";
import { space } from "@/theme";
import { DateChoice } from "./date-choice";

const words = maybeWords.form;

export type BoxDetails = Pick<MaybeBox, "label" | "where" | "revisitOn">;

/** What's in it, where it goes and when to ask, for a box made by hand or after sorting. */
export function BoxFields({
  box,
  onChange,
}: {
  box: BoxDetails;
  onChange: (box: BoxDetails) => void;
}) {
  const today = useToday();
  return (
    <View style={styles.fields}>
      <Field
        label={words.labelLabel}
        placeholder={words.labelPlaceholder}
        value={box.label}
        onChangeText={(label) => onChange({ ...box, label })}
      />
      <Field
        label={words.whereLabel}
        placeholder={words.wherePlaceholder}
        value={box.where}
        onChangeText={(where) => onChange({ ...box, where })}
      />
      <View style={styles.date}>
        <T as="label">{words.dateLabel}</T>
        <DateChoice
          label={words.dateLabel}
          choices={[{ value: maybeRevisitDate(today), label: words.month }]}
          ownLabel={words.ownDate}
          min={addDays(today, 1)}
          value={box.revisitOn}
          onChange={(revisitOn) => onChange({ ...box, revisitOn })}
        />
      </View>
      <View style={styles.date}>
        <T tone="inkSoft">{words.tip}</T>
        <BoxLabel label={box.label} revisitOn={box.revisitOn} />
      </View>
    </View>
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
  fields: { gap: space.xl },
  date: { gap: space.m },
  label: { paddingVertical: space.xl, paddingHorizontal: space.l, gap: space.xs },
  small: { paddingVertical: space.l, gap: 0 },
});
