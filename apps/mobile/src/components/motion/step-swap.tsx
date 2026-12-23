import { useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import type { StyleProp, TextInstance, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { space, useTheme } from "@/theme";
import { focusOn, ScrollToTop, StepTitle } from "../step";
import { useChanged } from "../steady";
import { arrive } from "./timing";

/**
 * One step of a flow at a time. When `stepKey` changes, the new step slides in from the side the
 * person is heading to, the screen goes back to the top, and a screen reader moves to the first
 * <T as="title"> inside. Each step starts fresh, so keep answers above this, not in the step.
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
  children,
  style,
}: {
  stepKey: string | number;
  direction?: "forward" | "back";
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { calm } = useTheme();
  useChanged(stepKey);
  const scrollToTop = useContext(ScrollToTop);
  const outer = useContext(StepTitle);
  const title = useRef<TextInstance>(null);
  // The first step arrives with its screen, so only later ones move. The side is kept from when
  // the step changed: a new `direction` on its own must not play the step again.
  const [shown, setShown] = useState({ key: stepKey, from: 0 });
  if (shown.key !== stepKey) setShown({ key: stepKey, from: direction === "forward" ? 24 : -24 });

  // React hands over null as a title goes. The first one in the step wins.
  // When a whole flow is one step of something bigger, its title is that step's title too.
  const takeTitle = useCallback(
    (node: TextInstance | null) => {
      if (!node || !title.current) title.current = node;
      outer?.(node);
    },
    [outer],
  );

  useLayoutEffect(() => {
    if (!shown.from) return;
    scrollToTop?.();
    // Screen readers ignore a move made while the last button press is still settling.
    const timer = setTimeout(() => focusOn(title.current), 120);
    return () => clearTimeout(timer);
  }, [shown, scrollToTop]);

  return (
    <StepTitle value={takeTitle}>
      <Animated.View
        key={stepKey}
        style={[styles.step, style, shown.from !== 0 && arrive(calm, { x: shown.from })]}
      >
        {children}
      </Animated.View>
    </StepTitle>
  );
}

const styles = StyleSheet.create({
  // The same gap as Screen's own body, and room to fill the screen when it wraps one.
  step: { flexGrow: 1, flexShrink: 1, gap: space.l },
});
