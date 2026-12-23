import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BackHandler, Platform, StyleSheet } from "react-native";
import { space } from "@/theme";
import { StepSwap } from "./motion";
import { Screen } from "./screen";
import type { ScreenProps } from "./screen";
import { T } from "./text";

export interface FlowProps extends Pick<ScreenProps, "onClose" | "action" | "footer" | "testID"> {
  /** The step on screen. Changing it swaps the step, scrolls to the top and moves focus. */
  step: string;
  /** 0 to 1. Going down means going back, so the step slides in from the other side. */
  progress: number;
  /** The step before this one. Leave out on the first step: back then closes the flow. */
  onBack?: () => void;
  /** A small line above the title, such as the date being written about. */
  over?: string;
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
  over,
  title,
  help,
  children,
  ...screen
}: FlowProps) {
  const [shown, setShown] = useState({ step, progress, back: false });
  if (shown.step !== step) setShown({ step, progress, back: progress < shown.progress });

  const goBack = onBack ?? onClose;
  useEffect(() => {
    if (!goBack || Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [goBack]);

  return (
    <Screen {...screen} back={onBack} onClose={onClose} progress={progress}>
      <StepSwap stepKey={step} direction={shown.back ? "back" : "forward"}>
        {over ? (
          <T as="small" tone="inkSoft" style={styles.over}>
            {over}
          </T>
        ) : null}
        <T as="title">{title}</T>
        {help ? <T tone="inkSoft">{help}</T> : null}
        {children}
      </StepSwap>
    </Screen>
  );
}

const styles = StyleSheet.create({
  over: { marginBottom: -space.m },
});
