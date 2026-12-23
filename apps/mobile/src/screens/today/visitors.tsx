import { theVisitor } from "@clearing/content/glade";
import { today as words } from "@clearing/content/today";
import type { Visit } from "@clearing/core";
import { useRouter } from "expo-router";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { LinkRow } from "@/screens/tools/link-row";

/** One quiet line when somebody has come by the clearing and hasn't been heard yet. */
export function Visitors({ visits }: { visits: readonly Visit[] }) {
  const router = useRouter();
  const [first] = visits;
  if (!first || !isVisitor(first.visitorId)) return null;
  return (
    <LinkRow
      first
      quiet
      title={words.visitors([...new Set(visits.map((v) => theVisitor(v.visitorId)))])}
      left={<VisitorPortrait id={first.visitorId} size={56} />}
      onPress={() => router.navigate("/glade")}
    />
  );
}
