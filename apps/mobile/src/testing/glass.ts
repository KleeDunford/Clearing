import { fireEvent, screen } from "@testing-library/react-native";

const glass = (question: string) => screen.getByRole("adjustable", { name: question });
/** What the glass for this question is filled to. Undefined until it is touched. */
export const levelOf = (question: string): number | undefined =>
  glass(question).props["aria-valuenow"];

/** Fills a <RatingTen> the way a screen reader does: up or down, one at a time. */
export async function fillGlass(question: string, level: number) {
  for (let i = 0; levelOf(question) !== level; i++) {
    if (i > 10) throw new Error(`"${question}" stays at ${levelOf(question)}, not ${level}`);
    const actionName = (levelOf(question) ?? 0) < level ? "increment" : "decrement";
    await fireEvent(glass(question), "accessibilityAction", { nativeEvent: { actionName } });
  }
}
