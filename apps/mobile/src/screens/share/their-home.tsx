import { HOME_ITEMS, homeWords as words, supporterSay } from "@clearing/content/supporter";
import type { HomeItem } from "@clearing/content/supporter";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Columns, Line, Lines, Screen, Section, Sections, T } from "@/components";
import { Items } from "@/screens/course/blocks/reading";
import { useHelpPages } from "@/screens/help/pages";
import { space } from "@/theme";
import { NextRow } from "./next-row";
import { Quote } from "./quote";

/**
 * /share/home: the safety steps for someone who visits. /share/home?look=heaters opens one of them.
 * They are the facts of the person's own safety list. What someone sees in another person's home
 * is theirs to know, so nothing is asked here and nothing is kept.
 */
export function TheirHomeScreen() {
  const { look } = useLocalSearchParams<{ look?: string }>();
  const item = HOME_ITEMS.find((i) => i.id === look);
  return item ? <OnePlace item={item} /> : <Places />;
}

function Places() {
  const router = useRouter();
  const { list } = useHelpPages();
  return (
    <Screen title={words.title} lede={words.lede} back wide>
      <Sections>
        <Columns flow>
          {HOME_ITEMS.map(({ id, name }) => (
            <Line
              key={id}
              title={name}
              onPress={() => router.push({ pathname: "/share/home", params: { look: id } })}
            />
          ))}
        </Columns>
        <Section title={supporterSay.calls}>
          <Lines>
            {list
              .filter(({ id }) => id === "cantWait" || id === "housing")
              .map(({ id, title, detail }) => (
                <Line
                  key={id}
                  icon="phone"
                  title={title}
                  detail={detail}
                  onPress={() => router.push({ pathname: "/help", params: { need: id } })}
                />
              ))}
          </Lines>
        </Section>
      </Sections>
    </Screen>
  );
}

function OnePlace({ item }: { item: HomeItem }) {
  const router = useRouter();
  const next = HOME_ITEMS[HOME_ITEMS.indexOf(item) + 1];
  return (
    <Screen title={item.name} back backTo="/share/home">
      <Sections>
        <View style={styles.look}>
          <T>{item.look}</T>
          {item.also ? <T>{item.also}</T> : null}
        </View>
        <View role="list">
          <Quote over={words.ask}>{item.ask}</Quote>
        </View>
        <Section title={words.you} note={words.first}>
          <Items block={{ type: "items", items: item.you }} />
        </Section>
        <Section title={words.call}>
          <T>{item.call}</T>
        </Section>
      </Sections>
      {next ? (
        <NextRow
          title={next.name}
          onPress={() => router.replace({ pathname: "/share/home", params: { look: next.id } })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ look: { gap: space.m } });
