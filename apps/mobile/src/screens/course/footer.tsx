import type { ToolRoute } from "@clearing/content/course";
import { lessonWords } from "@clearing/content/learn";
import { isEvening, journalDateFor } from "@clearing/core";
import { Button } from "@/components";
import { useData, useNow } from "@/data";
import type { Block } from "./answers";
import type { SortGame } from "./use-sort-game";

/** While the sorting practice is going, the main button runs it, so it can't be left by mistake. */
export function GameFooter({
  game,
  onNext,
  onSkip,
}: {
  game: SortGame;
  onNext: () => void;
  onSkip: () => void;
}) {
  const words = lessonWords.game;
  if (!game.pile) return <Button kind="quiet" label={words.skip} onPress={onSkip} />;
  const isLast = game.at + 1 === game.block.things.length;
  return <Button label={isLast ? words.last : words.next} onPress={onNext} />;
}

/** The last card: open the tool the lesson was about, or finish without it. Both finish the day. */
export function LastCardFooter({
  label,
  tool,
  onFinish,
  onTool,
}: {
  label: string;
  tool: Block<"tool"> | undefined;
  onFinish: () => void;
  onTool: (route: ToolRoute) => void;
}) {
  const data = useData();
  const now = useNow();
  if (!tool) return <Button label={label} onPress={onFinish} />;
  // A look-back belongs to the evening. Before then, finishing is the main thing to do.
  const later =
    tool.route === "/reflect/today" &&
    (!isEvening(data, now) || Boolean(data.reflections[journalDateFor(now)]));
  const finish = <Button kind={later ? "primary" : "secondary"} label={label} onPress={onFinish} />;
  const open = (
    <Button
      kind={later ? "secondary" : "primary"}
      label={tool.label}
      onPress={() => onTool(tool.route)}
    />
  );
  return later ? (
    <>
      {finish}
      {open}
    </>
  ) : (
    <>
      {open}
      {finish}
    </>
  );
}
