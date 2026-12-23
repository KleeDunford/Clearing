import { glade, visitorWords } from "@clearing/content/glade";
import type { Visit } from "@clearing/core";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";

/**
 * Tonight's visitors by name. The first with something to say comes on a warmer piece of paper, as
 * the one thing to do; anyone else is a line below.
 */
export function WhoIsHere({
  here,
  waiting,
  onListen,
}: {
  here: readonly Visit[];
  waiting: readonly string[];
  onListen: (visitId: string) => void;
}) {
  return (
    <View style={styles.list}>
      {here.map((visit) => (
        <Row
          key={visit.id}
          visit={visit}
          waits={waiting.includes(visit.id)}
          leads={visit.id === waiting[0]}
          onPress={() => onListen(visit.id)}
        />
      ))}
    </View>
  );
}

function Row({
  visit: { visitorId, seenAt },
  waits,
  leads,
  onPress,
}: {
  visit: Visit;
  waits: boolean;
  leads: boolean;
  onPress: () => void;
}) {
  const { color, textScale } = useTheme();
  // Large words on a narrow phone need the arrow's room more than the arrow does.
  const narrow = useWindowDimensions().width / textScale < 300;
  if (!isVisitor(visitorId)) return null;
  const { name, character } = visitorWords(visitorId);
  const listen = glade.visitors.listen(visitorId);
  const line = !waits ? character : seenAt ? glade.visitors.asking : glade.visitors.unread;
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={`${listen}. ${line}`}
      style={[styles.row, leads && [styles.leads, { backgroundColor: color.brandWash }]]}
    >
      <VisitorPortrait id={visitorId} size={leads && !narrow ? 80 : 64} />
      <View style={styles.words}>
        <T as="strong">{leads ? listen : name}</T>
        <T as="small" tone="inkSoft">
          {line}
        </T>
      </View>
      {!narrow && <Icon name="chevron-right" color={leads ? color.brand : color.inkQuiet} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    paddingVertical: space.xs,
    borderRadius: radius.card,
  },
  leads: { paddingHorizontal: space.m, paddingVertical: space.m },
  words: { flex: 1, gap: 2 },
});
