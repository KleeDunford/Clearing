import { glade, visitorWords } from "@clearing/content/glade";
import { openOffer } from "@clearing/core";
import type { Visit } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { useData } from "@/data";
import { radius, space, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";

/** Tonight's visitors by name. Whoever has something to say comes on a warmer piece of paper. */
export function WhoIsHere({
  here,
  onListen,
}: {
  here: readonly Visit[];
  onListen: (visitId: string) => void;
}) {
  const data = useData();
  return (
    <View style={styles.list}>
      {here.map((visit) => {
        const words =
          visit.seenAt === null
            ? glade.visitors.unread
            : openOffer(data, visit)
              ? glade.visitors.asking
              : null;
        return <Row key={visit.id} visit={visit} says={words} onPress={() => onListen(visit.id)} />;
      })}
    </View>
  );
}

function Row({
  visit: { visitorId },
  says,
  onPress,
}: {
  visit: Visit;
  says: string | null;
  onPress: () => void;
}) {
  const { color } = useTheme();
  if (!isVisitor(visitorId)) return null;
  const { name, character } = visitorWords(visitorId);
  const listen = glade.visitors.listen(visitorId);
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={`${listen}. ${says ?? character}`}
      style={[
        styles.row,
        says ? { backgroundColor: color.brandWash, paddingHorizontal: space.m } : styles.plain,
      ]}
    >
      <VisitorPortrait id={visitorId} size={says ? 76 : 64} />
      <View style={styles.words}>
        <T as={says ? "strong" : "strong"}>{says ? listen : name}</T>
        <T as="small" tone="inkSoft">
          {says ?? character}
        </T>
      </View>
      <Icon name="chevron-right" color={says ? color.brand : color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    paddingVertical: space.m,
    borderRadius: radius.card,
  },
  plain: { paddingVertical: space.xs },
  words: { flex: 1, gap: 2 },
});
