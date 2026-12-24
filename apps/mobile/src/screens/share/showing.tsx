import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Screen, Section, Sections, T } from "@/components";
import { space } from "@/theme";
import { SHOWING } from "./messages";
import { Better } from "./quote";
import { useTheirWords } from "./words";

/** Whether to show Clearing to the person they care about, and how. */
export function ShowingScreen() {
  const router = useRouter();
  const { showing: words } = useTheirWords();
  const { when, say, phone, no } = words;
  return (
    <Screen title={words.title} back>
      <Sections>
        <Section title={when.title}>
          {when.body.map((line) => (
            <T key={line}>{line}</T>
          ))}
        </Section>
        <Section title={say.title}>
          <View role="list" style={styles.say}>
            <Better instead={say.instead} say={say.say} />
          </View>
          <T>{words.find}</T>
          <Button
            icon="message-square"
            label={words.send}
            onPress={() => router.push({ pathname: "/share", params: { say: SHOWING } })}
          />
        </Section>
        <Section title={phone.title}>
          {phone.body.map((line) => (
            <T key={line}>{line}</T>
          ))}
        </Section>
        <Section title={no.title}>
          <T>{no.body}</T>
        </Section>
      </Sections>
    </Screen>
  );
}

const styles = StyleSheet.create({ say: { marginBottom: space.m } });
