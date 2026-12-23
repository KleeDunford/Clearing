import { fightWords as words, supporterToday } from "@clearing/content/supporter";
import { lineFor } from "@clearing/core";
import { someoneForMe } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Columns, Line, Lines, More, Screen, Section, Sections, T } from "@/components";
import { Spot } from "@/components/art";
import { useData, useToday } from "@/data";
import { Items } from "@/screens/course/blocks/reading";
import { useHelpPages } from "@/screens/help/pages";
import { gap, space } from "@/theme";
import { MessageRows } from "./phrasebook";
import { useUnsent } from "./unsent";

/**
 * The evening after it went wrong. A line for them, then something short to send, then what to try
 * next time. Nothing is asked and nothing is kept.
 */
export function FightScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const talk = useHelpPages().list.find((line) => line.id === "talk");
  const name = someoneForMe(data);
  const { send, nextTime, mend, you } = words;
  useUnsent();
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
          <Section title={you.title} note={name ? you.person(name) : undefined}>
            <Lines>
              {talk ? (
                <Line
                  icon="message-circle"
                  title={talk.title}
                  detail={talk.detail}
                  onPress={() => router.push({ pathname: "/help", params: { need: "talk" } })}
                />
              ) : null}
              <Line icon="life-buoy" {...you.hurt} onPress={() => router.push("/help")} />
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
            <Line
              spot="door"
              {...supporterToday.before}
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
