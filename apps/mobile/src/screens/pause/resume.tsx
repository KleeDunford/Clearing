import { pauseWords } from "@clearing/content/pause";
import type { PauseDraft } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Photo, Screen, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { space, useDrawing } from "@/theme";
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
  const { spot, page } = useDrawing();
  return (
    <Screen
      title={title}
      lede={body}
      back={onBack}
      sheet
      footer={
        <>
          <Button label={carryOn} onPress={onCarryOn} />
          <Button kind="secondary" label={startOver} onPress={onStartOver} />
        </>
      }
    >
      <View style={styles.what}>
        {draft.photoId ? (
          <Photo id={draft.photoId} item={item} height={page} />
        ) : draft.length === "quick" ? null : (
          <Spot name={lengthArt[draft.length]} size={spot} trim />
        )}
        {item ? <Written>{nameOfDraft(draft)}</Written> : <T as="strong">{nameOfDraft(draft)}</T>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ what: { gap: space.l, alignItems: "flex-start" } });
