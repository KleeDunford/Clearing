import { glade, rewardLine } from "@clearing/content/glade";
import { reflect } from "@clearing/content/reflect";
import {
  closingFor,
  dayToRead,
  mayWantToTalk,
  openLetter,
  openOffer,
  partOf,
  rewardSummary,
} from "@clearing/core";
import type { Data, DateKey, Visit } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Line, Lines, T } from "@/components";
import { arrive } from "@/components/motion/timing";
import { useData } from "@/data";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { ListenPage } from "@/screens/glade/listen-page";
import { useGlade } from "@/screens/glade/use-glade";
import { WholeDay } from "@/screens/history/day-paper";
import { gap, useDrawing, useTheme } from "@/theme";

/** The visitor this look-back brought, the one with a story first. Null after a change to an old one. */
function broughtBy(before: Data | null, data: Data, date: DateKey): Visit | null {
  const [first] = before ? rewardSummary(before, data).visitors : [];
  return (first && isVisitor(first) && data.visits[`${date}:${first}`]) || null;
}

/** The 14th evening, the 30th and a few after them bring something to the woods. Said once, that evening. */
function promised(before: Data | null, data: Data): string {
  const summary = before && rewardSummary(before, data);
  if (!summary?.evenings) return "";
  return rewardLine({ ...summary, springFilled: false, visitors: [] });
}

/**
 * The end of the evening: the day itself, their own words first, and under it who came by. After a
 * hard day somebody to talk to stands over the story and is as easy to press. Somebody with a letter
 * about their home has the day and nothing else: the woods are there when they go there.
 */
export function Ending({
  date,
  before,
  onDone,
}: {
  date: DateKey;
  before: Data | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const { calm } = useTheme();
  const data = useData();
  // The same list as on the day's own page.
  const day = dayToRead(data, date);
  const letter = !!openLetter(data);
  const visit = letter ? null : broughtBy(before, data, date);
  const talk = !!day && mayWantToTalk(day);
  if (!day) return null;
  const gift = letter || closingFor(day) === "hard" ? "" : promised(before, data);
  return (
    <>
      {/* The page is laid down. */}
      <Animated.View style={arrive(calm, { y: -14, scale: 1.03, ms: 640 })}>
        <WholeDay day={day} />
      </Animated.View>
      {talk || visit ? (
        <View style={styles.rows}>
          <Lines>
            {talk ? (
              <Line
                title={reflect.closing.talk}
                spot="chairs"
                onPress={() => router.push("/help?need=talk")}
              />
            ) : null}
            {visit ? <Story visit={visit} onDone={onDone} /> : null}
          </Lines>
        </View>
      ) : null}
      {gift ? <T tone="inkSoft">{gift}</T> : null}
    </>
  );
}

/**
 * Their story opens over the page. Closed, the page is there again. Read to the end, the evening is
 * over too.
 */
function Story({ visit, onDone }: { visit: Visit; onDone: () => void }) {
  const data = useData();
  const { view, waiting } = useGlade();
  const { row } = useDrawing();
  const [open, setOpen] = useState(false);
  const id = visit.visitorId;
  if (!isVisitor(id)) return null;
  // It can be read again tonight. Only somebody who has asked them something waits for an answer.
  const seenAt = openOffer(data, visit) ? visit.seenAt : null;
  return (
    <>
      <Line
        title={glade.visitors.read({ ...visit, seenAt })}
        art={<VisitorPortrait id={id} size={row} part={partOf(visit)} />}
        onPress={() => setOpen(true)}
      />
      {open && (
        <ListenPage
          open
          first={visit.id}
          here={view.here}
          waiting={waiting}
          onClose={() => setOpen(false)}
          onDone={onDone}
        />
      )}
    </>
  );
}

// The paper lies crooked and needs a little more room than its height.
const styles = StyleSheet.create({ rows: { marginTop: gap.under } });
