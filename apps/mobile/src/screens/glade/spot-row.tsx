import { thingWords } from "@clearing/content/glade";
import type { GladeView, ThingId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Tap } from "@/components";
import { radius, useTheme } from "@/theme";
import { isThing, Thing } from "./art/characters";
import { capital } from "./parts/thing-list";
import { Bit } from "./picture/bits";

/**
 * The five spots in a row, larger than they are in the picture and easier to touch. An open one is
 * a drawing: there is nothing to do with it, and the line above says how many there are.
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
      {spots.map((id, i) => {
        if (!id)
          return <Bit key={i} name="openSpotOnPaper" size={56} phase={isDark ? "night" : "day"} />;
        return isThing(id) ? (
          <Tap
            key={i}
            onPress={() => onThing(id)}
            accessibilityLabel={capital(thingWords(id).the)}
            style={styles.spot}
          >
            <Thing id={id} size={56} onDark={isDark} lit={isDark} />
          </Tap>
        ) : null;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", maxWidth: 420 },
  spot: { alignItems: "center", justifyContent: "flex-end", borderRadius: radius.field },
});
