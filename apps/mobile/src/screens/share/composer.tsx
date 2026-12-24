import { share } from "@clearing/content/share";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { Button, Field, LeftHere, Notice, say as speak, Screen, T } from "@/components";
import { StepSwap } from "@/components/motion";
import { useDraft } from "@/data";
import { canShare, copyText, shareText } from "@/services/share";
import { space, useTheme } from "@/theme";
import { Sent } from "./sent";

type Outcome = "empty" | "copied" | "failed" | "copyFailed";

/**
 * The whole message, theirs to change, and the two ways to send it. Words that weren't sent wait
 * here. Once they are, they are let go: the page says that no copy is kept.
 */
export function Composer({ say, start }: { say: string; start: string }) {
  const [text, setText, draft] = useDraft(`message:${say}`, start);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sent, setSent] = useState(false);
  const words = share.edit;
  const menu = canShare();
  const { calm } = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);

  // What happened is said under the buttons, which a long message can push below the fold.
  useEffect(() => {
    if (outcome && outcome !== "empty") scroller.current?.scrollToEnd({ animated: !calm });
  }, [outcome, calm]);

  /** For a second, so that a shaky second tap doesn't ask for the menu again. */
  const pressed = useRef(false);

  const change = (value: string) => {
    setText(value);
    setOutcome(null);
  };
  const send = async () => {
    if (!text.trim()) return setOutcome("empty");
    if (pressed.current) return;
    pressed.current = true;
    setTimeout(() => (pressed.current = false), 1000);
    const result = await shareText(text);
    if (result === "shared") {
      void draft.save([]);
      setOutcome(null);
      setSent(true);
    } else setOutcome(result === "dismissed" ? null : result);
  };
  const copy = async () => {
    if (!text.trim()) return setOutcome("empty");
    const copied = await copyText(text);
    setOutcome(copied ? "copied" : "copyFailed");
    if (!copied) return;
    void draft.save([]);
    speak(words.copied);
  };

  return (
    <StepSwap stepKey={sent ? "sent" : "write"} direction={sent ? "forward" : "back"}>
      {sent ? (
        <Sent onBack={() => setSent(false)} />
      ) : (
        <Screen title={words.title} back backTo="/share" scrollRef={scroller}>
          <LeftHere draft={draft} />
          <Field
            label={words.field}
            help={words.help}
            value={text}
            onChangeText={change}
            error={outcome === "empty" ? words.empty : undefined}
            multiline
          />
          <T as="small" tone="inkSoft">
            {words.notKept}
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
          {/* A problem says itself: see <Notice>. */}
          <View>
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
