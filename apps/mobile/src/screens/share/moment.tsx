import { PHRASEBOOK, supporterSay } from "@clearing/content/supporter";
import type { Moment, PhrasePair } from "@clearing/content/supporter";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { HelpLink, Icon, Screen, T, Tap } from "@/components";
import { space, useTheme } from "@/theme";

export const findMoment = (id: unknown) => PHRASEBOOK.find((m) => m.id === id);

/** One moment: the words that come out first, quiet and struck through, and better ones, large. */
export function MomentPage({ moment }: { moment: Moment }) {
  const router = useRouter();
  const { color } = useTheme();
  const next = PHRASEBOOK[PHRASEBOOK.indexOf(moment) + 1];
  return (
    <Screen title={moment.title} back backTo="/share">
      <T tone="inkSoft">{moment.tip}</T>
      <View role="list" style={styles.pairs}>
        {moment.pairs.map((pair) => (
          <Pair key={pair.instead} pair={pair} />
        ))}
      </View>
      {moment.id === "safety" || moment.id === "badDay" ? <HelpLink /> : null}
      {next ? (
        <Tap
          onPress={() => router.replace({ pathname: "/share", params: { moment: next.id } })}
          accessibilityLabel={`${supporterSay.next}: ${next.title}`}
          style={[styles.next, { borderTopColor: color.line }]}
        >
          <View style={styles.nextWords}>
            <T as="small" tone="inkSoft">
              {supporterSay.next}
            </T>
            <T as="strong">{next.title}</T>
          </View>
          <Icon name="chevron-right" color={color.inkQuiet} />
        </Tap>
      ) : null}
    </Screen>
  );
}

function Pair({ pair: { instead, say } }: { pair: PhrasePair }) {
  const { color } = useTheme();
  const words = supporterSay;
  return (
    <View
      role="listitem"
      accessible
      accessibilityLabel={`${words.instead}: ${instead} ${words.say}: ${say}`}
      style={styles.pair}
    >
      <T as="small" tone="inkQuiet">
        {`${words.instead} `}
        <Text style={[styles.struck, { textDecorationColor: color.lineStrong }]}>{instead}</Text>
      </T>
      <T as="heading" accessibilityRole="text">
        {`“${say}”`}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  pairs: { gap: space.xl + 4, marginTop: space.s },
  pair: { gap: 6 },
  struck: { textDecorationLine: "line-through" },
  next: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderTopWidth: 1,
    paddingTop: space.l,
    marginTop: space.l,
  },
  nextWords: { flex: 1 },
});
