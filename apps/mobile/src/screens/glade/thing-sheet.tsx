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
import { useSteady } from "./parts/use-steady";
import { Bit } from "./picture/bits";

type Step = { at: "thing" } | { at: "who" } | { at: "given"; to: VisitorId };

/** A thing in the glade: what it is. Who it could go to comes after, and only if they ask. */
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
  const [step, setStep] = useState<Step>({ at: "thing" });
  const steady = useSteady();
  if (!isThing(id)) return null;
  // The second half of a double tap would land beside the panel, and close it.
  const close = () => steady(onClose);
  return (
    <Sheet
      open={open}
      onClose={close}
      title={step.at === "given" ? visitorWords(step.to).name : capital(thingWords(id).the)}
      closeButton={step.at === "thing"}
    >
      <StepSwap stepKey={step.at}>
        {step.at === "thing" && (
          <>
            <TheThing id={id} size={168} />
            <T>{thingWords(id).line}</T>
            {view.here.length ? (
              <Button
                kind="secondary"
                label={glade.passOn.title(id)}
                onPress={() => steady(() => setStep({ at: "who" }))}
              />
            ) : (
              <T tone="inkSoft">{glade.passOn.nobody}</T>
            )}
          </>
        )}
        {step.at === "who" && (
          <>
            <T as="heading">{glade.passOn.title(id)}</T>
            <PassOnTo
              thingId={id}
              here={view.here}
              steady={steady}
              onGiven={(to) => setStep({ at: "given", to })}
            />
            <Button kind="quiet" label={glade.passOn.cancel} onPress={close} />
          </>
        )}
        {step.at === "given" && (
          <>
            {isVisitor(step.to) && (
              <Settle>
                <VisitorPortrait id={step.to} size={132} />
              </Settle>
            )}
            <Given visitorId={step.to} thingId={id} />
            <Button label={glade.visitors.done} onPress={close} />
          </>
        )}
      </StepSwap>
    </Sheet>
  );
}

/** A place kept open for a guest. */
export function OpenSpotSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { isDark } = useTheme();
  const steady = useSteady();
  return (
    <Sheet open={open} onClose={() => steady(onClose)} title={glade.spots.open}>
      <View style={styles.middle}>
        {/* Drawn on the floor of its square: this takes away the empty air above it. */}
        <View style={styles.lift}>
          <Bit name="openSpotOnPaper" size={192} phase={isDark ? "night" : "day"} />
        </View>
      </View>
      <T>{glade.spots.openLine}</T>
      <T tone="inkSoft">{glade.spots.fixed}</T>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  middle: { alignItems: "center" },
  lift: { marginTop: -100 },
});
