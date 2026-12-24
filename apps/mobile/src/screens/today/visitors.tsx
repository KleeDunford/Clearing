import { theVisitor } from "@clearing/content/glade";
import { today as words } from "@clearing/content/today";
import { putAway, undoPutAway } from "@clearing/core";
import type { Visit } from "@clearing/core";
import { View } from "react-native";
import { LinkRow } from "@/components";
import { useData } from "@/data";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { useOpen } from "@/screens/tools/use-open";
import { useDrawing } from "@/theme";
import type { OnAnswer } from "./answers";
import { PutAway } from "./put-away";
import { Beside, Ruled } from "./rows";

/** One quiet line when somebody has come by the clearing and hasn't been heard yet. */
export function Visitors({
  visits,
  first,
  onAnswer,
}: {
  visits: readonly Visit[];
  first?: boolean;
  onAnswer: OnAnswer;
}) {
  const open = useOpen();
  const before = useData();
  const size = useDrawing().row;
  const [visit] = visits;
  if (!visit || !isVisitor(visit.visitorId)) return null;
  const title = words.visitors([...new Set(visits.map((v) => theVisitor(v.visitorId)))]);
  const label = words.putAway.label(title);
  const away = () =>
    onAnswer({
      label,
      said: words.putAway.said.week,
      rule: (d, at) => putAway(d, "visitors", at),
      undo: (d, at) => undoPutAway(d, "visitors", before, at),
    });
  return (
    <Ruled first={first}>
      <Beside end={<PutAway label={label} onPress={away} />}>
        <LinkRow
          first
          title={title}
          art={<VisitorPortrait id={visit.visitorId} size={size} />}
          end={<View />}
          onPress={() => open("/glade")}
        />
      </Beside>
    </Ruled>
  );
}
