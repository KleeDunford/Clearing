import { kitWords } from "@clearing/content/kit";
import { profileOf } from "@clearing/core";
import { Redirect, Tabs, useSegments } from "expo-router";
import { useState } from "react";
import { useWindowDimensions } from "react-native";
import { Icon, T } from "@/components";
import { Page } from "@/components/page";
import { isDoubleTap } from "@/components/steady";
import { TabBar } from "@/components/tab-bar";
import type { IconName } from "@/components";
import { useData } from "@/data";
import { welcomeStopped } from "@/screens/welcome/stopped";
import { radius, space, useRoom, useTheme, useWide } from "@/theme";

const TABS: { name: string; title: string; icon: IconName; supporter: boolean }[] = [
  { name: "index", title: kitWords.tabs.today, icon: "sun", supporter: true },
  { name: "learn", title: kitWords.tabs.learn, icon: "book-open", supporter: true },
  { name: "rooms", title: kitWords.tabs.rooms, icon: "home", supporter: false },
  { name: "patterns", title: kitWords.tabs.patterns, icon: "bar-chart-2", supporter: false },
  { name: "glade", title: kitWords.tabs.glade, icon: "feather", supporter: false },
];

/** The longest name, "Patterns", for each point of text size. Measured, with a little to spare. */
const LONGEST = 4.45;
/** Under this the bar gives some of its height back to the page. */
const SHORT = 480;

/** The tabs as a column, on a wide screen. */
const SIDE = 216;

/** The tab in front, or under a page that was opened from it. */
function useCurrentTab(): string {
  const [group, name = "index"] = useSegments() as string[];
  const [last, setLast] = useState(name);
  const now = group === "(tabs)" ? name : last;
  if (now !== last) setLast(now);
  return now;
}

export default function TabsLayout() {
  const { color } = useTheme();
  const { scale } = useRoom();
  const { desk } = useWide();
  const { width, height } = useWindowDimensions();
  const current = useCurrentTab();
  const profile = profileOf(useData());
  const supporter = profile.audience === "supporter";
  // Only the tabs wait for the welcome. Help and the tools open from any link, at any time.
  if (profile.onrampDoneAt === null && !welcomeStopped()) return <Redirect href="/welcome" />;

  const count = TABS.filter((tab) => !supporter || tab.supporter).length;
  const size = scale > 1 ? 17 : 15;
  // When five names don't fit, the page they are on keeps its name and the others keep their icons.
  const allNamed = desk || size * LONGEST <= width / count;
  const flat = height < SHORT;
  const bar = flat ? 48 : height < 600 ? 56 : 64;
  return (
    <Tabs
      screenLayout={({ options, children }) => <Page name={options.title}>{children}</Page>}
      tabBar={(props) => <TabBar {...props} />}
      screenListeners={{ tabPress: (e) => isDoubleTap() && e.preventDefault() }}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desk ? "left" : "bottom",
        tabBarLabelPosition: desk || flat ? "beside-icon" : "below-icon",
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.inkQuiet,
        tabBarActiveBackgroundColor: desk ? color.brandWash : undefined,
        tabBarStyle: [
          { backgroundColor: color.card, borderColor: color.line },
          desk
            ? { width: SIDE, minWidth: SIDE, paddingTop: space.xl, paddingHorizontal: space.m }
            : { minHeight: bar },
        ],
        sceneStyle: { backgroundColor: color.page },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            href: supporter && !tab.supporter ? null : undefined,
            tabBarAccessibilityLabel: tab.title,
            tabBarItemStyle: desk
              ? { minHeight: 52, marginBottom: space.xs, borderRadius: radius.field }
              : { minHeight: bar - 8, flex: !allNamed && tab.name === current ? 1.6 : 1 },
            tabBarIcon: ({ color: tint }) => (
              <Icon name={tab.icon} size={26} color={String(tint)} />
            ),
            tabBarLabel: ({ focused }) =>
              allNamed || focused ? (
                <T
                  as="label"
                  tone={focused ? "brand" : "inkQuiet"}
                  numberOfLines={1}
                  allowFontScaling={false}
                  center={!desk && !flat}
                  style={[
                    { fontSize: size, lineHeight: size + 5, flexShrink: 0 },
                    // Past the padding of its button, so no name is cut short.
                    !desk && !flat && { width: size * LONGEST, maxWidth: size * LONGEST },
                    !desk && !flat && bar < 64 && { marginTop: -3 },
                    desk ? { marginLeft: space.m } : flat && { marginLeft: space.s },
                  ]}
                >
                  {tab.title}
                </T>
              ) : null,
          }}
        />
      ))}
    </Tabs>
  );
}
