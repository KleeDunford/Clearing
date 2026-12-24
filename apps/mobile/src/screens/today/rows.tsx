import type { TodayAction } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinkRow, T, useReveal } from "@/components";
import { useData } from "@/data";
import { YourNote } from "@/screens/pause/your-note";
import { space, useTheme } from "@/theme";
import { Answers, awayFor, isAskedHere } from "./answers";
import type { Asked, OnAnswer } from "./answers";
import { ActionArt } from "./art";
import { useRowArt } from "./fit";
import { PutAway } from "./put-away";
import { rowWordsFor } from "./words";
import type { RowWords } from "./words";

/**
 * One quieter thing on Today, with an arrow: to its page, or down when it is a question that opens
 * in place. What the app offers has an X after the arrow. A promise and a safety step have their "not
 * now" inside.
 */
export function Row({
  action,
  first,
  onOpen,
  onAnswer,
}: {
  action: TodayAction;
  first?: boolean;
  onOpen: (route: string) => void;
  onAnswer: OnAnswer;
}) {
  const data = useData();
  const size = useRowArt();
  const { title, detail, whole } = rowWordsFor(action, data);
  const away = awayFor(action, data);
  const x = away ? <PutAway label={away.label} onPress={() => onAnswer(away)} /> : null;
  const row = { title, detail, art: <ActionArt action={action} size={size} />, first: true };
  return (
    <Ruled first={first}>
      {/* With another step on it, it is another question, and closed. */}
      {isAskedHere(action, data) ? (
        <Question
          key={detail}
          action={action}
          row={row}
          end={action.kind === "offer" ? x : null}
          whole={whole}
          onAnswer={onAnswer}
          onOpen={onOpen}
        />
      ) : (
        <Beside end={x}>
          <LinkRow {...row} onPress={() => action.route && onOpen(action.route)} />
        </Beside>
      )}
    </Ruled>
  );
}

/** One line of the list. */
export function Ruled({ first, children }: { first?: boolean; children: ReactNode }) {
  const { color } = useTheme();
  return (
    <View role="listitem" style={!first && { borderTopWidth: 1, borderTopColor: color.line }}>
      {children}
    </View>
  );
}

/** A row, and the X at the end of it: two things to press. Without one, its place stays free. */
export function Beside({ end, children }: { end: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.beside}>
      <View style={styles.row}>{children}</View>
      <View style={styles.end}>{end}</View>
    </View>
  );
}

function Question({
  action,
  row,
  end,
  whole,
  onAnswer,
  onOpen,
}: {
  action: Asked;
  /** The X, for a question of the app's own. */
  end: ReactNode;
  whole: RowWords["whole"];
  row: { title: string; detail?: string; art: ReactNode; first: boolean };
  onAnswer: OnAnswer;
  onOpen: (route: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const answers = useReveal(open);
  return (
    <>
      <Beside end={end}>
        <LinkRow
          {...row}
          detail={(open && whole?.detail) || row.detail}
          right={open ? "chevron-up" : "chevron-down"}
          expanded={open}
          onPress={() => setOpen(!open)}
        />
      </Beside>
      {open && (
        <View ref={answers} style={styles.answers}>
          {action.kind === "waiting" && action.note ? <YourNote text={action.note} /> : null}
          {whole ? <T>{whole.text}</T> : null}
          <Answers action={action} onAnswer={onAnswer} onOpen={onOpen} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  answers: { paddingBottom: space.l, gap: space.m },
  beside: { flexDirection: "row", alignItems: "center" },
  row: { flex: 1 },
  // The X ends where the arrows of the other list end.
  end: { width: 40, marginRight: -11 },
});
