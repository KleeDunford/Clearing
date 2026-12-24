import type { CardBlock, CourseCard, ToolRoute } from "@clearing/content/course";
import { wordsFor } from "@clearing/content/supporter";
import type { LessonAnswers, Rating10 } from "@clearing/core";
import { livesTogether } from "@clearing/core/share";
import { StyleSheet, View } from "react-native";
import { HelpLink, Line, Lines, RatingTen, T } from "@/components";
import type { SpotName } from "@/components/art";
import { useData } from "@/data";
import { gap } from "@/theme";
import type { Answer, Block, Told as Known } from "./answers";
import { Pick } from "./blocks/pick";
import { Example, Items, KeyIdea, Question } from "./blocks/reading";
import { SortGameTable } from "./blocks/sort-game";
import { Replies, Told, Wrote } from "./blocks/told";
import { TwoSides, Write } from "./blocks/write";
import type { SortGame } from "./use-sort-game";

/**
 * Which tool goes in the footer, and what is left for the card. On the last card it is the tool
 * the lesson was about. Before that it is Help, so that the way there never waits under the fold.
 */
export function footerTool(
  blocks: readonly CardBlock[],
  isLast: boolean,
): { tool?: Block<"tool">; rest: readonly CardBlock[] } {
  const last = blocks.at(-1);
  if (last?.type !== "tool" || (!isLast && last.route !== "/help")) return { rest: blocks };
  return { tool: last, rest: blocks.slice(0, -1) };
}

/** Everything on a card under its title and its drawing, top to bottom. */
export function LessonCard({
  card,
  blocks,
  answers,
  told,
  onAnswer,
  onType,
  onTool,
  game,
}: {
  card: CourseCard;
  blocks: readonly CardBlock[];
  answers: LessonAnswers;
  /** The questions that the app could answer itself. */
  told: Known;
  onAnswer: (id: string, value: Answer) => void;
  /** For words, which come a letter at a time. */
  onType: (id: string, value: Answer) => void;
  onTool: (route: ToolRoute) => void;
  game: SortGame | null;
}) {
  const links = blocks.filter((block) => block.type === "tool");
  const cards = blocks.map((block) => {
    // A block that comes or goes while the card is up leaves the others as they are.
    const key = card.blocks.indexOf(block);
    switch (block.type) {
      case "text":
        return <T key={key}>{block.text}</T>;
      case "items":
        return <Items key={key} block={block} />;
      case "key":
        return <KeyIdea key={key}>{block.text}</KeyIdea>;
      case "example":
        return <Example key={key} block={block} />;
      case "wrote":
        return <Wrote key={key} block={block} value={answers[block.answer]} />;
      case "replies":
        return <Replies key={key} block={block} value={answers[block.answer]} />;
      case "told":
        return <Told key={key} block={block} />;
      case "pick":
        return (
          <Pick
            key={key}
            block={block}
            value={answers[block.id]}
            told={told.get(block.id)}
            onChange={(value) => onAnswer(block.id, value)}
          />
        );
      case "write":
        return (
          <Write
            key={key}
            block={block}
            value={answers[block.id]}
            told={told.has(block.id)}
            onChange={(value) => onType(block.id, value)}
          />
        );
      case "twoSides":
        return (
          <TwoSides
            key={key}
            block={block}
            value={answers[block.id]}
            onChange={(value) => onType(block.id, value)}
          />
        );
      case "rate":
        return <Rate key={key} block={block} value={answers[block.id]} onAnswer={onAnswer} />;
      case "sortGame":
        return game && <SortGameTable key={key} game={game} />;
      case "tool":
        return null;
    }
  });
  return (
    <>
      {cards}
      {links.length ? <Links links={links} over={card.spot} onTool={onTool} /> : null}
    </>
  );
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

/** The drawings those pages have in the rest of the app. */
const DRAWINGS: Partial<Record<ToolRoute, SpotName>> = {
  "/help?need=cleared": "call",
  "/notebook/memories?entry=new": "photo",
  "/patterns": "glasses",
};

/** Where a card in the middle of a lesson leads. They come back to the same card. */
function Links({
  links,
  over,
  onTool,
}: {
  links: readonly Block<"tool">[];
  /** The drawing of the card, which is not drawn again here. */
  over?: SpotName;
  onTool: (route: ToolRoute) => void;
}) {
  const { art } = wordsFor(livesTogether(useData()));
  const help = links.find(({ route }) => route === "/help");
  const drawing = (route: ToolRoute) => (route === "/share/room" ? art.room : DRAWINGS[route]);
  const pages = links.filter((link) => link !== help);
  return (
    <>
      {pages.length ? (
        <Lines>
          {pages.map(({ route, label }) => (
            <Line
              key={route}
              title={label}
              spot={drawing(route) === over ? undefined : drawing(route)}
              onPress={() => onTool(route)}
            />
          ))}
        </Lines>
      ) : null}
      {help ? <HelpLink label={help.label} /> : null}
    </>
  );
}

const styles = StyleSheet.create({ rate: { gap: gap.under } });
