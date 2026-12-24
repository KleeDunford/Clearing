import { CLEARING_ADDRESS } from "@clearing/content/supporter";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Screen, Section, Sections, T } from "@/components";
import { Spot } from "@/components/art";
import { gap, space, useDrawing } from "@/theme";
import { SHOWING } from "./messages";
import { Better } from "./quote";
import { useTheirWords } from "./words";

/**
 * /share/showing: whether to show the person they care about something, and how. While nobody else
 * can get Clearing it is one page for their eyes, at /share/showing?page=1, and no message names it.
 */
export function ShowingScreen() {
  const router = useRouter();
  const { page } = useLocalSearchParams<{ page?: string }>();
  const { showing } = useTheirWords();
  if (page) return <TheirEyes />;
  const { app } = showing;
  const words = CLEARING_ADDRESS ? app : showing;
  const { when, say, phone, no } = words;
  return (
    <Screen title={words.title} lede={CLEARING_ADDRESS ? undefined : showing.lede} back>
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
          {CLEARING_ADDRESS ? (
            <>
              <T>{app.find(CLEARING_ADDRESS)}</T>
              <Button
                icon="message-square"
                label={app.send}
                onPress={() => router.push({ pathname: "/share", params: { say: SHOWING } })}
              />
            </>
          ) : (
            <Button label={showing.open} onPress={() => router.push("/share/showing?page=1")} />
          )}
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

/**
 * The page the other person reads. It has a way to close it and no other: even Help speaks to the
 * one whose phone this is.
 */
function TheirEyes() {
  const router = useRouter();
  const { title, body, key, end } = useTheirWords().showing.page;
  const { page } = useDrawing();
  const close = () => (router.canGoBack() ? router.back() : router.replace("/share/showing"));
  return (
    <Screen title={title} onClose={close} noHelp>
      <Spot name="quilt" size={page} trim />
      <View style={styles.page}>
        {body.map((line) => (
          <T key={line}>{line}</T>
        ))}
        <T as="strong">{key}</T>
        <T>{end}</T>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ say: { marginBottom: space.m }, page: { gap: gap.under } });
