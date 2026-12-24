import { kitWords } from "@clearing/content/kit";
import type { Rating10 } from "@clearing/core";
import { useLayoutEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import type {
  AccessibilityActionEvent,
  FocusEvent,
  GestureResponderEvent,
  ViewInstance,
  ViewProps,
} from "react-native";
import { tap } from "@/services/haptics";
import { gap, radius, size, type, useRoom, useTheme } from "@/theme";
import { Glass, GLASS_SHAPE, levelAt } from "./art/glass";
import { hearOnce } from "./focus";
import { useInSight } from "./foot";
import { Icon } from "./icon";
import { spoken } from "./spoken";
import { isDoubleTap, useShownAt } from "./steady";
import { T } from "./text";

/**
 * A glass to say how something feels, 0 to 10: tap it, slide on it, use the minus and plus, or
 * type a number. Its two ends are heard with the question. A button that waits for it asks for a
 * number ("Pick a number, or skip this"), as not everyone sees a glass or can tap it.
 * Nothing is filled in until it is touched. The first press of a button puts the water at the
 * dashed line half-way up, so every number is five presses away at most.
 */
const FIRST = 5;

interface GlassProps {
  value: Rating10 | null;
  onChange: (value: Rating10) => void;
  /** The question, read out by a screen reader. */
  label: string;
}

/** What the foot and the rim of the glass stand for. */
interface Ends {
  low: string;
  high: string;
}

export function RatingTen({ low, high, ...glass }: GlassProps & Ends) {
  const room = useRoom();
  // Large words need more of the room beside the glass, and more height between rim and foot.
  const height = heightIn(room.height, 196, 116 * room.scale);
  const column = room.scale > 1.1 ? 176 : 204;
  return (
    <View style={styles.single}>
      <OneGlass {...glass} low={low} high={high} height={height} seed={3} column={column} />
      {/* The glass is narrower than the buttons under it, and the words start where it ends. */}
      <View
        style={[styles.ends, { height, marginLeft: (height * GLASS_SHAPE - column) / 2 + 6 }]}
        aria-hidden
      >
        <End scale={room.scale}>{high}</End>
        <End scale={room.scale}>{low}</End>
      </View>
    </View>
  );
}

/**
 * Two glasses side by side, for two moments of the same thing ("The hardest moment", "Right now").
 * The words for the rim and the foot stand between them. With large text, or on a narrow phone,
 * they come one under the other.
 */
export function RatingPair({
  low,
  high,
  first,
  second,
}: Ends & { first: GlassProps; second: GlassProps }) {
  const room = useRoom();
  const [width, setWidth] = useState(Math.min(room.width * room.scale, size.control));
  const across = width >= 330 && room.scale < 1.1;
  const height = heightIn(room.height, 136);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={across ? styles.pair : styles.stack}
    >
      {across ? (
        <>
          <Titled {...first} low={low} high={high} height={height} seed={3} column={NARROW} />
          <View style={[styles.between, { height }]} aria-hidden>
            <T as="small" tone="inkSoft" center>
              {high}
            </T>
            <T as="small" tone="inkSoft" center>
              {low}
            </T>
          </View>
          <Titled {...second} low={low} high={high} height={height} seed={8} column={NARROW} />
        </>
      ) : (
        [first, second].map((glass) => (
          <View key={glass.label} style={styles.stacked}>
            <T as="label">{glass.label}</T>
            <RatingTen {...glass} low={low} high={high} />
          </View>
        ))
      )}
    </View>
  );
}

const heightIn = (room: number, most: number, least = 124) =>
  Math.round(Math.min(most, Math.max(124, least, room * 0.24)));

/** What the rim or the foot stands for, with a dash pointing at it. */
function End({ scale, children }: { scale: number; children: string }) {
  const { color } = useTheme();
  return (
    <View style={styles.end}>
      <View style={[styles.dash, { backgroundColor: color.lineStrong, marginTop: 11 * scale }]} />
      <T as="small" tone="inkSoft" style={[styles.endWords, { maxWidth: 122 * scale }]}>
        {children}
      </T>
    </View>
  );
}

