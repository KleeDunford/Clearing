# Build brief

Read this first, then your work package. It is the contract between everyone building Clearing. The _why_ is in `docs/design/system.md` (features S1–S13, rewards I1–I7, safety X1–X6) and `docs/research/evidence.md` (F1–F20). Where this brief or `docs/decisions/0001-build-choices.md` differs from the design, they win.

Dashwood (`/home/user/Dashwood`, read-only) is the reference for patterns. Copy an idea, not a file, unless the file is pure rules. Never edit it.

## 1. Principles (from Kody's second brain)

| Code | Principle                                                                 | What it means here                                                                                                               |
| ---- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| P1   | Show value before asking for anything                                     | No account, email, price, permission or reminder prompt before the person has got something useful.                              |
| P2   | Lead with one thing on day one                                            | Day 1 teaches the evening look-back and nothing else. Every screen has one main action.                                          |
| P3   | Help now, build habits later, need it less                                | Tools always open. Reminders thin out as habits settle, and the app says so with pride. Never tries to increase time in the app. |
| P4   | Reflection, reframing, habits, course and incentives feed each other      | Finishing something always leads to the next useful thing. The parts working together matters more than stopping cheats.         |
| P5   | A habit roadmap, not a personality type                                   | Results are "the habits to build, biggest sticking point first". Never a type, score or label.                                   |
| P6   | Organise around the person's real decision                                | "Something is tempting me", "I want to sort a small area", "I'm stuck on one thing". Not "Pauses" and "Sessions".                |
| P7   | Clear and usable before pretty                                            | If a look makes it harder to read, the look goes.                                                                                |
| P8   | Plain, functional copy, approved line by line                             | Words say what the thing does. All of them live in `packages/content` so Kody can read and change them in one place.             |
| P9   | Don't add what can't be kept up                                           | Nothing that needs a moderator, a server to run, or content that goes stale.                                                     |
| P10  | Plan for store review; ask for the least access; work offline; no lock-in | No health claims. A permission is asked for at the moment it is used. Everything works with no connection. Data can be exported. |
| P11  | Keep guesses labelled as guesses                                          | A choice nobody has tested says so in code comments or docs. Never invent a fact, number, quote or testimonial.                  |
| P12  | Reward the practice, never the things thrown out                          | Same reward for a slip and a win. No item counts, no streaks, nothing ever lost.                                                 |
| P13  | Fewest steps                                                              | Every optional question can be skipped. Pre-fill what the app already knows.                                                     |

## 2. The person

Aged 40 to 75, often tired or low, often ashamed, may read slowly, may have shaky hands, may share a home with someone who is angry about the clutter. They may be crying when they open it. They have been lectured before.

## 3. Words

- Plain English, US spelling, reading age about 11. Short sentences. Second person. Sentence case.
- Say "things", "came in", "let go", "room to live". Never say hoarder, hoarding disorder (except in the course day that explains it and in Help), clutter as an insult, junk (except "junk mail"), mess, dirty, lazy, addict, failure, should, just, simply, only.
- Never praise throwing away and never scold bringing in or keeping. "You decided" is praise. "You kept it" is a fact.
- A slip is information. "Something came in. You wrote it down. That's the habit."
- No exclamation marks, no emoji, no em dashes, no "journey", "empower", "unlock your". No guilt ("we missed you"), no urgency, no countdowns.
- No claims that Clearing treats, cures, or is proven. No statistics in the app unless the research package has checked it at the source.
- Don't name or quote _Buried in Treasures_ or any test instrument in the app.
- Every string a person can see or hear, including accessibility labels specific to a screen, comes from `packages/content/src/<feature>/index.ts`, exported as plain objects and small functions for anything with a number or a name in it. Screens contain no sentences.

- **Say it once, and stop.** One reassurance per flow, on its first page. Where a button or a heading says it already, the line goes. An example in the field ("Such as …") takes the place of "You can leave this blank". An ending says what is saved, shows it, and stops. No slogans: "That's the habit." is in the first lesson only, and "You decide" once, in the welcome.
- **Never say of them what they didn't say.** No feeling, thought, blame or reason is guessed. A line that names a feeling appears only when they picked that feeling. Every line has to be true on every day it can appear.
- **One name for one thing**, the same in the tool, the lesson, the button, the list and Patterns. "Pause", "glade", "roadmap" and "slip" are only names in the code.

