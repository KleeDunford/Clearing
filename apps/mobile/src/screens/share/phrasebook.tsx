import { ENCOURAGEMENT, PHRASEBOOK, supporterSay } from "@clearing/content/supporter";
import type { MomentId } from "@clearing/content/supporter";
import { share } from "@clearing/content/share";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon, Screen, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { Line, Lines } from "@/components/lines";
import { radius, space, useTheme } from "@/theme";
import { messageId, OWN } from "./messages";
import { Tabs } from "./tabs";
import { useUnsent } from "./unsent";

const art: Record<MomentId, SpotName> = {
  seeing: "door",
  sorting: "box",
  newThing: "bag",
  badDay: "cup",
  safety: "lamp",
  no: "hands",
};

/** For a supporter: what to say when they are there, and messages for when they are not. */
export function Phrasebook() {
  const [tab, setTab] = useState<"phrases" | "messages">("phrases");
  const { title, tabs } = supporterSay;
  useUnsent();
  return (
    <Screen title={title} back>
      <Tabs
        label={title}
        value={tab}
        onChange={setTab}
        options={[
          { value: "phrases", label: tabs.phrases },
          { value: "messages", label: tabs.messages },
        ]}
      />
      {tab === "phrases" ? <Moments /> : <Messages />}
    </Screen>
  );
}

function Moments() {
  const router = useRouter();
  // On a narrow phone the words need the room more than the drawing does.
  const artSize = useWindowDimensions().width < 360 ? 48 : 64;
  return (
    <>
      <T tone="inkSoft">{supporterSay.lede}</T>
      <Lines>
        {PHRASEBOOK.map(({ id, title }) => (
          <Line
            key={id}
            title={title}
            art={<Spot name={art[id]} size={artSize} />}
            onPress={() => router.push({ pathname: "/share", params: { moment: id } })}
          />
        ))}
      </Lines>
    </>
  );
}

function Messages() {
  const { color } = useTheme();
  const router = useRouter();
  const write = (say: string) => router.push({ pathname: "/share", params: { say } });
  return (
    <>
      <T tone="inkSoft">{supporterSay.messagesLede}</T>
      {ENCOURAGEMENT.map(({ id, title, messages }) => (
        <View key={id} style={styles.group}>
          <T as="heading">{title}</T>
          {messages.map((message, i) => (
            <Tap
              key={message}
              onPress={() => write(messageId(id, i))}
              accessibilityLabel={message}
              accessibilityHint={supporterSay.use}
              style={[styles.note, { backgroundColor: color.card, borderColor: color.line }]}
            >
              <T style={styles.words}>{message}</T>
              <Icon name="chevron-right" color={color.inkQuiet} />
            </Tap>
          ))}
        </View>
      ))}
      <Lines>
        <Line
          title={share.pick.own.title}
          detail={share.pick.own.detail}
          onPress={() => write(OWN)}
        />
      </Lines>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.m, marginTop: space.s },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderWidth: 1,
    borderRadius: radius.card,
    // Square at one corner, like a message on its way out.
    borderBottomRightRadius: 4,
    padding: space.l,
  },
  words: { flex: 1 },
});
