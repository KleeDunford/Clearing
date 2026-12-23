/** Words for past look-backs (`/history`). Lists names, never totals. */

export const history = {
  title: "Your look-backs",
  body: "Tap a day to read it.",
  empty: {
    title: "Nothing here yet",
    body: "Look back on a day, and you’ll find it here.",
    button: "Look back on today",
  },

  /** One line under a date in the list. */
  summary({ cameIn, wentOut }: { cameIn: string[]; wentOut: string[] }): string {
    const lines = [
      cameIn.length ? `Came in: ${names(cameIn)}` : "",
      wentOut.length ? `Went out: ${names(wentOut)}` : "",
    ].filter(Boolean);
    return lines.join(". ") || "Nothing came in or went out";
  },
  open: (date: string) => `Read ${date}`,

  day: {
    cameIn: "Came in",
    wentOut: "Went out",
    leftTimes: (n: number) =>
      n === 1
        ? "Something tempted you, and you left it behind"
        : `Something tempted you ${n === 2 ? "twice" : `${n} times`}, and you left it behind`,
    feelings: "How it felt",
    reasons: "What made it hard",
    learned: "What you noticed",
    thought: "Your kinder thought",
    rating: "The day",
  },

  edit: "Change what you wrote",
  closed:
    "You can change what you wrote until the end of the next day. After that, it’s here to read.",
  remove: {
    button: "Delete what you wrote",
    title: "Delete what you wrote?",
    body: "What you wrote for this day will be gone for good. The seeds you got for it stay yours.",
    yes: "Delete it",
    no: "Keep it",
  },
  removed: "That look-back is deleted.",
};

function names(items: string[]): string {
  const shown = items.slice(0, 3).map((item) => item.trim() || "something");
  return items.length > 3 ? `${shown.join(", ")} and more` : shown.join(", ");
}
