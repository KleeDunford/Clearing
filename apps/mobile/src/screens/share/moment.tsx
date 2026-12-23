import { PHRASEBOOK, supporterToday } from "@clearing/content/supporter";
import type { Moment } from "@clearing/content/supporter";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { HelpLink, Line, Lines, Screen } from "@/components";
import { useHelpPages } from "@/screens/help/pages";
import { space } from "@/theme";
import { NextRow } from "./next-row";
import { Better, Quotes } from "./quote";

export const findMoment = (id: unknown) => PHRASEBOOK.find((m) => m.id === id);

/** One moment: the words that come out first, quiet and struck through, and better ones, large. */
export function MomentPage({ moment }: { moment: Moment }) {
  const router = useRouter();
  const next = PHRASEBOOK[PHRASEBOOK.indexOf(moment) + 1];
  const danger = moment.id === "safety" || moment.id === "danger";
  return (
    <Screen title={moment.title} lede={moment.tip} back backTo="/share">
      <Quotes>
        {moment.pairs.map((pair) => (
          <Better key={pair.instead} {...pair} />
        ))}
      </Quotes>
      {danger ? <Danger /> : null}
      {moment.id === "badDay" ? <HelpLink /> : null}
      {next ? (
        <NextRow
          title={next.title}
          under={danger}
          onPress={() => router.replace({ pathname: "/share", params: { moment: next.id } })}
        />
      ) : null}
    </Screen>
  );
}

/** Words are not enough about a danger: what to look at, and who to call when they say no. */
function Danger() {
  const router = useRouter();
  const cantWait = useHelpPages().list.find((line) => line.id === "cantWait");
  return (
    <View style={styles.danger}>
      <Lines>
        {cantWait ? (
          <Line
            icon="phone"
            title={cantWait.title}
            detail={cantWait.detail}
            onPress={() => router.push({ pathname: "/help", params: { need: "cantWait" } })}
          />
        ) : null}
        <Line icon="home" {...supporterToday.home} onPress={() => router.push("/share/home")} />
      </Lines>
    </View>
  );
}

const styles = StyleSheet.create({ danger: { marginTop: space.l } });
