import type { TodayAction } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, LinkRow, Tap } from "@/components";
import { useData } from "@/data";
import { radius, space, useTheme } from "@/theme";
import { Answers, isAsked, putAway } from "./answers";
import type { Asked, OnAnswer } from "./answers";
import { ICONS, wordsFor } from "./words";

/** The quieter things on Today, on ruled lines. A question opens in place. */
export function Rows({
  actions,
  onOpen,
  onAnswer,
}: {
  actions: readonly TodayAction[];
  onOpen: (route: string) => void;
  onAnswer: OnAnswer;
}) {
  const data = useData();
  const { color } = useTheme();
  if (!actions.length) return null;
  return (
    <View role="list">
      {actions.map((action, i) => {
        const { title, detail, label } = wordsFor(action, data);
        // How long it takes is enough here. Why this one is on the card.
        const about = action.kind === "lesson" && label ? label : detail;
        const row = { title, detail: about, icon: ICONS[action.kind], first: true };
        return (
          <View
            key={`${action.kind} ${action.kind === "letGo" ? action.sortId : ""}`}
            role="listitem"
            style={i > 0 && { borderTopWidth: 1, borderTopColor: color.line }}
          >
            {isAsked(action) ? (
              <Question action={action} row={row} onAnswer={onAnswer} onOpen={onOpen} />
            ) : action.kind === "questions" ? (
              <View style={styles.beside}>
                <View style={styles.row}>
                  <LinkRow {...row} onPress={() => onOpen(action.route)} />
                </View>
                <Tap
                  onPress={() => onAnswer(putAway(action, data))}
                  accessibilityLabel={putAway(action, data).label}
                  style={styles.away}
                >
                  <Icon name="x" size={22} color={color.inkQuiet} />
                </Tap>
              </View>
            ) : (
              <LinkRow {...row} onPress={() => action.route && onOpen(action.route)} />
            )}
          </View>
        );
      })}
    </View>
  );
}

function Question({
  action,
  row,
  onAnswer,
  onOpen,
}: {
  action: Asked;
  row: { title: string; detail: string };
  onAnswer: OnAnswer;
  onOpen: (route: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <LinkRow
        {...row}
        right={open ? "chevron-up" : "chevron-down"}
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <View style={styles.answers}>
          <Answers action={action} onAnswer={onAnswer} onOpen={onOpen} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  answers: { paddingBottom: space.l },
  beside: { flexDirection: "row", alignItems: "center" },
  row: { flex: 1 },
  away: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    marginRight: -space.m,
  },
});
