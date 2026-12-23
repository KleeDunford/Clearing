import { glade, visitorWords } from "@clearing/content/glade";
import type { Visit } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Card, Icon, spoken, T, Tap } from "@/components";
import { space, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";
import { usePlates } from "./parts/plates";

/**
 * Tonight's visitors by name. The first with something to say has the one white card, as the one
 * thing to do; anyone else is a ruled line below.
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
  const { color } = useTheme();
  const lead = here.find((visit) => visit.id === waiting[0]);
  const others = here.filter((visit) => visit !== lead);
  const row = (visit: Visit, leads = false) => (
    <Row
      visit={visit}
      waits={waiting.includes(visit.id)}
      leads={leads}
      onPress={() => onListen(visit.id)}
    />
  );
  return (
    <View style={styles.list}>
      {lead && <Card style={styles.lead}>{row(lead, true)}</Card>}
      {others.length > 0 && (
        <View role="list">
          {others.map((visit, i) => (
            <View
              key={visit.id}
              role="listitem"
              style={i > 0 && { borderTopWidth: 1, borderTopColor: color.line }}
            >
              {row(visit)}
            </View>
          ))}
        </View>
      )}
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
  const { color } = useTheme();
  const { narrow } = usePlates();
  if (!isVisitor(visitorId)) return null;
  const { name, character } = visitorWords(visitorId);
  const listen = glade.visitors.listen(visitorId);
  const line = !waits ? character : seenAt ? glade.visitors.asking : glade.visitors.unread;
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken(listen, line)} style={styles.row}>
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
  list: { gap: space.s },
  lead: { padding: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.m },
  words: { flex: 1, gap: 2 },
});
