import { useFocusEffect, useNavigation } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BackHandler, Platform } from "react-native";
import { StepSwap } from "./motion";
import { partOf, progressWords } from "./progress";
import type { Progress } from "./progress";
import { Screen } from "./screen";
import type { ScreenProps } from "./screen";
import { spoken, wordsIn } from "./spoken";
import { T } from "./text";

export interface FlowProps extends Pick<
  ScreenProps,
  "onClose" | "action" | "footer" | "pageTitle" | "testID"
> {
  /** The step on screen. Changing it swaps the step, scrolls to the top and moves focus. */
  step: string;
  /**
   * Which step of how many ({ at: 3, of: 8 }), or a part from 0 to 1. Going down means going back,
   * so the step slides in from the other side.
   */
  progress: Progress;
  /** The step before this one. Leave out on the first step: back then closes the flow. */
  onBack?: () => void;
  /** Over the title: a drawing, or a short line such as "Question 2 of 6". */
  above?: ReactNode;
  title: string;
  help?: string;
  children?: ReactNode;
}

/**
 * One step of a flow (Pause, Sort, the look-back, a lesson, the welcome). Keep the answers above
 * this: each step starts fresh. The phone's own back button goes one step back too, never out.
 */
export function Flow({
  step,
  progress,
  onBack,
  onClose,
  above,
  title,
  help,
  children,
  ...screen
}: FlowProps) {
  const part = partOf(progress);
  const [shown, setShown] = useState({ step, part, back: false });
  if (shown.step !== step) setShown({ step, part, back: part < shown.part });

  // An iPhone's swipe from the edge would leave the whole flow without asking, not go one step back.
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: true });
  }, [navigation]);

  const goBack = onBack ?? onClose;
  // Only while this flow is in front: a screen opened from it has its own way back.
  useFocusEffect(
    useCallback(() => {
      if (!goBack || Platform.OS === "web") return;
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );

  // A phone goes to the title, past the line over it and the bar at the top. (Browsers: readWith.)
  const heard =
    Platform.OS === "web" ? undefined : spoken(title, wordsIn(above), progressWords(progress));

  return (
    <Screen {...screen} back={onBack} onClose={onClose} progress={progress}>
      <StepSwap stepKey={step} direction={shown.back ? "back" : "forward"} question>
        {above}
        <T as="title" accessibilityLabel={heard === title ? undefined : heard}>
          {title}
        </T>
        {help ? <T tone="inkSoft">{help}</T> : null}
        {children}
      </StepSwap>
    </Screen>
  );
}
