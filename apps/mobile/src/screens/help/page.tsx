import { helpScreen, openFirst } from "@clearing/content/help";
import type { HelpPart, HelpResource, HelpWay } from "@clearing/content/help";
import { goodTimeToCall, someoneToHelp } from "@clearing/core";
import { someoneForMe } from "@clearing/core/share";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Line, LinkRow, Lines, More, Screen, Section, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { useData, useNow } from "@/data";
import { Items } from "@/screens/course/blocks/reading";
import { gap, space, useDrawing, useTheme } from "@/theme";
import type { HelpPage, HelpPages } from "./pages";
import { Resource } from "./resource";
import { Town } from "./town";

/** One need, on its own page: what to do first, then who to ask. */
export function HelpPageScreen({
  need,
  page,
  pages,
}: {
  need?: string;
  page: HelpPage;
  pages: HelpPages;
}) {
  const { color } = useTheme();
  const router = useRouter();
  const data = useData();
  const { spot } = useDrawing();
  const rows: Partial<Record<string, string>> = {
    ...helpScreen.rows,
    ...(pages.supporter && helpScreen.supporterRows),
  };
  const { title, intro, tips, then = [], ways, before, who, resources, parts = [] } = page;
  const { more, onward } = page;
  const next = onward && {
    id: onward,
    title: pages.page(onward)?.title ?? "",
    detail: rows[onward],
  };
  // A heading or the last of the links above has set the first of them apart already.
  const apart = who !== undefined || (ways !== undefined && !ways.title);

  return (
    <Screen title={title} back backTo="/help" noHelp>
      {need === "cleared" ? <Spot name="chairByWindow" size={spot} trim /> : null}
      {need === "talk" && pages.supporter ? <Someone name={someoneForMe(data)} call /> : null}
      <T>{intro}</T>
      {tips ? <Items block={{ type: "items", items: tips }} /> : null}
      {then.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {ways?.title ? (
        <Section title={ways.title}>
          {need === "person" ? <Someone name={someoneToHelp(data)} /> : null}
          {need === "talk" ? <Someone name={someoneForMe(data)} when /> : null}
          <Links links={ways.links} />
        </Section>
      ) : ways ? (
        <Links links={ways.links} />
      ) : null}
      {before ? <Part {...before} /> : null}
      {who ? (
        <Part title={who} resources={resources} />
      ) : (
        <People resources={resources} level={2} ruledFirst={!apart} />
      )}
      {need === "far" ? <Town /> : null}
      {parts.map((part) => (
        <Part key={part.title} {...part} />
      ))}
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

/**
 * Somebody whose name they wrote down in a lesson. `when`: the one they can talk to, with a good time
 * to call. `call`: the same with a heading of its own, and a message for when it is too late for that.
 */
function Someone({ name, when, call }: { name: string; when?: boolean; call?: boolean }) {
  const now = useNow();
  if (!name) return null;
  const { title, call: time, wrote, message } = helpScreen.someone;
  const talk = when || call;
  const lines = (
    <View>
      <Written>{name}</Written>
      <T tone={talk ? "ink" : "inkSoft"}>{talk ? time[goodTimeToCall(now)] : wrote}</T>
    </View>
  );
  if (!call) return lines;
  return (
    <Section title={title}>
      {lines}
      <Links links={[message]} />
    </Section>
  );
}

function Part({ title, text, tips, links, resources }: HelpPart) {
  return (
    <View style={styles.part}>
      <Section title={title}>
        {text ? <T>{text}</T> : null}
        {tips ? <Items block={{ type: "items", items: tips }} /> : null}
        {links ? <Links links={links} /> : null}
        {resources ? <People resources={resources} level={3} ruledFirst={!!tips} /> : null}
      </Section>
    </View>
  );
}

function Links({ links }: { links: HelpWay[] }) {
  const router = useRouter();
  return (
    <Lines>
      {links.map(({ route, ...way }) => (
        <Line key={route} {...way} onPress={() => router.push(route as Href)} />
      ))}
    </Lines>
  );
}

/** Those who are there at this hour, then those who are closed and when they open. */
export function People({
  resources,
  level,
  ruledFirst,
}: {
  resources: HelpResource[];
  level: 2 | 3;
  ruledFirst: boolean;
}) {
  const { color } = useTheme();
  const now = useNow();
  if (!resources.length) return null;
  return (
    <View style={styles.people}>
      {openFirst(resources, now).map(({ resource, opens }, i) => (
        <View
          key={resource.id}
          style={!i && !ruledFirst ? null : [styles.ruled, { borderTopColor: color.line }]}
        >
          <Resource resource={resource} level={level} opens={opens} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  part: { marginTop: gap.group - space.l },
  people: { gap: space.l },
  ruled: { borderTopWidth: 1, paddingTop: space.l, marginTop: space.xs },
  more: { gap: space.m },
});
