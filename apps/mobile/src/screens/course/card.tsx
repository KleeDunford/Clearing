import type { CardBlock, CourseCard, ToolRoute } from "@clearing/content/course";
import type { LessonAnswers, Rating10 } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, HelpLink, RatingTen, T } from "@/components";
import type { IconName } from "@/components";
import { space } from "@/theme";
import type { Answer, Block } from "./answers";
import { Pick } from "./blocks/pick";
import { Example, Items, KeyIdea, Question } from "./blocks/reading";
import { SortGameTable } from "./blocks/sort-game";
import { TwoSides, Write } from "./blocks/write";
import type { SortGame } from "./use-sort-game";

/** The tool a lesson ends with. It has the footer to itself, so the card leaves it out. */
export function lessonTool(card: CourseCard): Block<"tool"> | undefined {
  const last = card.blocks.at(-1);
  return last?.type === "tool" ? last : undefined;
}

/** Everything on a card under its title, top to bottom. */
export function LessonCard({
  blocks,
  answers,
  onAnswer,
  onTool,
  game,
}: {
  blocks: readonly CardBlock[];
  answers: LessonAnswers;
  onAnswer: (id: string, value: Answer) => void;
  onTool: (route: ToolRoute) => void;
  game: SortGame | null;
}) {
  return blocks.map((block, i) => {
    switch (block.type) {
      case "text":
        return <T key={i}>{block.text}</T>;
      case "items":
        return <Items key={i} block={block} />;
      case "key":
        return <KeyIdea key={i} block={block} />;
      case "example":
        return <Example key={i} block={block} />;
      case "pick":
        return (
          <Pick
            key={i}
            block={block}
            value={answers[block.id]}
            onChange={(value) => onAnswer(block.id, value)}
          />
        );
      case "write":
        return (
          <Write
            key={i}
            block={block}
            value={answers[block.id]}
            onChange={(value) => onAnswer(block.id, value)}
          />
        );
      case "twoSides":
        return (
          <TwoSides
            key={i}
            block={block}
            value={answers[block.id]}
            onChange={(value) => onAnswer(block.id, value)}
          />
        );
      case "rate":
        return <Rate key={i} block={block} value={answers[block.id]} onAnswer={onAnswer} />;
      case "sortGame":
        return game && <SortGameTable key={i} game={game} />;
      case "tool":
        return <ToolLink key={i} block={block} onTool={onTool} />;
    }
  });
}

function Rate({
  block,
  value,
  onAnswer,
}: {
  block: Block<"rate">;
  value: Answer | undefined;
  onAnswer: (id: string, value: Answer) => void;
}) {
  return (
    <View style={styles.rate}>
      <Question>{block.question}</Question>
      <RatingTen
        value={typeof value === "number" ? (value as Rating10) : null}
        onChange={(n) => onAnswer(block.id, n)}
        label={block.question}
        low={block.low}
        high={block.high}
      />
    </View>
  );
}

const ICONS: Partial<Record<ToolRoute, IconName>> = {
  "/notebook": "book",
  "/patterns": "bar-chart-2",
};

/** A tool that a card in the middle of a lesson opens. They come back to the same card. */
function ToolLink({ block, onTool }: { block: Block<"tool">; onTool: (route: ToolRoute) => void }) {
  if (block.route === "/help") return <HelpLink label={block.label} />;
  return (
    <Button
      kind="secondary"
      icon={ICONS[block.route]}
      label={block.label}
      onPress={() => onTool(block.route)}
    />
  );
}

const styles = StyleSheet.create({ rate: { gap: space.m } });
