import { today as words } from "@clearing/content/today";
import { settingsOf } from "@clearing/core";
import { hasOtherPart, ownIsDue, theirPageIsDue } from "@clearing/core/share";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components";
import { useData, useNow } from "@/data";
import { useTheirWords } from "@/screens/share/words";
import { useOpen } from "@/screens/tools/use-open";
import { space, useTheme } from "@/theme";

/** The same small way to Help as on every other tab. */
export { HelpCorner } from "@/components";

/**
 * The foot of the page: everything else there is. `tools` is for the person's own practice. The way
 * across to the part for helping somebody is here for whoever has been in it. Whoever helps has
 * the way to their own part from the first day. While details are hidden it is only in Settings, and
 * while the other part has something for today a row leads there (./across-row).
 */
export function Links({ tools = true }: { tools?: boolean }) {
  const open = useOpen();
  const { color } = useTheme();
  const data = useData();
  const { across } = useTheirWords().today;
  const now = useNow();
  const due = tools ? theirPageIsDue(data, now) : ownIsDue(data, now);
  const way = !due && (tools ? hasOtherPart(data) && across.helping : across.own);
  return (
    <View style={[styles.links, { borderTopColor: color.line }]}>
      {tools ? (
        <Button
          kind="quiet"
          label={words.links.tools}
          onPress={() => open("/tools")}
          style={styles.link}
        />
      ) : null}
      {way && !settingsOf(data).discreet ? (
        <Button
          kind="quiet"
          label={way}
          onPress={() => open("/settings/who")}
          style={styles.link}
        />
      ) : null}
      <Button
        kind="quiet"
        label={words.links.settings}
        onPress={() => open("/settings")}
        style={styles.link}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Side by side while the words fit on a line, one under the other when they don't.
  links: {
    borderTopWidth: 1,
    paddingTop: space.m,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: space.xl,
  },
  link: { paddingHorizontal: 0, maxWidth: "100%" },
});
