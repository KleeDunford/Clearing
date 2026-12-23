import { pauseWords } from "@clearing/content/pause";
import { sortWords } from "@clearing/content/sort";
import { today as words } from "@clearing/content/today";
import { draftOf } from "@clearing/core";
import type { TodayPlan } from "@clearing/core";
import { LinkRow, Panel, Section } from "@/components";
import type { IconName } from "@/components";
import { useData } from "@/data";

type Kind = TodayPlan["helpNow"][number]["kind"];
const ICON: Record<Kind, IconName> = {
  tempted: "shopping-bag",
  sort: "archive",
  stuck: "help-circle",
  talk: "phone",
};

/**
 * Help for this minute: always here, always under the same names. One left half-way says so, and
 * asks there whether to go on or start over.
 */
export function RightNow({
  items,
  onOpen,
}: {
  items: TodayPlan["helpNow"];
  onOpen: (route: string) => void;
}) {
  const data = useData();
  if (!items.length) return null;
  const halfway: Partial<Record<Kind, string>> = {
    tempted: draftOf(data, "pause") ? pauseWords.resume.title : undefined,
    sort: draftOf(data, "sort") ? sortWords.resume.title : undefined,
  };
  return (
    <Section title={words.helpNow.title}>
      <Panel>
        {items.map(({ kind, route }, i) => (
          <LinkRow
            key={kind}
            first={i === 0}
            icon={ICON[kind]}
            title={words.helpNow.items[kind].title}
            detail={halfway[kind]}
            onPress={() => onOpen(route)}
          />
        ))}
      </Panel>
    </Section>
  );
}
