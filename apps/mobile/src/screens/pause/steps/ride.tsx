import { pauseWords } from "@clearing/content/pause";
import type { PauseDraft } from "@clearing/core";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Photo, T } from "@/components";
import { Enter } from "@/components/motion";
import { space, type, useDrawing, useTheme } from "@/theme";
import { Wave } from "../art/wave";

/** Slow enough to read twice. A guess, not tested. */
const LINE_MS = 20_000;
const AWAKE = "pause-ride";
const MOST_WAVE = 280;

/**
 * Riding it out: nothing to do, nothing to count. A wave rises and eases, and a line of
 * words turns now and then. The words stop at the last one; the wave goes on for as long as they
 * like. With less movement on, the wave is a still drawing and the words wait to be asked.
 */
export function RideStep({ draft, lines }: { draft: PauseDraft; lines: readonly string[] }) {
  const { calm, textScale } = useTheme();
  const [at, setAt] = useState(0);
  // On a small screen everything gets smaller, so the words stay in sight.
  const { page, spot } = useDrawing();
  const last = at === lines.length - 1;

  useEffect(() => {
    if (calm || last) return;
    const timer = setTimeout(() => setAt(at + 1), LINE_MS);
    return () => clearTimeout(timer);
  }, [at, calm, last]);

  // The screen going dark half-way would break the quiet. Some browsers say no, and that's fine.
  useEffect(() => {
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    return () => void deactivateKeepAwake(AWAKE).catch(() => {});
  }, []);

  return (
    <View style={styles.ride}>
      {draft.photoId ? (
        <Photo id={draft.photoId} item={draft.item.trim()} height={spot * 1.5} />
      ) : null}
      <View style={draft.photoId ? styles.over : null}>
        <Wave height={Math.min(MOST_WAVE, page * (draft.photoId ? 0.8 : 1.3))} />
      </View>
      <View
        accessibilityLiveRegion="polite"
        style={{ minHeight: 4 * type.heading.line * textScale }}
      >
        <Enter key={at}>
          <T as="heading" accessibilityRole={undefined}>
            {lines[at]}
          </T>
        </Enter>
      </View>
      <Button
        kind="quiet"
        label={pauseWords.ride.another}
        onPress={() => setAt((at + 1) % lines.length)}
        style={styles.another}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ride: { gap: space.l },
  /** At its highest the water laps the bottom of the photo. */
  over: { marginTop: -space.xxl },
  another: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
