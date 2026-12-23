import { glade, thingWords } from "@clearing/content/glade";
import type { GladeView, ThingId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Tap } from "@/components";
import { radius, useTheme } from "@/theme";
import { isThing, Thing } from "./art/characters";
import { capital } from "./parts/thing-list";
import { Bit } from "./picture/bits";

/** The five spots in a row, larger than they are in the picture and easier to touch. */
export function SpotRow({
  spots,
  onThing,
  onOpenSpot,
}: {
  spots: GladeView["spots"];
  onThing: (thingId: ThingId) => void;
  onOpenSpot: () => void;
}) {
  const { isDark } = useTheme();
  return (
    <View style={styles.row}>
      {spots.map((id, i) => {
        const thing = id && isThing(id) ? id : null;
        if (id && !thing) return null;
        return (
          <Tap
            key={i}
            onPress={() => (thing ? onThing(thing) : onOpenSpot())}
            accessibilityLabel={thing ? capital(thingWords(thing).the) : glade.spots.open}
            style={styles.spot}
          >
            {thing ? (
              <Thing id={thing} size={56} onDark={isDark} lit={isDark} />
            ) : (
              <Bit name="openSpotOnPaper" size={56} phase={isDark ? "night" : "day"} />
            )}
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", maxWidth: 420 },
  spot: { alignItems: "center", justifyContent: "flex-end", borderRadius: radius.field },
});
