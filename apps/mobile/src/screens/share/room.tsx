import { helpFor } from "@clearing/content/help";
import { someoneForMe } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Line, Lines, Screen, Section, Sections, T } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { People } from "@/screens/help/page";
import { space, useDrawing } from "@/theme";
import { Quote, Quotes } from "./quote";
import { useTheirWords } from "./words";

/** The numbers are the ones Help has, from one place. */
const numbers = helpFor("supporter").flatMap(({ resources }) => resources);
const FAMILY = numbers.filter(({ id }) => id === "nami-family");
const HURT = numbers.filter(({ id }) => id === "hotline");

/**
 * /share/room: needing room, or time away. What they may do, how to say it, and who to talk it over
 * with. It pushes neither way, and that it was opened is kept nowhere.
 */
export function NeedingRoomScreen() {
  const router = useRouter();
  const { room, art, moments } = useTheirWords();
  const name = someoneForMe(useData());
  const { spot } = useDrawing();
  const more = moments.find(({ id }) => id === "room");
  return (
    <Screen title={room.title} back>
      <Spot name={art.room} size={spot} trim />
      <Sections>
        <View style={styles.body}>
          {room.body.map((line) => (
            <T key={line}>{line}</T>
          ))}
        </View>
        <Section title={room.say.title}>
          <Quotes>
            {room.say.lines.map(({ over, say }) => (
              <Quote key={over} over={over}>
                {say}
              </Quote>
            ))}
          </Quotes>
          {more ? (
            <View style={styles.more}>
              <Lines>
                <Line
                  title={more.title}
                  spot="chairs"
                  onPress={() => router.push({ pathname: "/share", params: { moment: more.id } })}
                />
              </Lines>
            </View>
          ) : null}
        </Section>
        <Section title={room.talk.title}>
          {name ? <T>{room.talk.person(name)}</T> : null}
          <T>{room.talk.body}</T>
          <People resources={FAMILY} level={3} ruledFirst />
        </Section>
        <Section title={room.hurt.title}>
          <T>{room.hurt.body}</T>
          <People resources={HURT} level={3} ruledFirst />
        </Section>
      </Sections>
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { gap: space.m }, more: { marginTop: space.s } });
