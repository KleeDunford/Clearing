import { share } from "@clearing/content/share";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, Notice, Screen, T } from "@/components";
import { StepSwap } from "@/components/motion";
import { canShare, copyText, shareText } from "@/services/share";
import { space } from "@/theme";
import { Sent } from "./sent";
import { recall, remember } from "./unsent";

type Outcome = "empty" | "copied" | "failed" | "copyFailed";

/** The whole message, theirs to change, and the two ways to send it. */
export function Composer({ say, start }: { say: string; start: string }) {
  const [text, setText] = useState(() => recall(say) ?? start);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sent, setSent] = useState(false);
  const words = share.edit;
  const menu = canShare();

  const change = (value: string) => {
    setText(value);
    remember(say, value);
    setOutcome(null);
  };
  const send = async () => {
    if (!text.trim()) return setOutcome("empty");
    const result = await shareText(text);
    if (result === "shared") {
      setOutcome(null);
      setSent(true);
    } else setOutcome(result === "dismissed" ? null : result);
  };
  const copy = async () => {
    if (!text.trim()) return setOutcome("empty");
    setOutcome((await copyText(text)) ? "copied" : "copyFailed");
  };

  return (
    <StepSwap stepKey={sent ? "sent" : "write"} direction={sent ? "forward" : "back"}>
      {sent ? (
        <Sent onBack={() => setSent(false)} onDone={() => remember(say, "")} />
      ) : (
        <Screen title={words.title} back backTo="/share">
          <Field
            label={words.field}
            accessibilityLabel={words.title}
            help={words.help}
            value={text}
            onChangeText={change}
            error={outcome === "empty" ? words.empty : undefined}
            multiline
          />
          <T as="small" tone="inkSoft">
            {menu ? words.notKept : words.noShareMenu}
          </T>
          <View style={styles.buttons}>
            {menu && <Button label={words.send} icon="send" onPress={send} />}
            <Button
              label={words.copy}
              icon="copy"
              kind={menu ? "secondary" : "primary"}
              onPress={copy}
            />
          </View>
          <View accessibilityLiveRegion="polite">
            {outcome === "copied" ? <Notice kind="good">{words.copied}</Notice> : null}
            {outcome === "failed" || outcome === "copyFailed" ? (
              <Notice kind="problem">{words[outcome]}</Notice>
            ) : null}
          </View>
        </Screen>
      )}
    </StepSwap>
  );
}

const styles = StyleSheet.create({ buttons: { gap: space.s + 2 } });
