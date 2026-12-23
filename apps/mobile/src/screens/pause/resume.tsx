import { pauseWords } from "@clearing/content/pause";
import type { PauseDraft } from "@clearing/core";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Photo, Screen, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { space } from "@/theme";
import { lengthArt, nameOfDraft } from "./start";

/** They asked for a longer one, and the last one is still half-way. Which of the two is it? */
export function Resume({
  draft,
  onBack,
  onCarryOn,
  onStartOver,
}: {
  draft: PauseDraft;
  onBack: () => void;
  onCarryOn: () => void;
  onStartOver: () => void;
}) {
  const { title, body, carryOn, startOver } = pauseWords.resume;
  const item = draft.item.trim();
  // On a short screen the drawing would push the name of the thing out of sight.
  const short = useWindowDimensions().height < 700;
  return (
    <Screen
      title={title}
      lede={body}
      back={onBack}
      footer={
        <>
          <Button label={carryOn} onPress={onCarryOn} />
          <Button kind="secondary" label={startOver} onPress={onStartOver} />
        </>
      }
    >
      <View style={styles.what}>
        {draft.photoId ? (
          <Photo id={draft.photoId} item={item} height={short ? 130 : 220} />
        ) : short || draft.length === "quick" ? null : (
          <Spot name={lengthArt[draft.length]} size={120} trim />
        )}
        {item ? <Written>{nameOfDraft(draft)}</Written> : <T as="strong">{nameOfDraft(draft)}</T>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ what: { gap: space.l, alignItems: "flex-start" } });
