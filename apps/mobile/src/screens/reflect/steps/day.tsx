import { reflect } from "@clearing/content/reflect";
import { StyleSheet, View } from "react-native";
import { Field, HelpLink } from "@/components";
import { gap } from "@/theme";
import { DayRating } from "../day-rating";
import type { LookBack } from "../use-look-back";
import { useWhen } from "../when";

const words = reflect.day;

/** How the day was, and the one plain place to write, whatever kind of day it was. */
export function DayStep({ draft, edit }: LookBack) {
  const when = useWhen(draft.id);
  return (
    <>
      <DayRating
        label={words.title(when)}
        value={draft.dayRating}
        onChange={(dayRating) => edit({ dayRating })}
      />
      <View style={styles.note}>
        <Field
          multiline
          label={words.note(when)}
          placeholder={words.blank}
          value={draft.learned}
          onChangeText={(learned) => edit({ learned })}
        />
      </View>
      <HelpLink />
    </>
  );
}

// The rows have a little air of their own under them.
const styles = StyleSheet.create({ note: { marginTop: gap.under } });
