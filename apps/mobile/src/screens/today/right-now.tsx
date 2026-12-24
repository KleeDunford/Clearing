import { pauseWords } from "@clearing/content/pause";
import { placeName, resumeTitle } from "@clearing/content/sort";
import { today as words } from "@clearing/content/today";
import { draftOf, settingsOf } from "@clearing/core";
import type { HelpNow, SortDraft } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Icon, Section, spoken, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { space, useRoom, useTheme } from "@/theme";
import { useRowArt } from "./fit";
import { HELP_SPOTS } from "./words";

/** What a name has beside its drawing and the arrow on a phone 320 px wide. */
const ROOM = 200;

/**
 * Help for this minute: always here, always under the same names, and on the first screen of a
 * phone whatever else there is. So its rows are lower than others. One left half-way says so, and
 * asks there whether to go on or start over.
 */
export function RightNow({
  items,
  onOpen,
}: {
  items: readonly HelpNow[];
  onOpen: (route: string) => void;
}) {
  const data = useData();
  const { color } = useTheme();
  const narrow = useRoom().width < 375;
  const size = useRowArt();
  if (!items.length) return null;
  const sort = draftOf<SortDraft>(data, "sort");
  const spot = sort ? placeName(sort, data.rooms[sort.roomId ?? ""]?.name) : "";
  const begun = sort ? resumeTitle(sort, spot) : undefined;
  const halfway: Partial<Record<HelpNow["kind"], string>> = {
    tempted: draftOf(data, "pause") ? pauseWords.resume.title : undefined,
    // By its name, which can stay off this screen.
    sort: begun && spot && !settingsOf(data).discreet ? `${begun}: ${spot}` : begun,
  };
  return (
    <Section title={words.helpNow.title}>
      <View role="list">
        {items.map(({ kind, route }, i) => {
          const [title, detail] = [words.helpNow.items[kind], halfway[kind]];
          return (
            <View
              key={kind}
              role="listitem"
              style={i > 0 && { borderTopWidth: 1, borderTopColor: color.line }}
            >
              <Tap
                onPress={() => onOpen(route)}
                accessibilityLabel={spoken(title, detail)}
                style={[styles.row, narrow && styles.close]}
              >
                <Spot name={HELP_SPOTS[kind]} size={size} />
                <View style={styles.words}>
                  <T as="strong" room={ROOM}>
                    {title}
                  </T>
                  {detail ? (
                    <T as="small" tone="inkSoft">
                      {detail}
                    </T>
                  ) : null}
                </View>
                <Icon name="chevron-right" size={narrow ? 20 : 24} color={color.inkQuiet} />
              </Tap>
            </View>
          );
        })}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: 4 },
  close: { gap: space.s },
  words: { flex: 1 },
});
