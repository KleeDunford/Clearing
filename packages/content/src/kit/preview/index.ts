/**
 * Words for the preview tools at the end of Settings. They are for someone trying the preview, not
 * for the people Clearing is made for, and a normal build leaves them out: import them from
 * "@clearing/content/kit/preview" and nowhere but the preview tools.
 */
export const previewWords = {
  heading: "Preview tools",
  lede: "For trying Clearing out. The real app doesn’t have these.",
  clock: {
    now: (when: string) => `The app thinks it is ${when}.`,
    tonight: "Go to tonight, 8 PM",
    morning: "Go to tomorrow morning",
    evening: "Go to tomorrow evening",
    real: "Go back to the real time",
  },
  example: {
    button: "Fill with three weeks of example days",
    title: "Fill with example days?",
    body: "Three weeks in the life of an invented person take the place of everything that is here now. This can’t be undone.",
    confirm: "Fill it",
    cancel: "Keep what’s here",
    done: "Three weeks are in, up to last night. Look at the Patterns, Rooms and Clearing tabs.",
    failed: "That didn’t work. Please try again.",
    open: "Go to Today",
  },
};
