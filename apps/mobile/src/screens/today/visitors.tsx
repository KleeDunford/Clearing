import { theVisitor } from "@clearing/content/glade";
import { today as words } from "@clearing/content/today";
import type { Visit } from "@clearing/core";
import { useRouter } from "expo-router";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { LinkRow } from "@/components/lines";

/** One quiet line when somebody has come by the clearing and hasn't been heard yet. */
export function Visitors({ visits, first }: { visits: readonly Visit[]; first?: boolean }) {
  const router = useRouter();
  const [visit] = visits;
  if (!visit || !isVisitor(visit.visitorId)) return null;
  return (
    <LinkRow
      first={first}
      quiet
      title={words.visitors([...new Set(visits.map((v) => theVisitor(v.visitorId)))])}
      art={<VisitorPortrait id={visit.visitorId} size={56} />}
      onPress={() => router.navigate("/glade")}
    />
  );
}
