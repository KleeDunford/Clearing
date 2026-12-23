import { glade, thingWords, visitorWords } from "@clearing/content/glade";
import type { GladeView, ThingId, VisitorId } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Sheet, T } from "@/components";
import { Settle, StepSwap } from "@/components/motion";
import { useTheme } from "@/theme";
import { isThing, isVisitor, VisitorPortrait } from "./art/characters";
import { Given, PassOnTo } from "./parts/pass-on";
import { TheThing } from "./parts/the-thing";
import { capital } from "./parts/thing-list";
import { Bit } from "./picture/bits";

/** A thing in the glade: what it is, and somebody it could go to. */
export function ThingSheet({
  open,
  thingId: id,
  view,
  onClose,
}: {
  open: boolean;
  thingId: ThingId;
  view: GladeView;
  onClose: () => void;
}) {
  const [to, setTo] = useState<VisitorId | null>(null);
  if (!isThing(id)) return null;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={to ? visitorWords(to).name : capital(thingWords(id).the)}
      closeButton={!to}
    >
      <StepSwap stepKey={to ? "given" : "thing"}>
        {to ? (
          <>
            {isVisitor(to) && (
              <Settle>
                <VisitorPortrait id={to} size={132} />
              </Settle>
            )}
            <Given visitorId={to} thingId={id} />
            <Button label={glade.visitors.done} onPress={onClose} />
          </>
        ) : (
          <>
            <TheThing id={id} size={168} />
            <T>{thingWords(id).line}</T>
            <T as="heading">{glade.passOn.title(id)}</T>
            <PassOnTo thingId={id} here={view.here} onGiven={setTo} />
            <Button kind="quiet" label={glade.passOn.cancel} onPress={onClose} />
          </>
        )}
      </StepSwap>
    </Sheet>
  );
}

/** A place kept open for a guest. */
export function OpenSpotSheet({
  open,
  openSpots,
  onClose,
}: {
  open: boolean;
  openSpots: number;
  onClose: () => void;
}) {
  const { isDark } = useTheme();
  return (
    <Sheet open={open} onClose={onClose} title={glade.spots.open}>
      <View style={styles.middle}>
        {/* Drawn on the floor of its square: this takes away the empty air above it. */}
        <View style={styles.lift}>
          <Bit name="openSpotOnPaper" size={192} phase={isDark ? "night" : "day"} />
        </View>
      </View>
      <T>{glade.spots.openLine}</T>
      <T tone="inkSoft">{glade.spots.count(openSpots)}</T>
      <T tone="inkSoft">{glade.spots.fixed}</T>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  middle: { alignItems: "center" },
  lift: { marginTop: -100 },
});
