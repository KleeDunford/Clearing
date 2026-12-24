import { glade } from "@clearing/content/glade";
import { reflect } from "@clearing/content/reflect";
import { mayWantToTalk, rewardSummary } from "@clearing/core";
import type { Data, DateKey, Visit } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Line, Lines } from "@/components";
import { Settle } from "@/components/motion";
import { useData } from "@/data";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { ListenPage } from "@/screens/glade/listen-page";
import { useGlade } from "@/screens/glade/use-glade";
import { DayPaper } from "@/screens/history/day-paper";
import { useDrawing } from "@/theme";

/** The visitor this look-back brought, the one with a story first. Null after a change to an old one. */
function broughtBy(before: Data | null, data: Data, date: DateKey): Visit | null {
  const [first] = before ? rewardSummary(before, data).visitors : [];
  return (first && isVisitor(first) && data.visits[`${date}:${first}`]) || null;
}

/**
 * The end of the evening: the page they wrote, and under it who came by. After a hard day somebody
 * to talk to stands over the story and is as easy to press.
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
  const data = useData();
  const day = data.reflections[date];
  const visit = broughtBy(before, data, date);
  const talk = !!day && mayWantToTalk(day);
  if (!day) return null;
  return (
    <>
      <Settle>
        <DayPaper day={day} />
      </Settle>
      {talk || visit ? (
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
      ) : null}
    </>
  );
}

/** Their story opens right here. The end of it is the end of the evening too. */
function Story({ visit, onDone }: { visit: Visit; onDone: () => void }) {
  const { view, waiting } = useGlade();
  const { row } = useDrawing();
  const [open, setOpen] = useState(false);
  const id = visit.visitorId;
  if (!isVisitor(id)) return null;
  return (
    <>
      <Line
        title={glade.visitors.read(visit)}
        art={<VisitorPortrait id={id} size={row} />}
        onPress={() => setOpen(true)}
      />
      {open && (
        <ListenPage open first={visit.id} here={view.here} waiting={waiting} onClose={onDone} />
      )}
    </>
  );
}
