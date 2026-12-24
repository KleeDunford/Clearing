import { help, helpScreen } from "@clearing/content/help";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import type { ScrollViewInstance, TextInstance, ViewInstance } from "react-native";
import {
  Columns,
  Icon,
  Line,
  Lines,
  moveFocus,
  Screen,
  Section,
  Sections,
  T,
  Tap,
} from "@/components";
import { gap, space, useTheme, useWide } from "@/theme";
import { canCall } from "./device";
import type { HelpPages, PageId } from "./pages";
import { Resource } from "./resource";
import { NotThere } from "./town";
import { Urgent } from "./urgent";

/**
 * The two numbers for the worst moment come first, whole on the first screen of a phone. Everything
 * else is one line that opens its own page, so nobody scrolls through six lists to find a therapist.
 */
export function HelpHome({ pages: { supporter, elsewhere, urgent, list } }: { pages: HelpPages }) {
  const { calm, color } = useTheme();
  const { wide } = useWide();
  const router = useRouter();
  const open = (need: PageId) => router.push({ pathname: "/help", params: { need } });
  const scroller = useRef<ScrollViewInstance>(null);
  const listTitle = useRef<TextInstance>(null);
  const head = useRef<ViewInstance>(null);
  const jump = () => {
    // How far the list is under the title, however far down the page already is.
    head.current?.measureInWindow((_x, from) =>
      listTitle.current?.measureInWindow((_tx, to) =>
        scroller.current?.scrollTo({ y: to - from, animated: !calm }),
      ),
    );
    moveFocus(listTitle);
  };

  const needs = (
    <View key="needs" style={styles.group}>
      <T as="heading" ref={listTitle}>
        {help.jumpTitle}
      </T>
      <Lines>
        {list.map(({ id, title, detail, route }) => (
          <Line
            key={id}
            title={title}
            detail={detail}
            onPress={() => (route ? router.push(route as Href) : open(id as PageId))}
          />
        ))}
      </Lines>
    </View>
  );
  const alsoThere = (
    <Section key="also" title={helpScreen.alsoThere}>
      <View style={styles.also}>
        {urgent.flatMap((s) =>
          s.resources.slice(1).map((r) => <Resource key={r.id} resource={r} />),
        )}
      </View>
    </Section>
  );

  return (
    <Screen back noHelp scrollRef={scroller} wide>
      <View ref={head}>
        <View style={styles.head}>
          <T as="title">{help.title}</T>
          {wide ? null : (
            <Tap onPress={jump} style={styles.link}>
              <T as="label" tone="brand" style={styles.shrink}>
                {helpScreen.jump}
              </T>
              <Icon name="arrow-down" size={20} color={color.brand} />
            </Tap>
          )}
        </View>
        {canCall() ? null : <T tone="inkSoft">{helpScreen.noPhone}</T>}
      </View>
      <Columns>
        <View style={styles.urgent}>
          {urgent.map((s) => (
            <Urgent key={s.id} section={s}>
              {elsewhere && s.id === "danger" ? <NotThere /> : null}
            </Urgent>
          ))}
          <Tap onPress={() => open("elsewhere")} style={styles.link}>
            <T as="label" tone="brand" style={styles.shrink}>
              {helpScreen.usOnly}
            </T>
            <Icon name="chevron-right" size={20} color={color.brand} />
          </Tap>
        </View>
        {/* Someone here for another person comes for their own pages more than for a hotline. */}
        <Sections>{supporter || wide ? [needs, alsoThere] : [alsoThere, needs]}</Sections>
      </Columns>

      <View style={styles.small}>
        {[help.privacy, help.notCare, help.checked].map((text) => (
          <T key={text} as="small" tone="inkSoft">
            {text}
          </T>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: space.l,
  },
  link: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: space.xs },
  shrink: { flexShrink: 1 },
  urgent: { gap: space.m },
  group: { gap: gap.under },
  also: { gap: gap.group },
  small: { gap: space.m, marginTop: gap.section },
});
