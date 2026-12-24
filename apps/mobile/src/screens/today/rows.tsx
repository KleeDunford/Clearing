import type { TodayAction } from "@clearing/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinkRow, T, useReveal } from "@/components";
import { useData } from "@/data";
import { space, useDrawing, useTheme } from "@/theme";
import { Answers, awayFor, isAsked } from "./answers";
import type { Asked, OnAnswer } from "./answers";
import { ActionArt } from "./art";
import { PutAway } from "./put-away";
import { rowWordsFor } from "./words";
import type { RowWords } from "./words";

/** One quieter thing on Today. A question opens in place. What the app offers has an X. */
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
  const size = useDrawing().row;
  const { title, detail, whole } = rowWordsFor(action, data);
  const away = awayFor(action, data);
  const row = {
    title,
    detail,
    art: <ActionArt action={action} size={size} />,
    first: true,
    // Beside an X an arrow is one sign too many.
    end: away ? <View /> : undefined,
  };
  return (
    <Ruled first={first}>
      {/* With another step on it, it is another question, and closed. */}
      {isAsked(action) ? (
        <Question
          key={detail}
          action={action}
          row={row}
          whole={whole}
          onAnswer={onAnswer}
          onOpen={onOpen}
        >
          {away ? <PutAway label={away.label} onPress={() => onAnswer(away)} /> : null}
        </Question>
      ) : (
        <Beside end={away ? <PutAway label={away.label} onPress={() => onAnswer(away)} /> : null}>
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

/** A row, and the X at the end of it: two things to press. */
export function Beside({ end, children }: { end: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.beside}>
      <View style={styles.row}>{children}</View>
      {end ? <View style={styles.end}>{end}</View> : null}
    </View>
  );
}

function Question({
  action,
  row,
  whole,
  onAnswer,
  onOpen,
  children,
}: {
  action: Asked;
  whole: RowWords["whole"];
  row: { title: string; detail?: string; art: ReactNode; first: boolean; end?: ReactNode };
  onAnswer: OnAnswer;
  onOpen: (route: string) => void;
  /** The X, if it has one. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const answers = useReveal(open);
  return (
    <>
      <Beside end={children}>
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
  end: { marginRight: -space.m },
});
