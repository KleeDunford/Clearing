import { kitWords } from "@clearing/content/kit";
import { profileOf } from "@clearing/core";
import { Redirect, Tabs, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { T } from "@/components";
import { Page } from "@/components/page";
import { isDoubleTap } from "@/components/steady";
import { TabBar, TabIcon, useTabNames } from "@/components/tab-bar";
import type { TabName } from "@/components/tab-bar";
import type { IconName } from "@/components";
import { useData } from "@/data";
import { radius, size, space, useTheme, useWide } from "@/theme";

interface Tab {
  name: TabName;
  title: string;
  icon: IconName | "notebook";
  supporter: boolean;
}
const TABS: Tab[] = [
  { name: "index", title: kitWords.tabs.today, icon: "sun", supporter: true },
  { name: "learn", title: kitWords.tabs.learn, icon: "book-open", supporter: true },
  { name: "rooms", title: kitWords.tabs.rooms, icon: "home", supporter: false },
  { name: "notebook", title: kitWords.tabs.notebook, icon: "notebook", supporter: false },
  { name: "glade", title: kitWords.tabs.glade, icon: "feather", supporter: false },
];

/** The tab in front, or under a page that was opened from it. */
function useCurrentTab(): string {
  const [group, name = "index"] = useSegments() as string[];
  const [last, setLast] = useState(name);
  const now = group === "(tabs)" ? name : last;
  if (now !== last) setLast(now);
  return now;
}

/** Once Today is on the screen, and between one tab and the next. */
const QUIET = 500;

/**
 * How many tabs are made ready behind the one in front, one more at a time. Left alone, each is
 * drawn when it is first opened, and in a browser fetched then too: 300 ms of empty paper.
 */
function useReady(count: number): number {
  const [ready, setReady] = useState(0);
  useEffect(() => {
    if (ready >= count) return;
    const timer = setTimeout(() => setReady(ready + 1), QUIET);
    return () => clearTimeout(timer);
  }, [ready, count]);
  return ready;
}

export default function TabsLayout() {
  const profile = profileOf(useData());
  // Only the tabs wait for the welcome. Help and the tools open from any link, at any time.
  if (profile.onrampDoneAt === null) return <Redirect href="/welcome" />;
  return <AllTabs supporter={profile.audience === "supporter"} />;
}

function AllTabs({ supporter }: { supporter: boolean }) {
  const { color } = useTheme();
  const { desk } = useWide();
  const current = useCurrentTab();
  const shown = TABS.filter((tab) => !supporter || tab.supporter).map((tab) => tab.name);
  const names = useTabNames(shown);
  const ready = useReady(shown.length);
  return (
    <Tabs
      screenLayout={({ options, children }) => (
        <Page tab name={options.title}>
          {children}
        </Page>
      )}
      tabBar={(props) => <TabBar {...props} />}
      screenListeners={{ tabPress: (e) => isDoubleTap() && e.preventDefault() }}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desk ? "left" : "bottom",
        tabBarLabelPosition: names.beside ? "beside-icon" : "below-icon",
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.inkQuiet,
        tabBarActiveBackgroundColor: desk ? color.brandWash : undefined,
        tabBarStyle: [
          { backgroundColor: color.card, borderColor: color.line },
          desk
            ? {
                width: size.side,
                minWidth: size.side,
                paddingTop: space.xl,
                paddingHorizontal: space.m,
              }
            : { minHeight: names.bar },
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
            lazy: !shown.slice(0, ready).includes(tab.name),
            href: supporter && !tab.supporter ? null : undefined,
            tabBarAccessibilityLabel: tab.title,
            tabBarItemStyle: desk
              ? { minHeight: 52, marginBottom: space.xs, borderRadius: radius.field }
              : {
                  minHeight: names.bar - 8,
                  flex: names.share(tab.name, tab.name === current),
                },
            tabBarIcon: ({ color: tint }) => <TabIcon name={tab.icon} color={String(tint)} />,
            tabBarLabel: ({ focused }) =>
              names.named || focused ? (
                <T
                  as="label"
                  tone={focused ? "brand" : "inkQuiet"}
                  numberOfLines={1}
                  allowFontScaling={false}
                  center={!names.beside}
                  style={[
                    {
                      fontSize: names.size,
                      lineHeight: names.size + 5,
                      letterSpacing: 0,
                      flexShrink: 0,
                    },
                    // Past the padding of its button, so no name is cut short.
                    !names.beside && {
                      width: names.across(tab.name),
                      maxWidth: names.across(tab.name),
                    },
                    !names.beside && names.bar < 64 && { marginTop: -3 },
                    names.beside && { marginLeft: desk ? space.m : space.s },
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
