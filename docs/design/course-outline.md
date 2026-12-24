# The course

The course as written, one line a day. The lessons themselves are in `packages/content/src/course`, and `docs/copy/course-me.md` and `course-supporter.md` hold them for reading. The first plan, from 2026-12-01, is in this file's history. The findings behind each card (F1…) are named on the card in the code.

## How it works

- **One lesson a day is suggested, four to seven minutes.** Today and Learn ask the same rule (`packages/core/src/course/next.ts`), and say why it is that one. All of them are open from the first day, and can be read again. A day ends at 4 AM.
- **Only Day 1 is asked for.** It teaches one habit: the evening look-back. Everything after it can be left. After three evenings of looking back it counts as known, and nothing pushes it.
- **Day 1 comes first for everyone.** Then comes the lesson for the habit they are on, then "Bringing less in" if they said things come in free or found, and then the rest in order. Two go before all of that: a lesson they stopped in, and "Bringing less in" once two things in their notes were free or found.
- **One they leave alone makes way.** After three days on Today or Learn without being opened, a lesson goes behind the others. "Practicing letting go" waits as well while sorting is too much for them.
- **A lesson doesn't ask what the app knows.** It shows their room, hope, rule or safety answer, asks if it's still so, and saves a change in the one place that holds it. The words for that are in `again`, and a block can wait for a fact with `when` or make way for one with `unless`.
- **No lesson locks a tool.** Every tool works from the first minute. A lesson shows a tool and ends by offering to open it.
- **No answer is wrong.** Most cards ask something. A reply explains, and never marks.
- **Some answers are used later:** their "why", how things come in, the kinds of pull, a thought in their own words, and a rule of their own.

## For the person

| Day | Title                     | What they can do after it                                                                    | Habit                              | Opens                    |
| --- | ------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------ |
| 1   | Looking back each evening | Look back on a day in about two minutes. A hard day counts the same as an easy one.          | Look back each evening             | Look-back                |
| 2   | What the room is for      | Name what they want the room for, and pick a room to start with. Mixed feelings are allowed. |                                    | Rooms                    |
| 3   | Why letting go is hard    | Tell what holds them to a thing: a feeling, a memory, control, waste, or fixing it.          |                                    | Look-back                |
| 4   | Bringing less in          | Ask a few questions when something tempts them. Taking it stays allowed.                     | Pause before bringing something in | Something is tempting me |
| 5   | Practicing letting go     | Sort one small area for a short time, with a guess before and a check after.                 | Practice letting go                | Sort                     |
| 6   | Thinking it through       | Look again at the thought that keeps a thing where it is, and say it their own way.          |                                    | Stuck on one thing       |
| 7   | A home for what stays     | Give the things they use a place they can find again.                                        | Give what stays a home             | Rooms                    |
| 8   | Safe at home              | Find the one or two things that would make home safer. Nothing has to leave.                 | Keep the way clear                 | Safety list              |
| 9   | Getting support           | Ask for the help they'd welcome, and turn down the other kind.                               |                                    | Help, Share              |
| 10  | Keeping it going          | Know their early signs, and what to do in a bad week. Needing the app less is good news.     |                                    | Patterns, monthly check  |

Day 3 is the one lesson that says "hoarding", and says it kindly.

## For someone who cares about them

| Day | Title                  | What they can do after it                                                          |
| --- | ---------------------- | ---------------------------------------------------------------------------------- |
| 1   | What is going on       | Hear the reason behind "I need this", and know what is and isn't theirs to change. |
| 2   | What helps             | Help without deciding for them, and make one small offer.                          |
| 3   | What backfires         | Put down one of four habits that feel like help and make it harder.                |
| 4   | Looking after yourself | Say a limit kindly, and know when to bring in more help.                           |

## Changed since the first plan

| First plan                                                 | Now                                                                            | Why                                                        |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Day 1 taught the five steps, the reflection and the glade. | Day 1 teaches the look-back.                                                   | D15 in [the decisions](../decisions/0001-build-choices.md) |
| Tools unlocked on Days 1, 4, 5, 6 and 10.                  | Everything is open from the start.                                             | D16                                                        |
| One order for everyone.                                    | The habit they are on comes second.                                            | D17                                                        |
| Modeled on _Buried in Treasures_.                          | Our own course. The order of ideas is close, because the research is the same. | D2                                                         |
| Inviting a support person was for later.                   | Four lessons for them, and messages to send.                                   | D1                                                         |

## If you change it

- A card's `id` must not change once people have the app: their answers are saved under it.
- A card that rests on a finding names its code from `docs/research/evidence.md`. [What the app may say](../research/verification-2026-12.md#sentences-for-the-app) is in the check of the research.
- Run `pnpm copy` afterward, so the reading copy matches.
