import { roomWords } from "@clearing/content/rooms";
import { StyleSheet, View } from "react-native";
import { chosenLook, Icon, say, T, Tap, useGroupKeys } from "@/components";
import { radius, size, space, useTheme } from "@/theme";

/**
 * Steps to put on a list. A plus adds one and it then says "Added". There are no ticks here: on
 * the lists themselves a tick means done. Every line stays, also when it is taken off again.
 */
export function StepIdeas({
  label,
  steps,
  added,
  onChange,
}: {
  /** Read out before them. */
  label: string;
  steps: readonly string[];
  added: readonly string[];
  onChange: (step: string, added: boolean) => void;
}) {
  const { color, textScale } = useTheme();
  const words = roomWords.room.addStep;
  const group = useGroupKeys();
  return (
    <View ref={group} role="group" accessibilityLabel={label}>
      {steps.map((step, i) => {
        const on = added.includes(step);
        return (
          <Tap
            key={step}
            onPress={() => {
              onChange(step, !on);
              say(on ? words.off : words.added);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={step}
            style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
          >
            {on ? <View style={[styles.on, chosenLook(color, true)]} /> : null}
            <T style={styles.words}>{step}</T>
            {/* As wide either way, so the words stay where they are. */}
            <View style={[styles.end, { width: 58 * textScale }]}>
              {on ? (
                <T as="label" tone="brand">
                  {words.added}
                </T>
              ) : (
                <View style={[styles.plus, { borderColor: color.lineStrong }]}>
                  <Icon name="plus" color={color.brand} />
                </View>
              )}
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 64,
    paddingVertical: space.m,
  },
  on: {
    position: "absolute",
    top: -1,
    bottom: 0,
    left: -space.m,
    right: -space.m,
    borderRadius: radius.field,
    pointerEvents: "none",
  },
  words: { flex: 1 },
  end: { alignItems: "center" },
  plus: {
    width: size.target - 8,
    height: size.target - 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
