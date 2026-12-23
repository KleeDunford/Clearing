/** Words for Settings > Account: optional, email code, nothing else to remember. */
export const account = {
  title: "Account",
  lede: "You don't need an account to use Clearing. It does one job: it keeps a copy of your entries online.",
  copied: {
    heading: "What is copied",
    body: "Everything you write in Clearing, your answers in the lessons, and the glade.",
    never: "Photos and this device's settings are never copied.",
  },
  /** Builds with no online backup set up. */
  unavailable: "This version of Clearing has no online copy. You can save a backup file instead.",
  email: {
    label: "Email address",
    help: "We'll email you a code to sign in. There is no password.",
    send: "Email me a code",
    invalid: "That doesn't look like an email address. Please check it.",
  },
  code: {
    title: "Check your email",
    body: (email: string) =>
      `We sent a code to ${email}. It can take a minute to arrive. If you don't see it, look in your spam folder.`,
    label: "Code from the email",
    confirm: "Sign in",
    again: "Send a new code",
    sentAgain: "A new code is on its way.",
    change: "Use a different email",
  },
  problems: {
    wrongCode: "That code didn't work. Check the numbers, or ask for a new one.",
    tooMany: "That's a lot of tries in a short time. Wait a few minutes, then ask for a new code.",
    full: "Your online copy is full, so new entries aren't copied. Everything is safe on this device, and a backup file still saves all of it.",
    /** Another device has a newer Clearing, and this one can't read what it wrote. */
    newerVersion:
      "Another device of yours has a newer version of Clearing. Update the app here to go on copying. Everything is safe on this device.",
    /** For the online copy and the account. A lost reply can't tell us whether it was deleted. */
    notDeleted:
      "We couldn't tell whether it was deleted. Everything on this device is still here. Check your connection, then try again.",
    offline: "There's no connection right now. Everything is safe on this device.",
    unknown: "That didn't work. Nothing on this device has changed. Please try again.",
  },
  signedIn: {
    as: (email: string) => `Signed in as ${email}`,
    /** The first time a device joins an account that already has a copy. */
    joined:
      "What was here and what was online are together now. Where both had the same entry, the newer one stayed.",
    sync: {
      title: "Keep a copy online",
      on: "New entries are copied when you're connected.",
      off: "Nothing new is copied. What's already online stays there until you delete it.",
      last: (when: string) => `Last copied ${when}`,
      working: "Copying…",
      waiting: "Waiting for a connection. Everything is safe on this device.",
      failed: "The last copy didn't finish. Everything is safe on this device.",
      now: "Copy now",
    },
  },
  signOut: {
    button: "Sign out",
    title: "Sign out?",
    body: "Everything stays on this device, and the copy online stays where it is. New entries won't be copied until you sign in again.",
    confirm: "Sign out",
    cancel: "Stay signed in",
  },
  /** Empties the online copy and turns copying off. The account stays. */
  removeCopy: {
    button: "Delete the online copy",
    title: "Delete the online copy?",
    body: "This deletes what's kept online and turns copying off. Your account stays, and so does everything on this device.",
    confirm: "Delete the online copy",
    cancel: "Keep it",
    done: "The online copy is deleted. Everything on this device is still here.",
  },
  remove: {
    button: "Delete account",
    title: "Delete your account?",
    body: "This deletes your email address and the copy kept online. It can't be undone. Everything on this device stays here.",
    confirm: "Delete account",
    cancel: "Keep my account",
    done: "Your account and its online copy are deleted. Everything on this device is still here.",
  },
};
