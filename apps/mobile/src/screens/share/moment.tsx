import { HOME_ITEMS, PHRASEBOOK, supporterSay, supporterToday } from "@clearing/content/supporter";
import type { Moment, MomentId } from "@clearing/content/supporter";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { HelpLink, Line, Lines, Screen, Section } from "@/components";
import { useHelpPages } from "@/screens/help/pages";
import { space } from "@/theme";
import { NextRow } from "./next-row";
import { Better, Quotes } from "./quote";

export const findMoment = (id: unknown) => PHRASEBOOK.find((m) => m.id === id);

/** One moment: the words that come out first, quiet and struck through, and better ones, large. */
export function MomentPage({ moment }: { moment: Moment }) {
  const router = useRouter();
  const next = PHRASEBOOK[PHRASEBOOK.indexOf(moment) + 1];
  const after = AFTER[moment.id];
  return (
    <Screen title={moment.title} lede={moment.tip} back backTo="/share">
      <Quotes>
        {moment.pairs.map((pair) => (
          <Better key={pair.instead} {...pair} />
        ))}
      </Quotes>
      {after ? <View style={styles.after}>{after}</View> : null}
      {next ? (
        <NextRow
          title={next.title}
          under={!!after && moment.id !== "badDay"}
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
    <Lines>
      {cantWait ? (
        <Line
          icon="phone"
          title={cantWait.title}
          detail={cantWait.detail}
          onPress={() => router.push({ pathname: "/help", params: { need: "cantWait" } })}
        />
      ) : null}
      <Line spot="nightLight" {...supporterToday.home} onPress={() => router.push("/share/home")} />
    </Lines>
  );
}

/** A second heater has come in. There is nothing to win, but there is something to look at. */
function CouldHurt() {
  const router = useRouter();
  const heaters = HOME_ITEMS.find((item) => item.id === "heaters")!;
  const safety = findMoment("safety")!;
  return (
    <Section title={supporterSay.couldHurt}>
      <Lines>
        <Line
          title={heaters.name}
          onPress={() => router.push({ pathname: "/share/home", params: { look: heaters.id } })}
        />
        <Line
          title={safety.title}
          onPress={() => router.push({ pathname: "/share", params: { moment: safety.id } })}
        />
      </Lines>
    </Section>
  );
}

function Fight() {
  const router = useRouter();
  return (
    <Lines>
      <Line spot="wave" {...supporterToday.fight} onPress={() => router.push("/share/fight")} />
    </Lines>
  );
}

/** The day was theirs, and it can be heavy for the one who hears about it. */
function ForYou() {
  const talk = useHelpPages().list.find((line) => line.id === "talk");
  return <HelpLink label={talk?.title} need="talk" />;
}

/** What goes with the words of a moment, under them. */
const AFTER: Partial<Record<MomentId, ReactNode>> = {
  voices: <Fight />,
  safety: <Danger />,
  danger: <Danger />,
  newThing: <CouldHurt />,
  badDay: <ForYou />,
};

const styles = StyleSheet.create({ after: { marginTop: space.l } });
