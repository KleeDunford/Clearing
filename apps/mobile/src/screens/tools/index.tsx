import { tools } from "@clearing/content/tools";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Screen, T } from "@/components";
import { space } from "@/theme";
import { LinkRow } from "./link-row";

/** The tabs are under this page, so going to one goes back to them. */
const TABS = ["/rooms", "/patterns"];

/** Every tool in one plain list (`/tools`), grouped by what someone is trying to do. */
export function ToolsScreen() {
  const router = useRouter();
  const open = (route: string) =>
    TABS.includes(route) ? router.dismissTo(route as Href) : router.push(route as Href);
  return (
    <Screen title={tools.title} lede={tools.body} back>
      <View style={styles.groups}>
        {tools.groups.map((group) => (
          <View key={group.title}>
            <T as="heading">{group.title}</T>
            {group.links.map(({ route, title, detail }, i) => (
              <LinkRow
                key={route}
                title={title}
                detail={detail}
                first={i === 0}
                onPress={() => open(route)}
              />
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  groups: { gap: space.xxl, paddingTop: space.m },
});
