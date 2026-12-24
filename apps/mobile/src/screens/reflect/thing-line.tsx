import { reflect } from "@clearing/content/reflect";
import { StyleSheet, View } from "react-native";
import { Icon, spoken, T, Tap, useSay } from "@/components";
import { radius, space, useTheme } from "@/theme";

/**
 * One thing, written down. Tapping the words opens it, and the X takes it off. What they told the
 * app another time has neither: it is there to be seen.
 */
export function ThingLine({
  what,
  how,
  onOpen,
  onRemove,
}: {
  what: string;
  how: string;
  onOpen?: () => void;
  onRemove?: () => void;
}) {
  const { color } = useTheme();
  const inside = (
    <>
      <T as="strong">{what}</T>
      {how ? (
        <T as="small" tone="inkSoft">
          {how}
        </T>
      ) : null}
    </>
  );
  return (
    <View style={[styles.line, { borderBottomColor: color.line }]}>
      {onOpen ? (
        <Tap
          onPress={onOpen}
          accessibilityLabel={spoken(what, how)}
          accessibilityHint={reflect.changeItem}
          style={styles.words}
        >
          {inside}
        </Tap>
      ) : (
        <View style={styles.words}>{inside}</View>
      )}
      {onRemove ? <Remove what={what} onPress={onRemove} /> : null}
    </View>
  );
}

/** Something the app knows about the day, in a sentence. */
export function SaidLine({ children }: { children: string }) {
  const { color } = useTheme();
  return (
    <View style={[styles.line, { borderBottomColor: color.line }]}>
      <T style={styles.words}>{children}</T>
    </View>
  );
}

/**
 * Where a line was before it was taken off. It holds the place, so the next line doesn't move up
 * under a finger that taps twice, and it can bring the line back.
 */
export function TakenOff({ what, onPutBack }: { what: string; onPutBack: () => void }) {
  const { color } = useTheme();
  useSay(reflect.removed(what));
  return (
    <View style={[styles.line, { borderBottomColor: color.line }]}>
      <View style={styles.words}>
        <T as="small" tone="inkSoft">
          {reflect.removed(what)}
        </T>
        <Tap onPress={onPutBack} style={styles.putBack}>
          <T as="label" tone="brand">
            {reflect.putBack}
          </T>
        </Tap>
      </View>
    </View>
  );
}

export function Remove({ what, onPress }: { what: string; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Tap onPress={onPress} accessibilityLabel={reflect.removeItem(what)} style={styles.remove}>
      <Icon name="x" color={color.inkSoft} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1 },
  words: { flex: 1, justifyContent: "center", paddingVertical: space.m },
  putBack: { alignSelf: "flex-start", justifyContent: "center" },
  remove: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
});
