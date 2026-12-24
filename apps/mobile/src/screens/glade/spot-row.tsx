import { thingWords } from "@clearing/content/glade";
import type { GladeView, ThingId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Tap } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { isThing, Thing } from "./art/characters";
import { capital } from "./parts/thing-list";

/**
 * What visitors have left by the spring, larger than it is in the picture and easier to touch. A
 * place with nothing in it isn't shown: it would look like one that is waiting to be filled.
 */
export function SpotRow({
  spots,
  onThing,
}: {
  spots: GladeView["spots"];
  onThing: (thingId: ThingId) => void;
}) {
  const { isDark } = useTheme();
  return (
    <View style={styles.row}>
      {spots.map((id) =>
        id && isThing(id) ? (
          <Tap
            key={id}
            onPress={() => onThing(id)}
            accessibilityLabel={capital(thingWords(id).the)}
            style={styles.spot}
          >
            <Thing id={id} size={56} onDark={isDark} lit={isDark} />
          </Tap>
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.m },
  spot: { alignItems: "center", justifyContent: "flex-end", borderRadius: radius.field },
});
