import { tools } from "@clearing/content/tools";
import { Columns, Line, Lines, Screen, Section, Sections } from "@/components";
import { useOpen } from "./use-open";

/** Every tool in one plain list (`/tools`), grouped by what someone is trying to do. */
export function ToolsScreen() {
  const open = useOpen();
  const groups = tools.groups.map((group) => (
    <Section key={group.title} title={group.title}>
      <Lines>
        {group.links.map(({ route, title, detail, spot }) => (
          <Line key={route} spot={spot} title={title} detail={detail} onPress={() => open(route)} />
        ))}
      </Lines>
    </Section>
  ));
  // Side by side on a wide page, with about as many lines in each.
  const half = Math.ceil(groups.length / 2);
  return (
    <Screen title={tools.title} lede={tools.body} back wide>
      <Columns>
        <Sections>{groups.slice(0, half)}</Sections>
        <Sections>{groups.slice(half)}</Sections>
      </Columns>
    </Screen>
  );
}
