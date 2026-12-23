import { lessonWords } from "@clearing/content/learn";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Button, Icon, T, Tap, useReveal } from "@/components";
import { Enter, StepSwap } from "@/components/motion";
import { ScrollToTop } from "@/components/step";
import { radius, space, useTheme } from "@/theme";
import { useAnnounce } from "../use-announce";
import { useShort } from "../use-short";
import type { SortGame } from "../use-sort-game";

const words = lessonWords.game;

/** One thing at a time on the table, and piles to put it in. Every pile is a fine answer. */
export function SortGameTable({ game }: { game: SortGame }) {
  const { block, at, pile } = game;
  const short = useShort();
  const four = block.piles.length > 3;
  // Lower on a small phone, so that what is said about a thing stays in sight.
  const minHeight = four || short ? 76 : 104;
  useAnnounce(pile ? block.things[at]?.note : undefined);
  const note = useReveal(!!pile);
  if (game.over) return <Piles game={game} />;
  const thing = block.things[at]!;
  return (
    <View style={styles.game}>
      {game.opening ? <T>{block.prompt}</T> : null}
      {/* Each thing slides in and is read out. The screen stays where it is, on the trays. */}
      <ScrollToTop value={null}>
        <StepSwap stepKey={at}>
          <Thing
            name={thing.name}
            count={words.progress(at + 1, block.things.length)}
            short={short}
          />
        </StepSwap>
      </ScrollToTop>
      <View accessibilityRole="radiogroup" accessibilityLabel={words.piles} style={styles.trays}>
        {block.piles.map((name) => (
          <Tray
            key={name}
            name={name}
            slips={game.piles.filter((p) => p === name).length}
            chosen={name === pile}
            style={[{ minHeight }, four && styles.half]}
            onPress={() => game.put(name)}
          />
        ))}
      </View>
      <View ref={note} accessibilityLiveRegion="polite">
        {pile ? (
          <Enter key={at}>
            <T>{thing.note}</T>
          </Enter>
        ) : null}
      </View>
    </View>
  );
}

function Thing({ name, count, short }: { name: string; count: string; short: boolean }) {
  const { color } = useTheme();
  return (
    <View
      style={[
        styles.thing,
        short && styles.shortThing,
        { backgroundColor: color.card, borderColor: color.line, shadowColor: color.shadow },
      ]}
    >
      <T as="small" tone="inkQuiet">
        {count}
      </T>
      <T as="heading" center>
        {name}
      </T>
    </View>
  );
}

/** A tray. Each thing put in it leaves a slip of paper, so the pile can be seen to grow. */
function Tray({
  name,
  slips,
  chosen,
  style,
  onPress,
}: {
  name: string;
  slips: number;
  chosen: boolean;
  style: StyleProp<ViewStyle>;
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
        style,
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
      <T as="label" center>
        {name}
      </T>
      {chosen && (
        <View style={styles.check}>
          <Icon name="check" size={18} color={color.brand} />
        </View>
      )}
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
  shortThing: { minHeight: 88, padding: space.m, marginVertical: 0 },
  trays: { flexDirection: "row", flexWrap: "wrap", gap: space.s + 2 },
  tray: {
    flexGrow: 1,
    flexBasis: "28%",
    borderWidth: 1.5,
    borderRadius: radius.field,
    paddingHorizontal: space.xs,
    paddingVertical: space.m,
    justifyContent: "flex-end",
    gap: space.s,
  },
  // Four piles go two by two.
  half: { flexBasis: "45%" },
  slips: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  // Narrow enough to stay clear of the check on a small phone.
  slip: { width: 34, height: 8, borderWidth: 1, borderRadius: 2, marginTop: -2 },
  check: { position: "absolute", top: 5, right: 5 },
  pile: { borderTopWidth: 1, paddingVertical: space.m, gap: 2 },
});
