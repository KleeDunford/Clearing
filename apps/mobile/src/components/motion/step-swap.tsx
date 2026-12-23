import { useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AccessibilityInfo, Platform, StyleSheet } from "react-native";
import type { StyleProp, TextInstance, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { space, useTheme } from "@/theme";
import { ScrollToTop, StepTitle } from "../step";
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
  const scrollToTop = useContext(ScrollToTop);
  const outer = useContext(StepTitle);
  const title = useRef<TextInstance>(null);
  // The first step arrives with its screen, so only later ones move.
  const [shown, setShown] = useState({ key: stepKey, moved: false });
  if (shown.key !== stepKey) setShown({ key: stepKey, moved: true });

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
    if (!shown.moved) return;
    scrollToTop?.();
    // Screen readers ignore a move made while the last button press is still settling.
    const timer = setTimeout(() => focusOn(title.current), 120);
    return () => clearTimeout(timer);
  }, [shown, scrollToTop]);

  return (
    <StepTitle value={takeTitle}>
      <Animated.View
        key={stepKey}
        style={[
          styles.step,
          style,
          shown.moved && arrive(calm, { x: direction === "forward" ? 24 : -24 }),
        ]}
      >
        {children}
      </Animated.View>
    </StepTitle>
  );
}

function focusOn(title: TextInstance | null) {
  if (!title) return;
  if (Platform.OS === "web") {
    const element = title as unknown as HTMLElement;
    element.tabIndex = -1;
    element.style.outline = "none";
    element.focus({ preventScroll: true });
  } else {
    AccessibilityInfo.sendAccessibilityEvent(title, "focus");
  }
}

const styles = StyleSheet.create({
  // The same gap as Screen's own body, and room to fill the screen when it wraps one.
  step: { flexGrow: 1, flexShrink: 1, gap: space.l },
});
