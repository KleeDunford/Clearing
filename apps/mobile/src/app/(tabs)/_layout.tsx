import { profileOf } from "@clearing/core";
import { Redirect, Tabs, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import type { ComponentProps } from "react";
import { T } from "@/components";
import { Menu, rememberTab, useTabs } from "@/components/menu";
import { Page } from "@/components/page";
import { isDoubleTap } from "@/components/steady";
import { TabBar, TabIcon, TABS, useTabNames } from "@/components/tab-bar";
import type { TabName } from "@/components/tab-bar";
import { useData } from "@/data";
import { space, useTheme, useWide } from "@/theme";

/** The tab in front, or under a page that was opened from it. */
function useCurrentTab(): string {
  const [group, name = "index"] = useSegments() as string[];
  const [last, setLast] = useState(name);
  const now = group === "(tabs)" ? name : last;
  if (now !== last) setLast(now);
  return now;
}

export default function TabsLayout() {
  const profile = profileOf(useData());
  // Only the tabs wait for the welcome. Help and the tools open from any link, at any time.
  if (profile.onrampDoneAt === null) return <Redirect href="/welcome" />;
  return <AllTabs supporter={profile.audience === "supporter"} />;
}

type BarProps = ComponentProps<typeof TabBar>;

/** Across the bottom of a phone, or the menu of a wider window. */
function Bar(props: BarProps) {
  const { state, emitter, navigateToTab } = props;
  const { wide } = useWide();
  const current = state.routes[state.index]?.name as TabName;
  useEffect(() => rememberTab(current), [current]);
  if (!wide) return <TabBar {...props} />;
  const open = (tab: TabName) => {
    const route = state.routes.find((r) => r.name === tab);
    if (!route) return;
    // As the bar of a phone does: whoever listens can say no.
    const said = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (tab !== current && !said.defaultPrevented) navigateToTab(route.key);
  };
  return <Menu current={current} onPress={open} />;
}

function AllTabs({ supporter }: { supporter: boolean }) {
  const { color } = useTheme();
  const { desk } = useWide();
  const current = useCurrentTab();
  const names = useTabNames(useTabs().map((tab) => tab.name));
  return (
    <Tabs
      screenLayout={({ options, children }) => (
        <Page tab name={options.title}>
          {children}
        </Page>
      )}
      tabBar={(props) => <Bar {...props} />}
      screenListeners={{ tabPress: (e) => isDoubleTap() && e.preventDefault() }}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desk ? "left" : "bottom",
        tabBarLabelPosition: names.beside ? "beside-icon" : "below-icon",
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.inkQuiet,
        tabBarStyle: {
          backgroundColor: color.card,
          borderColor: color.line,
          minHeight: names.bar,
        },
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
            tabBarItemStyle: {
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
                    names.beside && { marginLeft: space.s },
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
