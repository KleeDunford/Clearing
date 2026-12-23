import { kitWords } from "@clearing/content/kit";
import { profileOf } from "@clearing/core";
import { Redirect } from "expo-router";
import { BottomTabBar, Tabs } from "expo-router/js-tabs";
import { useWindowDimensions } from "react-native";
import { Icon } from "@/components";
import { Page } from "@/components/page";
import { isDoubleTap } from "@/components/steady";
import { TabKeys } from "@/components/tab-keys";
import type { IconName } from "@/components";
import { useData } from "@/data";
import { welcomeStopped } from "@/screens/welcome/stopped";
import { font, useTheme } from "@/theme";

const TABS: { name: string; title: string; icon: IconName; supporter: boolean }[] = [
  { name: "index", title: kitWords.tabs.today, icon: "sun", supporter: true },
  { name: "learn", title: kitWords.tabs.learn, icon: "book-open", supporter: true },
  { name: "rooms", title: kitWords.tabs.rooms, icon: "home", supporter: false },
  { name: "patterns", title: kitWords.tabs.patterns, icon: "bar-chart-2", supporter: false },
  { name: "glade", title: kitWords.tabs.glade, icon: "feather", supporter: false },
];

export default function TabsLayout() {
  const { color, textScale } = useTheme();
  // On the narrowest phones five labels have room for ordinary letters and no more.
  const labelScale = useWindowDimensions().width < 360 ? 1 : Math.min(textScale, 1.15);
  const profile = profileOf(useData());
  const supporter = profile.audience === "supporter";
  // Only the tabs wait for the welcome. Help and the tools open from any link, at any time.
  if (profile.onrampDoneAt === null && !welcomeStopped()) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenLayout={({ options, children }) => <Page name={options.title}>{children}</Page>}
      tabBar={(props) => (
        <TabKeys>
          <BottomTabBar {...props} />
        </TabKeys>
      )}
      screenListeners={{ tabPress: (e) => isDoubleTap() && e.preventDefault() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.inkQuiet,
        tabBarLabelStyle: { fontFamily: font.sansBold, fontSize: 13 * labelScale },
        tabBarStyle: { backgroundColor: color.card, borderTopColor: color.line, minHeight: 64 },
        tabBarItemStyle: { minHeight: 56 },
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
            tabBarIcon: ({ color: tint }) => <Icon name={tab.icon} color={String(tint)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
