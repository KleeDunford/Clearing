import { tools } from "@clearing/content/tools";
import { StyleSheet, View } from "react-native";
import { LinkRow, Screen, T } from "@/components";
import { space } from "@/theme";
import { useOpen } from "./use-open";

/** Every tool in one plain list (`/tools`), grouped by what someone is trying to do. */
export function ToolsScreen() {
  const open = useOpen();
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
