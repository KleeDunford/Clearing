import { kitWords } from "@clearing/content/kit";
import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "./button";
import { StepSwap } from "./motion";
import { partOf } from "./progress";
import type { Progress } from "./progress";
import { Heading, Screen } from "./screen";
import type { ScreenProps } from "./screen";

export interface FlowProps extends Pick<
  ScreenProps,
  "onClose" | "action" | "footer" | "pageTitle" | "testID" | "over" | "textSize"
> {
  /** The step on screen. Changing it swaps the step, scrolls to the top and moves focus. */
  step: string;
  /**
   * Which step of how many ({ at: 3, of: 8 }), or a part from 0 to 1. Going down means going back,
   * so the step slides in from the other side.
   */
  progress: Progress;
  /**
   * False leaves out the bar and its "Step 2 of 3", for a flow so short that it would be in the
   * way. `progress` still says which side a step slides in from.
   */
  bar?: boolean;
  /**
   * Which page of the way they are on, where `progress` can't say which side a step slides in from:
   * a part of the flow that starts a count of its own.
   */
  order?: number;
  /** The step before this one. Leave out on the first step: back then closes the flow. */
  onBack?: () => void;
  /** A drawing over the title. For a line of words, use `over`. */
  above?: ReactNode;
  /**
   * Keeps this much height for `above` on every step, with or without a drawing in it, so the title
   * doesn't jump from step to step.
   */
  aboveHeight?: number;
  title: string;
  help?: string;
  children?: ReactNode;
  /** The main button. It is always solid. `needs`: see <Button>. */
  next?: { label?: string; onPress: () => void; needs?: string | false | null; busy?: boolean };
  /**
   * For a step that can be left empty. It is the last button, plain words, and says "Skip" unless
   * the step has something better to call it. Leave it there once there is an answer: buttons that
   * come and go move the others.
   */
  skip?: (() => void) | { label?: string; onPress: () => void };
}

/** The step each page of the app was last on. */
const lastStep = new WeakMap<object, { part: number; behind: number }>();
/** How many steps lie behind them. One too many does no harm: the way back goes past it. */
const behindNow = (last: { part: number; behind: number }, part: number) =>
  Math.max(0, last.behind + (part < last.part ? -1 : 1));

/**
 * One step of a flow (Pause, Sort, the look-back, a lesson, the welcome). Keep the answers above
 * this: each step starts fresh. The way back of the phone, or of the browser, goes one step back too,
 * never out.
 *
 * At the bottom: `next`, then anything in `footer`, then `skip`. From 700 px it is a sheet of paper
 * on the page, with its buttons right under what they belong to. Help is at the top of every step.
 */
export function Flow({
  step,
  progress,
  bar = true,
  order,
  onBack,
  onClose,
  above,
  aboveHeight,
  over,
  title,
  help,
  children,
  next,
  footer,
  skip,
  ...screen
}: FlowProps) {
  const part = order ?? partOf(progress);
  const navigation = useNavigation();
  const [shown, setShown] = useState(() => {
    // Some flows have a component for each step. The count goes on from the one before.
    const last = lastStep.get(navigation);
    return { step, part, back: false, behind: last ? behindNow(last, part) : 0 };
  });
  if (shown.step !== step)
    setShown({ step, part, back: part < shown.part, behind: behindNow(shown, part) });
  useEffect(() => void lastStep.set(navigation, shown), [navigation, shown]);

  // An iPhone's swipe from the edge would leave the whole flow without asking, not go one step back.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: true });
  }, [navigation]);

  const passing: { label?: string; onPress: () => void } | undefined =
    typeof skip === "function" ? { onPress: skip } : skip;
  const buttons =
    next || footer || passing ? (
      <>
        {next && <Button {...next} label={next.label ?? kitWords.next} />}
        {footer}
        {passing && (
          <Button
            kind="quiet"
            label={passing.label ?? kitWords.skip}
            onPress={() => passing.onPress()}
          />
        )}
      </>
    ) : undefined;

  return (
    <Screen
      {...screen}
      sheet
      back={onBack}
      behind={shown.behind}
      onClose={onClose}
      progress={bar ? progress : undefined}
      footer={buttons}
      step={step}
    >
      <StepSwap stepKey={step} direction={shown.back ? "back" : "forward"} question>
        {aboveHeight ? <View style={[styles.above, { height: aboveHeight }]}>{above}</View> : above}
        <Heading over={over} title={title} lede={help} progress={bar ? progress : undefined} />
        {children}
      </StepSwap>
    </Screen>
  );
}

const styles = StyleSheet.create({ above: { justifyContent: "flex-end" } });
