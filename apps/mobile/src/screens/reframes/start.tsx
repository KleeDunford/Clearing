import { beliefLabels, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import { toOptions } from "@clearing/content/pause";
import type { Belief } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Screen, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { radius, space, useTheme } from "@/theme";
import { beliefArt } from "./thought-page";

/** Opened in the middle of a hard moment: four reasons, and one tap on the one that fits. */
export function Start({
  onBack,
  onPick,
  onSides,
  onAll,
}: {
  onBack: () => void;
  onPick: (belief: Belief) => void;
  onSides: () => void;
  onAll: () => void;
}) {
  return (
    <Screen title={reframeWords.title} lede={reframeWords.lede} back={onBack}>
      <View style={styles.reasons}>
        <T as="heading">{reframeWords.filterLabel}</T>
        <View>
          {toOptions(beliefLabels).map(({ value, label, detail }, i) => (
            <Row
              key={value}
              art={beliefArt[value]}
              label={label}
              detail={detail}
              line={i > 0}
              onPress={() => onPick(value)}
            />
          ))}
        </View>
      </View>
      <View style={styles.reasons}>
        <Row
          art="scales"
          label={twoSidesWords.title}
          detail={twoSidesWords.help}
          onPress={onSides}
          boxed
        />
        <Button kind="quiet" label={reframeWords.showAll} onPress={onAll} />
      </View>
    </Screen>
  );
}

/** A line in a notebook's index, with a drawing in the margin. */
function Row({
  art,
  label,
  detail,
  line,
  boxed,
  onPress,
}: {
  art: SpotName;
  label: string;
  detail?: string;
  line?: boolean;
  boxed?: boolean;
  onPress: () => void;
}) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      style={[
        styles.row,
        line && { borderTopWidth: 1, borderTopColor: color.line },
        boxed && [styles.boxed, { backgroundColor: color.card, borderColor: color.line }],
      ]}
    >
      <Spot name={art} size={64} />
      <View style={styles.words}>
        <T as="strong">{label}</T>
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </View>
      <Icon name="chevron-right" color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  reasons: { gap: space.s, marginTop: space.s },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  boxed: { borderWidth: 1, borderRadius: radius.card, paddingHorizontal: space.l },
  words: { flex: 1, gap: 2 },
});
