/** Words for past look-backs (`/history`). Lists names, never totals. */

export const history = {
  title: "Your look-backs",
  body: "Every day you've written about, newest first.",
  empty: {
    title: "Nothing here yet",
    body: "After your first look-back, you'll find it here.",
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
    nothingIn: "Nothing came in",
    nothingOut: "Nothing went out",
    left: "Left behind",
    leftTimes: (n: number) =>
      n === 1 ? "Once, you left something behind" : `${n} times, you left something behind`,
    feelings: "How it felt",
    reasons: "What made it hard",
    learned: "What you noticed",
    thought: "Your kinder thought",
    rating: "The day",
  },

  edit: "Change this look-back",
  closed:
    "You can change a look-back until the end of the next day. After that, it's here to read.",
  remove: {
    button: "Delete this look-back",
    title: "Delete this look-back?",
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