| What                               | Its name                                                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The app                            | Clearing. Never the place with the animals                                                                                                                                                |
| The place with the animals         | The woods (tab: Woods)                                                                                                                                                                    |
| The tools                          | Something is tempting me · Sort a small area · I'm stuck on one thing · A few more questions · Maybe box · Your safety list · Your monthly check · Patterns · Your rules · What's waiting |
| The five habits, and their lessons | Looking back each evening · Bringing less in · Practicing letting go · A home for what stays · Safe at home. The page of all five: Your five habits                                       |
| The choice when something tempts   | Leave it · Wait · Get it. Online: Don't buy it · Wait · Buy it                                                                                                                            |
| What they hope for                 | What you'd like to do at home                                                                                                                                                             |
| Buttons                            | Continue · Show me another · I've decided · Put this in my notebook · Done · Not today · Skip · Save                                                                                      |

## 4. Always true

- They can always keep, always take, always skip, always stop, always go back. Closing a flow half-way keeps a draft or says clearly that nothing was saved.
- Rewards never depend on what was logged. No code path compares amounts, counts items or shows a total of things discarded as an achievement.
- Nothing is ever lost for being away. No streak, no "you missed".
- **Choosing only chooses.** No answer turns the page by itself: they press the button. Short questions that belong together share a page.
- **Every letter is kept as it is typed**, also when the phone's own Back is pressed in the same second, the page is reloaded, or they try a ready-made answer (`useDraft`). The phone's Back does what the arrow does: one step back, with the answers in place.
- **A home that somebody else cleared is a normal case.** Every question is true for a full home and for an emptied one. No screen says that a clear room is good news.
- **A letter with a date leads.** From "I have a letter, or an inspection" on, its day stands under the greeting until it has passed. Its first step, the way out, the paths and the stove come before lessons, and so does a step that waits in a room. On the day itself it is the card on Today. After it nothing about the visit is offered. "They're coming back" is one row until there is a new day, and a new day asks them to tell whoever they asked to come. No counting down.
- **What they know isn't right comes before what they aren't sure of.** Today, Rooms, the safety list and the lesson go by one order (`safetyOpen`), and call each place by one name.
- **What was planned for a day is on Today that morning**, and whether it is gone is asked in the evening. "Not today" has "Pick another day" beside it. No question says that a pile left by itself.
- **On the look-back, the last answer counts.** A line that something left is an answer like the ones on Today, the moment it is there. Without the line the thing waits to leave again, or to be decided about again. An evening that closes by itself says what is true then.
- **Whatever they told the app about a day has a line on it**, which can be taken out, so a day with something in it is never called quiet. A new kind of record needs its line in `reflect/notes.ts`; a test goes through all of them. What they buy online is "Ordered" that evening, and came in on the day it came.
- **Things at home and things in a store are two lists of thoughts.** "It was never yours" is never shown for a thing that is already home. Buying online, parcels and sending things back are as normal as the curb.
- **Not everything at home is theirs.** Where something is moved or sorted: "Ask first about anything that isn't yours." Nothing is moved into another room. Whoever comes for somebody else is asked once whether they live together, and from then on every page fits that.
- **After "It's too much right now"** Today says nothing about sorting for three days. The spot waits where they sort.
- **What Today offers can be put away** for a week with one X. What they said they'd come back to is answered, and never hidden ("2 more are waiting", and all of it in What's waiting).
- **No arithmetic on them.** The app counts seeds to know what there is to give. No page shows a number of them, or a price.
- The app doesn't read what they write to look for signs of danger. It would miss some and frighten others. After both hard kinds of day the offer to talk to someone is there instead.
- Help (`/help`) can be reached from Today, from the settings, and from any screen that asks about distress or danger, before and after the welcome.
- The app never sends a photo anywhere, and photos are not in backup files or sync. The app says so where a photo is added. An iPhone's own iCloud backup can still hold them (D10 in `docs/decisions`), and the Privacy page says that.
- Nothing personal is ever sent anywhere unless the person turns on backup or shares it themselves. There is no analytics or crash reporting in this build.

## 5. How the code fits together

```
packages/core      Rules. Pure TypeScript, no dependencies, no clock, no Math.random, no words a person reads.
packages/content   Words and course cards. Pure data. May import types from core.
apps/mobile/src    app/ routes only · screens/ one folder per feature · components/ shared kit
                   data/ store and hooks · services/ device features · theme/
supabase           Optional backup. The app runs without it.
```

