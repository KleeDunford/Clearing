import { safetyWords } from "@clearing/content/safety";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Notice, say, Screen, T, TickList } from "@/components";
import { SAFETY_PLACES, safetyOf } from "@clearing/core";
import { useData, useToday } from "@/data";
import { canPrint, printText } from "@/services/print";
import { canShare, copyText, shareText } from "@/services/share";
import { gap, space } from "@/theme";
import { asText, listToSend } from "./send-text";

const words = safetyWords.send;

/** "Send or print this list", or without the printing where there is none. */
export const sendTitle = () => (canPrint() ? words.title : words.titleSend);

/** /safety/send: the list as somebody else will read it, before it goes anywhere. */
export function SendListScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const [working, setWorking] = useState(true);
  const [outcome, setOutcome] = useState<"copied" | "failed" | "copyFailed" | null>(null);
  const whole = listToSend(data, today, true);
  const list = listToSend(data, today, working);
  const text = asText(list);
  const menu = canShare();
  const { answers } = safetyOf(data);
  const unasked = SAFETY_PLACES.filter((item) => !answers[item]).length;
  const answer = <Button label={words.answer} onPress={() => router.push("/safety?ask=rest")} />;

  if (!whole.parts.length)
    return (
      <Screen title={sendTitle()} back backTo="/safety">
        <T>{words.empty}</T>
        {unasked ? (
          answer
        ) : (
          <Button label={words.open} onPress={() => router.dismissTo("/safety")} />
        )}
      </Screen>
    );

  const copy = async () => {
    const copied = await copyText(text);
    setOutcome(copied ? "copied" : "copyFailed");
    if (copied) say(words.copied);
  };
  const share = async () => {
    const result = await shareText(text);
    setOutcome(result === "copied" || result === "failed" ? result : null);
  };
  // Half a list is not one to hold out to a landlord. They can still send it as it is.
  const empty = unasked > SAFETY_PLACES.length / 2;
  const isWorking = whole.parts.some((part) => part.title === words.working);
  const isRight = whole.parts.some((part) => part.title === words.right);

  return (
    <Screen title={sendTitle()} lede={words.lede} back backTo="/safety">
      <Card>
        <T as="heading" accessibilityRole="text" selectable>
          {list.heading}
        </T>
        {list.parts.map(({ title, lines }) => (
          <View key={title} style={styles.part}>
            <T as="strong">{title}</T>
            {lines.map((line) => (
              <T key={line} selectable>
                {line}
              </T>
            ))}
          </View>
        ))}
      </Card>
      {isWorking && isRight ? (
        <TickList
          label={words.withWorking}
          options={[{ value: "working", label: words.withWorking }]}
          value={working ? ["working"] : []}
          onChange={(on) => {
            setWorking(on.length > 0);
            setOutcome(null);
          }}
        />
      ) : null}
      <T as="small" tone="inkSoft">
        {words.unasked}
      </T>
      {empty ? <T>{words.mostlyEmpty}</T> : null}
      <View style={styles.buttons}>
        {empty ? answer : null}
        {menu ? (
          <Button
            icon="send"
            kind={empty ? "secondary" : "primary"}
            label={words.share}
            onPress={share}
          />
        ) : null}
        {canPrint() ? (
          <Button
            icon="printer"
            kind={menu || empty ? "secondary" : "primary"}
            label={words.print}
            onPress={() => setOutcome(printText(text) ? null : "failed")}
          />
        ) : null}
        <Button icon="copy" kind="secondary" label={words.copy} onPress={copy} />
      </View>
      {outcome === "copied" ? <Notice kind="good">{words.copied}</Notice> : null}
      {outcome === "failed" || outcome === "copyFailed" ? (
        <Notice kind="problem">{words[outcome]}</Notice>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  part: { gap: space.xs, marginTop: space.s },
  buttons: { gap: gap.under },
});
