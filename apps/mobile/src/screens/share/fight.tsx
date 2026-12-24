import { dayPartFor, lineFor } from "@clearing/core";
import { lookedAt, someoneForMe, visitStage } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Columns, Line, Lines, More, Screen, Section, Sections, T } from "@/components";
import { Spot } from "@/components/art";
import { commit, store, useData, useNow, useToday } from "@/data";
import { Items } from "@/screens/course/blocks/reading";
import { useHelpPages } from "@/screens/help/pages";
import { now } from "@/services/clock";
import { gap, space } from "@/theme";
import { MessageRows } from "./phrasebook";
import { useTheirWords } from "./words";

/**
 * The evening after it went wrong. A line for them, then something short to send, then what to try
 * next time. Nothing is asked. That it was opened is kept, so that Today has it at hand for a week.
 */
export function FightScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const talk = useHelpPages().list.find((line) => line.id === "talk");
  const name = someoneForMe(data);
  const { fight: words, today: rows, art } = useTheirWords();
  const { send, nextTime, mend, you } = words;
  const moment = useNow();
  const person = dayPartFor(moment) === "night" ? you.personLate : you.person;
  const over = ["after", "over"].includes(visitStage(data, moment));
  const hurt = () => router.push({ pathname: "/help", params: { need: "hurt" } });
  useEffect(() => {
    const changes = lookedAt(store.getData(), "fight", now());
    if (changes.length) void commit(changes);
  }, []);
  return (
    <Screen title={words.title} back wide>
      <View style={styles.forYou}>
        <Spot name="wave" size={72} trim />
        <T as="heading" accessibilityRole="text">
          {lineFor(words.forYou, today)}
        </T>
      </View>
      <Columns>
        <Sections>
          <Section title={send.title} note={send.note}>
            <MessageRows group="fight" />
          </Section>
          <Section title={you.title} note={name ? person(name) : undefined}>
            <Lines>
              {talk ? (
                <Line
                  icon="message-circle"
                  title={talk.title}
                  detail={talk.detail}
                  onPress={() => router.push({ pathname: "/help", params: { need: "talk" } })}
                />
              ) : null}
              <Line icon="life-buoy" {...you.hurt} onPress={hurt} />
            </Lines>
          </Section>
        </Sections>
        <View style={styles.next}>
          <Section title={nextTime.title}>
            <Items block={{ type: "items", items: nextTime.items }} />
          </Section>
          <More label={mend.title}>
            <Items block={{ type: "items", numbered: true, items: mend.steps }} />
          </More>
          <Lines>
            <Line spot={art.room} {...rows.room} onPress={() => router.push("/share/room")} />
            <Line
              spot={art.visit}
              title={over ? rows.visit.been : rows.visit.title}
              detail={rows.visit.detail}
              onPress={() => router.push("/share/visit")}
            />
          </Lines>
        </View>
      </Columns>
    </Screen>
  );
}

const styles = StyleSheet.create({
  forYou: { gap: space.m, marginBottom: gap.group - space.l },
  next: { gap: space.l },
});
