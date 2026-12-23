import { lengthLabels, pauseWords } from "@clearing/content/pause";
import type { PauseDraft } from "@clearing/core";
import { StyleSheet, useWindowDimensions, View } from "react-native";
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
  // On a short screen the drawing would push the name of the thing out of sight.
  const short = useWindowDimensions().height < 700;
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
          <Photo id={draft.photoId} item={item} height={short ? 130 : 220} />
        ) : short ? null : (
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
