import { help, helpScreen } from "@clearing/content/help";
import { useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { StyleSheet, View } from "react-native";
import type { ScrollViewInstance, TextInstance } from "react-native";
import { Icon, Screen, T, Tap } from "@/components";
import { Line, Lines } from "@/components/lines";
import { focusOn } from "@/components/motion/step-swap";
import { StepTitle } from "@/components/step";
import { space, useTheme } from "@/theme";
import { canCall } from "./device";
import { OPEN, PAGES } from "./pages";
import type { PageId } from "./pages";
import { Resource } from "./resource";
import { Urgent } from "./urgent";

/**
 * The two numbers for the worst moment come first and are never folded. Everything else is one
 * line that opens its own page, so nobody scrolls through six lists to find a therapist.
 */
export function HelpHome() {
  const { calm, color } = useTheme();
  const router = useRouter();
  const open = (need: PageId) => router.push({ pathname: "/help", params: { need } });
  const scroller = useRef<ScrollViewInstance>(null);
  const listTitle = useRef<TextInstance>(null);
  const takeListTitle = useCallback((title: TextInstance | null) => {
    listTitle.current = title;
  }, []);
  const listTop = useRef(0);
  const jump = () => {
    scroller.current?.scrollTo({ y: listTop.current, animated: !calm });
    focusOn(listTitle.current);
  };
  const urgent = help.sections.filter((s) => OPEN.includes(s.id));
  return (
    <Screen back scrollRef={scroller}>
      <View>
        <View style={styles.head}>
          <T as="title">{help.title}</T>
          <Tap onPress={jump} style={styles.link}>
            <T as="label" tone="brand" style={styles.shrink}>
              {helpScreen.jump}
            </T>
            <Icon name="arrow-down" size={20} color={color.brand} />
          </Tap>
        </View>
        {canCall() ? null : <T tone="inkSoft">{helpScreen.noPhone}</T>}
      </View>
      {urgent.map((s) => (
        <Urgent key={s.id} section={s} />
      ))}
      <Tap onPress={() => open("elsewhere")} style={styles.link}>
        <T as="label" tone="brand" style={styles.shrink}>
          {helpScreen.usOnly}
        </T>
        <Icon name="chevron-right" size={20} color={color.brand} />
      </Tap>

      <View style={styles.group}>
        <T as="heading">{helpScreen.alsoThere}</T>
        {urgent.flatMap((s) =>
          s.resources.slice(1).map((r) => <Resource key={r.id} resource={r} />),
        )}
      </View>

      <View style={styles.group} onLayout={(e) => (listTop.current = e.nativeEvent.layout.y)}>
        <StepTitle value={takeListTitle}>
          <T as="heading">{help.jumpTitle}</T>
        </StepTitle>
        <Lines>
          {(Object.keys(PAGES) as PageId[])
            .filter((id) => id !== "elsewhere")
            .map((id) => (
              <Line
                key={id}
                title={PAGES[id].title}
                detail={helpScreen.rows[id as keyof typeof helpScreen.rows]}
                onPress={() => open(id)}
              />
            ))}
        </Lines>
      </View>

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
  link: { flexDirection: "row", alignItems: "center", gap: space.xs },
  shrink: { flexShrink: 1 },
  group: { gap: space.l, marginTop: space.l },
  small: { gap: space.m, marginTop: space.l },
});