type OneProps = GlassProps & Ends & { height: number; seed: number; column: number };

function Titled(props: OneProps) {
  return (
    <View style={styles.titled}>
      <T as="label" center aria-hidden>
        {props.label}
      </T>
      <OneGlass {...props} />
    </View>
  );
}

/** The glass itself, with its number and buttons. For a screen reader it is one thing to adjust. */
function OneGlass({ value, onChange, label, low, high, height, seed, column }: OneProps) {
  const { color, textScale } = useTheme();
  const [focused, setFocused] = useState(false);
  const shownAt = useShownAt();
  useInSight();
  const glass = useRef<ViewInstance>(null);
  const typed = useRef({ one: false, at: 0 });
  const ends = kitWords.glass.ends(low, high);
  // Under a title that asks it already, only the ends are news.
  useLayoutEffect(() => hearOnce(glass.current, spoken(kitWords.glass.answer, ends), label));

  const change = (to: number) => {
    const level = Math.min(10, Math.max(0, to)) as Rating10;
    if (level === value) return;
    tap();
    onChange(level);
  };
  const step = (by: 1 | -1) => change(value === null ? FIRST : value + by);
  const touch = (e: GestureResponderEvent) =>
    change(levelAt((e.nativeEvent.locationY - OVER) / height));

  /** A number typed. The 0 right after a 1 makes it 10. */
  const type10 = (digit: number, at: number) => {
    const { one, at: before } = typed.current;
    typed.current = { one: digit === 1, at };
    change(digit === 0 && one && at - before < TWO_KEYS ? 10 : digit);
  };
  const onKeyDown: ViewProps["onKeyDown"] = (e) => {
    const { key, metaKey, ctrlKey, altKey } = e.nativeEvent as unknown as KeyboardEvent;
    if (metaKey || ctrlKey || altKey) return;
    if (key === "ArrowUp" || key === "ArrowRight") step(1);
    else if (key === "ArrowDown" || key === "ArrowLeft") step(-1);
    else if (key === "Home") change(0);
    else if (key === "End") change(10);
    else if (/^\d$/.test(key)) type10(Number(key), performance.now());
    else return;
    e.preventDefault();
    // It can have been tapped before, and then nobody has shown them where they are.
    setFocused(true);
  };

  // Two short lines, as large as the glass has room for.
  const letters = Math.max(16, Math.min(16 * textScale, height * 0.115));
  const button = (by: 1 | -1) => (
    <StepButton
      by={by}
      done={by === 1 ? value === 10 : value === 0}
      onPress={() => {
        if (isDoubleTap(shownAt)) return;
        step(by);
        if (Platform.OS === "web") glass.current?.focus();
      }}
    />
  );
  const said =
    value === null
      ? kitWords.glass.none
      : kitWords.glass.of(value, value === 0 ? low : value === 10 ? high : "");

  return (
    <View style={[styles.one, { width: column }]}>
      <View
        ref={glass}
        accessible
        focusable
        tabIndex={0}
        accessibilityRole="adjustable"
        // Browsers have nowhere to put a hint, so there it goes after the question.
        accessibilityLabel={Platform.OS === "web" ? spoken(label, ends) : label}
        accessibilityHint={ends}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value ?? undefined}
        aria-valuetext={said}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e: AccessibilityActionEvent) =>
          step(e.nativeEvent.actionName === "increment" ? 1 : -1)
        }
        {...(Platform.OS === "web" && { onKeyDown })}
        onFocus={(e: FocusEvent) =>
          setFocused(
            Platform.OS === "web" && (e.target as unknown as Element).matches(":focus-visible"),
          )
        }
        onBlur={() => setFocused(false)}
        onStartShouldSetResponder={() => !isDoubleTap(shownAt)}
        onMoveShouldSetResponder={() => true}
        // The page must not scroll away under a finger that is filling the glass.
        onResponderTerminationRequest={() => false}
        onResponderGrant={touch}
        onResponderMove={touch}
        style={[
          styles.glass,
          { height: height + 2 * OVER, width: height * GLASS_SHAPE + 2 * REACH },
          Platform.OS === "web" && (styles.web as object),
          // Close around the glass, clear of the words beside it.
          focused && ({ outline: `3px solid ${color.gold}`, outlineOffset: -OVER } as object),
        ]}
      >
        <View style={styles.still}>
          <Glass level={value} height={height} seed={seed} />
        </View>
        {/* In the glass itself, so that it is seen with it on every screen. */}
        {value === null && column > NARROW ? (
          <View style={styles.hint}>
            <T
              as="small"
              tone="inkSoft"
              center
              style={{ fontSize: letters, lineHeight: letters * 1.4, maxWidth: letters * 5 }}
            >
              {kitWords.glass.hint}
            </T>
          </View>
        ) : null}
      </View>
      <View style={styles.steps} aria-hidden>
        {button(-1)}
        <View style={[styles.number, { minHeight: type.number.line * textScale }]}>
          {value === null ? (
            <View style={[styles.blank, { borderColor: color.lineStrong }]} />
          ) : (
            <T as="number" center>
              {value}
            </T>
          )}
        </View>
        {button(1)}
      </View>
    </View>
  );
}

