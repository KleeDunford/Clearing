import { lessonWords } from "@clearing/content/learn";
import { StyleSheet, View } from "react-native";
import { Button, Icon, T, Tap } from "@/components";
import { Enter } from "@/components/motion";
import { radius, space, useTheme } from "@/theme";
import type { SortGame } from "../use-sort-game";

const words = lessonWords.game;

/** One thing at a time on the table, and piles to put it in. Every pile is a fine answer. */
export function SortGameTable({ game }: { game: SortGame }) {
  const { block, at, pile } = game;
  if (game.over) return <Piles game={game} />;
  const thing = block.things[at]!;
  return (
    <View style={styles.game}>
      {game.opening ? <T>{block.prompt}</T> : null}
      <Thing key={at} name={thing.name} count={words.progress(at + 1, block.things.length)} />
      <View accessibilityRole="radiogroup" accessibilityLabel={words.piles} style={styles.trays}>
        {block.piles.map((name) => (
          <Tray
            key={name}
            name={name}
            slips={game.piles.filter((p) => p === name).length}
            chosen={name === pile}
            half={block.piles.length > 3}
            onPress={() => game.put(name)}
          />
        ))}
      </View>
      <View accessibilityLiveRegion="polite">
        {pile ? (
          <Enter key={at}>
            <T>{thing.note}</T>
          </Enter>
        ) : null}
      </View>
    </View>
  );
}

function Thing({ name, count }: { name: string; count: string }) {
  const { color } = useTheme();
  return (
    <Enter>
      <View
        style={[
          styles.thing,
          { backgroundColor: color.card, borderColor: color.line, shadowColor: color.shadow },
        ]}
      >
        <T as="small" tone="inkQuiet">
          {count}
        </T>
        <T as="heading" center accessibilityRole="text">
          {name}
        </T>
      </View>
    </Enter>
  );
}

/** A tray. Each thing put in it leaves a slip of paper, so the pile can be seen to grow. */
function Tray({
  name,
  slips,
  chosen,
  half,
  onPress,
}: {
  name: string;
  slips: number;
  chosen: boolean;
  /** Four piles go two by two. */
  half: boolean;
  onPress: () => void;
}) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      aria-checked={chosen}
      accessibilityLabel={name}
      style={[
        styles.tray,
        half && styles.half,
        {
          backgroundColor: chosen ? color.brandWash : color.wash,
          borderColor: chosen ? color.brand : color.lineStrong,
        },
      ]}
    >
      <View style={styles.slips}>
        {Array.from({ length: slips }, (_, i) => (
          <Enter key={i}>
            <View
              style={[
                styles.slip,
                {
                  backgroundColor: color.card,
                  borderColor: color.lineStrong,
                  transform: [{ rotate: `${[-2, 1.5, -1, 2.5][i % 4]}deg` }],
                },
              ]}
            />
          </Enter>
        ))}
      </View>
      <View style={styles.trayName}>
        {chosen && <Icon name="check" size={18} color={color.brand} />}
        <T as="label" center style={styles.trayWords}>
          {name}
        </T>
      </View>
    </Tap>
  );
}

/** The end: what went where, and one thing to say about it. */
function Piles({ game }: { game: SortGame }) {
  const { color } = useTheme();
  const { block } = game;
  return (
    <View style={styles.game}>
      <T>{block.done}</T>
      <View>
        {block.piles.map((pile) => {
          const things = block.things.filter((_, i) => game.piles[i] === pile);
          return (
            <View key={pile} style={[styles.pile, { borderTopColor: color.line }]}>
              <T as="label">{pile}</T>
              <T tone="inkSoft">{things.map((t) => t.name).join("\n") || words.empty}</T>
            </View>
          );
        })}
      </View>
      <Button kind="quiet" icon="rotate-ccw" label={words.again} onPress={game.again} />
    </View>
  );
}

const styles = StyleSheet.create({
  game: { gap: space.l },
  thing: {
    minHeight: 124,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    padding: space.l,
    borderRadius: 6,
    borderWidth: 1,
    marginHorizontal: space.l,
    marginVertical: space.s,
    transform: [{ rotate: "-1deg" }],
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  trays: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  tray: {
    flexGrow: 1,
    flexBasis: "28%",
    minHeight: 104,
    borderWidth: 1.5,
    borderRadius: radius.field,
    paddingHorizontal: space.s,
    paddingVertical: space.m,
    justifyContent: "flex-end",
    gap: space.s,
  },
  half: { flexBasis: "45%" },
  slips: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  slip: { width: 44, height: 8, borderWidth: 1, borderRadius: 2, marginTop: -2 },
  trayName: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 },
  trayWords: { flexShrink: 1 },
  pile: { borderTopWidth: 1, paddingVertical: space.m, gap: 2 },
});