- **Data.** `packages/core/src/types/index.ts` is the whole database. Read it before anything else. You may add an optional field or a union member that your feature needs (say so in your report); don't rename or remove.
- **Writing.** Rules are functions `(data, input, now) => Change[]`. Screens call `commit(rule(store.getData(), input, now()))` once per user action, so everything from that action saves together. To chain rules, apply the first result with `applyChanges` before calling the second.
- **Reading.** `const data = useData()`, then core selectors. `useToday()`, `useNow()` for time. Never `Date.now()` outside `services/clock.ts`.
- **Ids.** `makeId(now, entropy)`, with entropy from `expo-crypto`'s `randomUUID()` in the app.
- **Look.** Only `useTheme()` colours and the kit in `components/`. Read the kit files; `components/index.ts` names them all. One white card a page at most. People write on ruled lines (`Field`), in the serif italic, and it looks the same in the notebook. A row has a drawing (`Spot`); line icons are for the tab bar, Help, Settings, X and chevrons. No hex codes in screens, except in `art/` files. If the kit lacks something two features need, tell the orchestrator in your report; if one feature needs it, keep it in that feature's folder.
- **Accessibility.** Text 16 or more, body 18; targets 48; contrast 4.5:1; never colour alone; labels on every control; focus moves to the new step's title in a flow; works at text size "larger" and at 320 px wide, in light and dark, and with reduced motion.
- **Works on** iOS, Android and web. Guard native-only calls. No `Alert.alert` (it does nothing on web): use `Confirm`.
- **Files** in kebab-case, one feature per folder, styles at the bottom, tests beside the file. Comments explain why, in plain words.

## 6. How to work

- You have your own git worktree. Work only in the paths your package lists as yours. If you need a change elsewhere, make the smallest possible one and report it.
- Tests: core rules get real unit tests of the rules that matter (rewards can't be paid twice, a slip earns the same, nothing is lost), not of every line. Screens get one test of the main path with `@testing-library/react-native` if it earns its keep; the browser walk-through matters more.
- Check with `npx tsc -p packages/core`, `npx tsc -p packages/content`, `npx tsc --noEmit -p apps/mobile`, `npx eslint <your paths>`, and `npx jest <your files>` from the package folder. Format with `npx prettier --write <your files>`.
- Screens: export the web app (`cd apps/mobile && npx expo export -p web --output-dir <a folder outside the repo>`, about 20 seconds), drive it with `tooling/web.mjs`, and **look at the screenshots** in light, dark, at 320 px wide and with larger text. Fix what looks wrong. A screen nobody has looked at is not finished.
- Commit to your worktree's branch with a clear message ending with the attribution lines you were given. Commit only your files (`git add <paths>`). Don't push, don't open a pull request, don't touch other worktrees.
- Never commit screenshots, build output or `.env` files.
- Your final message is data for the orchestrator: what works, what you did not do, contracts others need (function signatures, routes and params), changes outside your paths, and anything you guessed.

## 7. Shared names

- **Visitors:** `robin`, `hedgehog`, `rabbit`, `heron`, `fox`, `owl`, `deer`, `otter`, `traveler`.
- **Things in the glade:** `basket`, `lantern`, `stool`, `stoneDish`, `windChime`, `teapot`, `umbrella`, `kite`.
- **Parts of the woods:** `glade` (always open), `pond`, `stream`, `orchard`, `hilltop`.
- **Flowers:** `bluebells`, `primroses`, `poppies`, `heather`.
- **Course days:** `me-1` … `me-10`, `supporter-1` … `supporter-4`.
- **Habits** (`HabitKey`): `reflect` look back each evening · `pause` pause before bringing something in · `sort` practise letting go · `place` give what stays a home · `safe` keep the way clear.
- **Tabs:** `/` Today, `/learn`, `/rooms`, `/notebook`, `/glade`.
- **Routes:** `/patterns` (from the notebook), `/welcome`, `/tools`, `/roadmap` (Your five habits), `/course/[id]`, `/pause`, `/pause/waiting` (What's waiting), `/sort`, `/maybe`, `/maybe/[id]`, `/reframes`, `/reflect/[date]`, `/history`, `/notebook/[part]`, `/room/[id]` (`new` to add one), `/safety`, `/safety/letter`, `/safety/send`, `/check-in`, `/help` (`?need=` opens one part), `/share`, `/share/visit|fight|home|room|throwing|showing` (for a supporter), `/settings`, `/settings/hope|who|reminders|backup|privacy|about|account`.
