import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Line, LinkRow, Lines, More, Screen, Section, T } from "@/components";
import { Items } from "@/screens/course/blocks/reading";
import { gap, space, useTheme } from "@/theme";
import type { HelpPage, HelpPages } from "./pages";
import { Resource } from "./resource";

/** One need, on its own page: what to do first, then who to ask. */
export function HelpPageScreen({ page, pages }: { page: HelpPage; pages: HelpPages }) {
  const { color } = useTheme();
  const router = useRouter();
  const { title, intro, tips, then = [], ways, who, resources, more, onward } = page;
  const next = onward && pages.list.find((line) => line.id === onward);

  const links = ways ? (
    <Lines>
      {ways.links.map(({ route, ...way }) => (
        <Line key={route} {...way} onPress={() => router.push(route as Href)} />
      ))}
    </Lines>
  ) : null;
  // A heading or the last of the links above has set the first of them apart already.
  const apart = who !== undefined || (ways !== undefined && !ways.title);
  const people = resources.map((r, i) => (
    <View
      key={r.id}
      style={apart && i === 0 ? null : [styles.ruled, { borderTopColor: color.line }]}
    >
      <Resource resource={r} />
    </View>
  ));

  return (
    <Screen title={title} back backTo="/help" noHelp>
      <T>{intro}</T>
      {tips ? <Items block={{ type: "items", items: tips }} /> : null}
      {then.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {ways?.title ? (
        <View style={styles.part}>
          <Section title={ways.title}>{links}</Section>
        </View>
      ) : (
        links
      )}
      {who ? (
        <View style={styles.part}>
          <Section title={who}>
            <View style={styles.people}>{people}</View>
          </Section>
        </View>
      ) : (
        people
      )}
      {more ? (
        <View style={[styles.ruled, styles.more, { borderTopColor: color.line }]}>
          {more.map((list) => (
            <More key={list.title} label={list.title}>
              <Items block={{ type: "items", items: list.items }} />
            </More>
          ))}
        </View>
      ) : null}
      {next ? (
        <LinkRow
          boxed
          title={next.title}
          detail={next.detail}
          onPress={() => router.push({ pathname: "/help", params: { need: next.id } })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  part: { marginTop: gap.group - space.l },
  people: { gap: space.l },
  ruled: { borderTopWidth: 1, paddingTop: space.l, marginTop: space.xs },
  more: { gap: space.m },
});
