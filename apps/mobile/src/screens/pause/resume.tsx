import { lengthLabels, pauseWords } from "@clearing/content/pause";
import type { PauseDraft } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Photo, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { space } from "@/theme";
import { lengthArt } from "./start";

/** They stopped half-way last time. Nothing was lost: go on from there, or start fresh. */
export function Resume({
  draft,
  onCarryOn,
  onStartOver,
}: {
  draft: PauseDraft;
  onCarryOn: () => void;
  onStartOver: () => void;
}) {
  const { title, body, carryOn, startOver } = pauseWords.resume;
  const item = draft.item.trim();
  return (
    <Screen
      title={title}
      lede={body}
      back
      footer={
        <>
          <Button label={carryOn} onPress={onCarryOn} />
          <Button kind="secondary" label={startOver} onPress={onStartOver} />
        </>
      }
    >
      <View style={styles.what}>
        {draft.photoId ? (
          <Photo id={draft.photoId} item={item} />
        ) : (
          <Spot name={lengthArt[draft.length]} size={150} />
        )}
        <T as="heading" accessibilityRole={undefined} center>
          {item || lengthLabels[draft.length].label}
        </T>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  what: { flexGrow: 1, justifyContent: "center", alignItems: "center", gap: space.l },
});
