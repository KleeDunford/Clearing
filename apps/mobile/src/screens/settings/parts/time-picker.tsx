import { clockLabel, reminders as words } from "@clearing/content/settings";
import { StyleSheet, View } from "react-native";
import { chosenLook, Icon, T, Tap, Tick, useGroupKeys, useHeardOnce } from "@/components";
import { radius, space, type, useTheme } from "@/theme";

const DAY = 24 * 60;
const two = (n: number) => String(n).padStart(2, "0");

/** "20:00" and minutes to add. Goes round at midnight, as a clock does. */
export function addMinutes(time: string, minutes: number): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  const at = (((h * 60 + m + minutes) % DAY) + DAY) % DAY;
  return `${two(Math.floor(at / 60))}:${two(at % 60)}`;
}

/** Big buttons an hour or a quarter of an hour at a time. Nothing to drag, spin or type. */
export function TimePicker({ time, onChange }: { time: string; onChange: (time: string) => void }) {
  const { color } = useTheme();
  const clock = useHeardOnce();
  const halves = useGroupKeys();
  const afternoon = time >= "12:00";
  const [hour = "", minutes = ""] = clockLabel(time).split(/[: ]/);
  const move = (by: number) => () => onChange(addMinutes(time, by));
  return (
    <View style={styles.wrap}>
      <T as="label">{words.time.label}</T>
      <View
        ref={clock}
        role="group"
        accessibilityLabel={words.time.label}
        style={[styles.clock, { backgroundColor: color.card, borderColor: color.line }]}
      >
        <Wheel
          shown={hour}
          up={{ label: words.time.hourLater, onPress: move(60) }}
          down={{ label: words.time.hourEarlier, onPress: move(-60) }}
        />
        <T as="number" aria-hidden>
          :
        </T>
        <Wheel
          shown={minutes}
          up={{ label: words.time.minutesLater, onPress: move(15) }}
          down={{ label: words.time.minutesEarlier, onPress: move(-15) }}
        />
        <View ref={halves} accessibilityRole="radiogroup" style={styles.halves}>
          <Half
            on={!afternoon}
            label={words.time.am}
            spoken={words.time.morning}
            onPress={() => afternoon && onChange(addMinutes(time, 12 * 60))}
          />
          <Half
            on={afternoon}
            label={words.time.pm}
            spoken={words.time.evening}
            onPress={() => !afternoon && onChange(addMinutes(time, 12 * 60))}
          />
        </View>
      </View>
    </View>
  );
}

interface Move {
  label: string;
  onPress: () => void;
}

function Wheel({ shown, up, down }: { shown: string; up: Move; down: Move }) {
  const { textScale } = useTheme();
  return (
    <View style={styles.wheel}>
      <Step {...up} icon="chevron-up" />
      {/* As wide as two digits, so the buttons stay put. The line above says the whole time. */}
      <T as="number" center aria-hidden style={{ minWidth: type.number.size * 1.15 * textScale }}>
        {shown}
      </T>
      <Step {...down} icon="chevron-down" />
    </View>
  );
}

function Step({ label, onPress, icon }: Move & { icon: "chevron-up" | "chevron-down" }) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.step, { backgroundColor: color.brandWash }]}
    >
      <Icon name={icon} size={28} color={color.brand} />
    </Tap>
  );
}

function Half({
  on,
  label,
  spoken,
  onPress,
}: {
  on: boolean;
  label: string;
  spoken: string;
  onPress: () => void;
}) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={spoken}
      style={[styles.half, chosenLook(color, on)]}
    >
      {/* The room for the tick is always there. */}
      <View style={styles.tick}>{on && <Tick size={20} />}</View>
      <T as="strong">{label}</T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  clock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.s,
    borderRadius: radius.card,
    borderWidth: 1,
    paddingVertical: space.m,
    paddingHorizontal: space.s,
  },
  wheel: { alignItems: "center", gap: space.xs },
  step: {
    width: 68,
    height: 56,
    borderRadius: radius.field,
    alignItems: "center",
    justifyContent: "center",
  },
  halves: { gap: space.s, marginLeft: space.s },
  half: {
    flexDirection: "row",
    gap: space.xs,
    minHeight: 60,
    paddingHorizontal: space.s,
    borderRadius: radius.field,
    alignItems: "center",
    justifyContent: "center",
  },
  tick: { width: 20, height: 20 },
});
