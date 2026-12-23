import { patternWords } from "@clearing/content/patterns";
import type { GuessedSession } from "@clearing/core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { T } from "@/components";
import { space, useTheme } from "@/theme";
import { Dates } from "./chart";

const HEIGHT = 208;
/** Room above 10 and below 0 for half a mark. */
const EDGE = 12;
const at = (rating: number) => EDGE + ((10 - rating) / 10) * (HEIGHT - 2 * EDGE);

type MarkKind = "guess" | "peak" | "end";

/** The guess is an open ring, the hardest moment a full dot, the end a level line where it rests. */
function Mark({ kind, x, y }: { kind: MarkKind; x: number; y: number }) {
  const { color } = useTheme();
  if (kind === "guess")
    return (
      <Circle cx={x} cy={y} r={7.5} fill={color.page} stroke={color.inkSoft} strokeWidth={2.25} />
    );
  if (kind === "peak") return <Circle cx={x} cy={y} r={4.75} fill={color.brand} />;
  return <Rect x={x - 6.5} y={y - 1.75} width={13} height={3.5} rx={1.75} fill={color.brand} />;
}

export function KeyMark({ kind }: { kind: MarkKind }) {
  return (
    <Svg width={20} height={20} aria-hidden>
      <Mark kind={kind} x={10} y={10} />
    </Svg>
  );
}

/**
 * One upright line for each session, high for hard: where they guessed, where it really went, and
 * where it came to rest. Easier than guessed looks like something coming down.
 */
export function GuessChart({
  sessions,
  shown,
  onPick,
  from,
  to,
  width,
}: {
  sessions: GuessedSession[];
  /** The session the words above are about. */
  shown: number;
  /** A shortcut for fingers. The arrows above do the same. */
  onPick: (index: number) => void;
  /** Dates, for the first and the latest session. */
  from: string;
  to: string;
  width: number;
}) {
  const { color } = useTheme();
  const { axis } = patternWords.guess;
  const slot = Math.min(width / sessions.length, 72);
  const left = (width - slot * sessions.length) / 2;
  const x = (i: number) => left + slot * (i + 0.5);
  const lines: ReactNode = [0, 5, 10].map((r) => (
    <Line key={r} x1={0} x2={width} y1={at(r)} y2={at(r)} stroke={color.line} strokeWidth={1} />
  ));
  return (
    <View style={styles.wrap}>
      <T as="small" tone="inkQuiet">
        {axis.top}
      </T>
      <View
        onStartShouldSetResponder={() => true}
        onResponderRelease={(e) => {
          const i = Math.floor((e.nativeEvent.locationX - left) / slot);
          if (i >= 0 && i < sessions.length) onPick(i);
        }}
      >
        <Svg width={width} height={HEIGHT} pointerEvents="none">
          <Rect
            x={x(shown) - Math.min(slot, 40) / 2}
            y={0}
            width={Math.min(slot, 40)}
            height={HEIGHT}
            rx={10}
            fill={color.brandWash}
          />
          {lines}
          {sessions.map((s, i) => (
            <Session key={s.id} session={s} x={x(i)} />
          ))}
        </Svg>
      </View>
      <T as="small" tone="inkQuiet">
        {axis.bottom}
      </T>
      <Dates from={from} to={to} inset={left} />
    </View>
  );
}

function Session({ session: { guess, peak, end }, x }: { session: GuessedSession; x: number }) {
  const { color } = useTheme();
  return (
    <>
      <Line
        x1={x}
        x2={x}
        y1={at(guess)}
        y2={at(peak)}
        stroke={color.brand}
        strokeOpacity={0.24}
        strokeWidth={9}
      />
      {end !== null && (
        <Line x1={x} x2={x} y1={at(peak)} y2={at(end)} stroke={color.brand} strokeWidth={2} />
      )}
      <Mark kind="guess" x={x} y={at(guess)} />
      {end !== null && <Mark kind="end" x={x} y={at(end)} />}
      <Mark kind="peak" x={x} y={at(peak)} />
    </>
  );
}

const styles = StyleSheet.create({ wrap: { gap: space.xs } });
