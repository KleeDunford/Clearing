import { beliefLabels, reframeWords, twoSidesWords } from "@clearing/content/reframes";
import { toOptions } from "@clearing/content/pause";
import type { Belief } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, HelpLink, LinkRow, T } from "@/components";
import { Spot } from "@/components/art";
import { space } from "@/theme";
import { Heading } from "./heading";
import { beliefArt } from "./thought-page";

/** Opened in the middle of a hard moment: four reasons, and one tap on the one that fits. */
export function Start({
  onPick,
  onSides,
  onAll,
}: {
  onPick: (belief: Belief) => void;
  onSides: () => void;
  onAll: () => void;
}) {
  return (
    <>
      <Heading title={reframeWords.title} lede={reframeWords.lede} />
      <View style={styles.part}>
        <T as="heading">{reframeWords.filterLabel}</T>
        <View>
          {toOptions(beliefLabels).map(({ value, label, detail }, i) => (
            <LinkRow
              key={value}
              art={<Spot name={beliefArt[value]} size={56} />}
              title={label}
              detail={detail}
              first={i === 0}
              onPress={() => onPick(value)}
            />
          ))}
        </View>
      </View>
      <View style={styles.part}>
        <LinkRow
          art={<Spot name="scales" size={56} />}
          title={twoSidesWords.title}
          detail={twoSidesWords.detail}
          onPress={onSides}
          boxed
        />
        <Button kind="quiet" label={reframeWords.showAll} onPress={onAll} />
        <HelpLink />
      </View>
    </>
  );
}

const styles = StyleSheet.create({ part: { gap: space.s, marginTop: space.s } });