/** For shaky hands. A screen reader and a keyboard have the glass itself. */
function StepButton({ by, done, onPress }: { by: 1 | -1; done: boolean; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      tabIndex={-1}
      focusable={false}
      testID={by === 1 ? "more" : "less"}
      // In a browser the press would take the focus away from the glass.
      {...(Platform.OS === "web" && { onMouseDown: (e: Event) => e.preventDefault() })}
      style={({ pressed }) => [
        styles.step,
        { borderColor: done ? color.line : color.lineStrong, backgroundColor: color.card },
        pressed && styles.pressed,
      ]}
    >
      <Icon name={by === 1 ? "plus" : "minus"} color={done ? color.lineStrong : color.brand} />
    </Pressable>
  );
}

/** How long a 1 waits for its 0. */
const TWO_KEYS = 1500;

/** As wide as the buttons and the number between them. */
const NARROW = 142;
const STEPS = 50;
const UNDER = 2;
/** How far past the drawing a finger still counts, at its sides and at its rim and foot. */
const REACH = 12;
const OVER = 6;

const styles = StyleSheet.create({
  single: {
    flexDirection: "row",
    justifyContent: "center",
    width: "100%",
    maxWidth: size.control,
  },
  ends: { flexShrink: 1, justifyContent: "space-between", marginTop: OVER },
  end: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  dash: { width: 10, height: 1.5 },
  endWords: { flexShrink: 1 },
  pair: {
    flexDirection: "row",
    alignItems: "flex-end",
    width: "100%",
    maxWidth: size.control,
  },
  stack: { gap: gap.group },
  stacked: { gap: gap.under },
  // It has the room beside the glasses, which are narrower than their buttons.
  between: {
    flex: 1,
    justifyContent: "space-between",
    marginHorizontal: -20,
    marginBottom: STEPS + UNDER + OVER,
  },
  titled: { width: NARROW, gap: gap.under },
  one: { alignItems: "center", gap: UNDER },
  glass: { alignItems: "center", justifyContent: "center", borderRadius: radius.field },
  still: { pointerEvents: "none" },
  // Over the dashed line, which is half-way up.
  hint: {
    position: "absolute",
    top: "11%",
    height: "39%",
    justifyContent: "center",
    pointerEvents: "none",
  },
  web: { cursor: "pointer", touchAction: "none", userSelect: "none" } as object,
  steps: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    minHeight: STEPS,
  },
  number: { flex: 1, justifyContent: "center" },
  // Where the number will be written.
  blank: { width: 24, alignSelf: "center", borderBottomWidth: 1.5, borderStyle: "dashed" },
  step: {
    width: size.target,
    height: size.target,
    borderRadius: size.target / 2,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.75 },
});
