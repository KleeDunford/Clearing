import {
  ENCOURAGEMENT,
  PHRASEBOOK,
  supporterSay,
  supporterToday,
} from "@clearing/content/supporter";
import type { MomentId } from "@clearing/content/supporter";
import { share } from "@clearing/content/share";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Columns, Line, Lines, Screen, Section, Sections, T } from "@/components";
import type { SpotName } from "@/components/art";
import { canShare } from "@/services/share";
import { messageId, OWN } from "./messages";
import { Tabs } from "./tabs";
import { useUnsent } from "./unsent";

const art: Record<MomentId, SpotName> = {
  seeing: "door",
  safety: "alarm",
  danger: "hall",
  no: "hands",
  sorting: "drawer",
  newThing: "bag",
  badDay: "shoulder",
};

/** For a supporter: what to say when they are there, and messages for when they are not. */
export function Phrasebook() {
  const [tab, setTab] = useState<"phrases" | "messages">("phrases");
  const { title, tabs } = supporterSay;
  useUnsent();
  return (
    <Screen title={title} back wide>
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
  return (
    <>
      <T tone="inkSoft">{supporterSay.lede}</T>
      <Columns flow>
        {[
          ...PHRASEBOOK.map(({ id, title }) => (
            <Line
              key={id}
              title={title}
              spot={art[id]}
              onPress={() => router.push({ pathname: "/share", params: { moment: id } })}
            />
          )),
          <Line
            key="fight"
            title={supporterToday.fight.title}
            spot="wave"
            onPress={() => router.push("/share/fight")}
          />,
        ]}
      </Columns>
    </>
  );
}

function Messages() {
  const router = useRouter();
  const write = (say: string) => router.push({ pathname: "/share", params: { say } });
  return (
    <>
      <T tone="inkSoft">{canShare() ? supporterSay.messagesLede : supporterSay.messagesCopy}</T>
      <Sections>
        {ENCOURAGEMENT.map(({ id, title }) => (
          <Section key={id} title={title}>
            <MessageRows group={id} />
          </Section>
        ))}
        <Lines>
          <Line
            title={share.pick.own.title}
            detail={share.pick.own.detail}
            onPress={() => write(OWN)}
          />
        </Lines>
      </Sections>
    </>
  );
}

/** The messages of one group, each a line that opens the message box with those words in it. */
export function MessageRows({ group }: { group: string }) {
  const router = useRouter();
  const messages = ENCOURAGEMENT.find((g) => g.id === group)?.messages ?? [];
  return (
    <Lines>
      {messages.map((message, i) => (
        <Line
          key={message}
          quiet
          title={message}
          onPress={() => router.push({ pathname: "/share", params: { say: messageId(group, i) } })}
        />
      ))}
    </Lines>
  );
}
