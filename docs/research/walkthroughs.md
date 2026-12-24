# Walking through it as somebody else

Before Kody sees the app, people who know nothing about it live with it for days, three times over. They are AI agents playing a person, with a real browser, no access to the code and a clock that can be moved. They find what is confusing, unkind or broken. They can't say whether it helps. That takes real people, and `docs/release/readers.md` says who.

After each round the worst things are fixed first: what would make someone leave, what hurts, what is lost, what confuses, then the rest.

## Round 1, on commit `ed827f5`

| Who                                         | What they did                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| Ruth, 67, retired librarian, keeps things   | Ten days from the first evening, with her late husband's glasses on day five |
| Marcus, 48, picks things up from the curb   | Two weeks, starting in front of a table saw at a yard sale                   |
| Elena, 41, frightened for her mother        | A week and a half, with a visit that went badly                              |
| Dolores, 72, hears the screen and uses keys | Every screen without seeing it                                               |
| June, 58, in her seventh week               | Three more weeks, then a new phone with a backup                             |
| A tester                                    | Every way to break it                                                        |
| An art director and a product lead          | Every screen, and every promise                                              |

What they found, and what changed:

1. **The first evening was too long.** About thirty taps before anything useful. Now nine screens and 14 taps, or two taps to skip it. "Something is tempting me" is on the very first screen.
2. **Words were lost.** A look-back closed half-way was gone when another day was opened. Now it is offered by name, and saved as it is when its day closes. Two tabs join what was written.
3. **Their harshest sentence came back.** What people wrote in "one kinder thought" was shown again on other evenings. Now only what they choose to keep, and "Don't show me this again".
4. **The app said things they hadn't.** "Donated" for a Maybe box, reasons carried in from another day, a Maybe box after "No box". Gone.
5. **Help came too late.** The quick Pause asked three questions before it said anything. Now one tap shows their own rule or hope and the choice.
6. **Stuck on a dead husband's glasses, the app argued for letting go.** "You can keep this" is now first, and nothing about waste or tables is shown for a thing that holds a memory.
7. **A safety problem disappeared after the first evening.** It now stays on Today, one step at a time, until it is fixed.
8. **Supporters were forgotten outside the lessons.** They now have pages for the evening after a fight, a no to something dangerous, their home's safety and the next visit.
9. **A backup on a new phone lost to the welcome's fresh answers.** The old life now comes back, and the same room isn't there twice.
10. **Every screen had its own controls.** One way to choose, a glass of water in place of the number grids, three kinds of row, and more drawings with one meaning each.
11. **With a screen reader, pages opened in silence.** Focus now goes to the page's heading, and what changed is said.
12. **Patterns was long and sometimes wrong for small numbers.** Now up to three sentences, each with one thing to do, and nothing said about a weekday before three weeks of notes.

Left as it was: the browser's Back button leaves the look-back instead of going one step back. Nothing is lost by it.

## Round 2, on commit `b1a4875`

| Who                                                                    | What they did                                                                             |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Gloria, 71, a widow with a narrow hall                                 | Nine days: a safety step, a basket with her husband's shirts in it, one very hard evening |
| Andre, 37, picks up free things at 1 am                                | Twelve days, starting with a free sofa that had just been posted                          |
| Tom, 59, whose home was cleared by others while he was in the hospital | Six days, low, short answers                                                              |
| Carmen, 64, in her fourth week                                         | Four more weeks, every corner of it, then a new phone                                     |
| Nadia, 33, three hours away from her father                            | Two weeks, with a visit in the middle                                                     |
| Walt, 70, blind, with a keyboard                                       | Every screen, twice                                                                       |
| A tester                                                               | Every way to break it                                                                     |
| A design director                                                      | Every screen, at five sizes                                                               |

They found 156 things. What they were, and what changed:

1. **What they came for sank.** The button Andre needed at 1 am was under a lesson and yesterday's leftovers. Now "Something is tempting me" and two others are always on the first screen of Today, and what a person said they'd come back to leads, with its answers in the card.
2. **The app didn't know that some homes were emptied by others.** "What would you do with a clear room?" and "They meant well" nearly lost Tom three times. Now every question is true for both, the lesson is told from his side, and Help has a page: "Someone cleared my home without me".
3. **After "It's too much right now" it asked "Go again?"** Now Today says nothing about sorting for three days.
4. **The phone's own Back threw away what they had typed** outside the longest flows. Now nothing typed is lost, anywhere.
5. **Choosing sometimes turned the page and sometimes didn't.** Now it never does.
6. **The notebook had no tab.** It was what they loved most. It has one now, and opens on their own last words.
7. **"There's no empty spot" and then "Take it" was praised.** Now it asks what would have to leave first, and once, days later, where the thing ended up.
8. **A tool that asked ten pages of questions.** Thinking it through is now five, and stops at the answer.
9. **Seeds that didn't add up**, and a clearing that looked like a shop. One number everywhere now, and prices in words.
10. **Answers about safety in three places that didn't agree.** One answer now, and one step at a time: "Step 2 of 5".
11. **A supporter far away was told to use their own address.** Now there is a page for that, and their town's numbers can be saved.
12. **Too many kind words.** One reassurance per flow. About 1,500 words went from Today, the welcome and the lessons.
13. **Large text took the drawings away**, and a big screen was a stretched phone. Both fixed.
14. **On pages over the clearing, Help opened behind the page**, so nothing seemed to happen. Found while fixing something else.

Not changed, on purpose: the app doesn't search what people write for signs of danger (D55), "You can keep this" still comes first for a memory (D52), and a day still ends at 4 am (D34).
