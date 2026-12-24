import { glade, visitorWords } from "@clearing/content/glade";
import { partOf } from "@clearing/core";
import type { Visit } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Card, Icon, Line, spoken, T, Tap } from "@/components";
import { space, useDrawing, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";
import { usePlates } from "./parts/plates";

/** The visitor who has something to say. They have the one white card, as the one thing to do. */
export function Leading({ visit, onPress }: { visit: Visit; onPress: () => void }) {
  const { color } = useTheme();
  const { narrow } = usePlates();
  const { visitorId, chapter, line, seenAt } = visit;
  if (!isVisitor(visitorId)) return null;
  const { character, title } = visitorWords(visitorId);
  const label = glade.visitors.read(visit);
  // What it opens: which part of which story.
  const says = seenAt
    ? glade.visitors.asking
    : line === undefined
      ? glade.stories.next(title, chapter + 1)
      : character;
  return (
    <Card style={styles.card}>
      <Tap onPress={onPress} accessibilityLabel={spoken(label, says)} style={styles.row}>
        <VisitorPortrait id={visitorId} size={narrow ? 64 : 80} part={partOf(visit)} />
        <View style={styles.words}>
          <T as="strong">{label}</T>
          <T as="small" tone="inkSoft">
            {says}
          </T>
        </View>
        {!narrow && <Icon name="chevron-right" color={color.brand} />}
      </Tap>
    </Card>
  );
}

/** Anyone else who is here, as one line of a list. */
export function AlsoHere({
  visit,
  waits,
  onPress,
}: {
  visit: Visit;
  /** They still have something to say or to ask. */
  waits: boolean;
  onPress: () => void;
}) {
  const { row } = useDrawing();
  const { visitorId, seenAt } = visit;
  if (!isVisitor(visitorId)) return null;
  const { name, character } = visitorWords(visitorId);
  const { unread, asking } = glade.visitors;
  return (
    <Line
      art={<VisitorPortrait id={visitorId} size={row} part={partOf(visit)} />}
      title={name}
      detail={!waits ? character : seenAt ? asking : unread}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  card: { padding: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.m },
  words: { flex: 1, gap: 2 },
});
