import { useContext, useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { space, useTheme } from "@/theme";
import { PlaceContext, usePlace } from "../place";
import { ScrollToTop } from "../step";
import { useChanged } from "../steady";
import { arrive } from "./timing";

/**
 * One step of a flow at a time. When `stepKey` changes, the new step slides in from the side the
 * person is heading to, the screen goes back to the top, and a screen reader moves to the first
 * <T as="title"> inside, or going back, to the button that led away from it. Each step starts
 * fresh, so keep answers above this, not in the step.
 *
 *   <Screen back={goBack} progress={n / total} footer={…}>
 *     <StepSwap stepKey={step} direction={direction}>
 *       <T as="title">…</T>
 *       …
 *     </StepSwap>
 *   </Screen>
 *
 * It can also wrap a whole <Screen title="…"> per step.
 */
export function StepSwap({
  stepKey,
  direction = "forward",
  question,
  children,
  style,
}: {
  stepKey: string | number;
  direction?: "forward" | "back";
  /** Each step asks something, so going back is to its title as well: they need to hear it. */
  question?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { calm } = useTheme();
  useChanged(stepKey);
  const scrollToTop = useContext(ScrollToTop);
  const place = usePlace();
  // The first step arrives with its screen, so only later ones move. The side is kept from when
  // the step changed: a new `direction` on its own must not play the step again.
  const [shown, setShown] = useState({ key: stepKey, last: stepKey, from: 0 });
  if (shown.key !== stepKey)
    setShown({ key: stepKey, last: shown.key, from: direction === "forward" ? 24 : -24 });

  useLayoutEffect(() => {
    if (!shown.from) return;
    scrollToTop?.();
    const back = place.turn(`${shown.last}`, `${shown.key}`, shown.from < 0);
    return place.arrive("title", question ? undefined : back);
  }, [shown, scrollToTop, place, question]);

  return (
    <PlaceContext value={place}>
      <Animated.View
        key={stepKey}
        style={[styles.step, style, shown.from !== 0 && arrive(calm, { x: shown.from })]}
      >
        {children}
      </Animated.View>
    </PlaceContext>
  );
}

const styles = StyleSheet.create({
  // The same gap as Screen's own body, and room to fill the screen when it wraps one.
  step: { flexGrow: 1, flexShrink: 1, gap: space.l },
});
