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
12. **Too many kind words.** One reassurance per flow. About 1,300 words went from Today, the welcome and the lessons.
13. **Large text took the drawings away**, and a big screen was a stretched phone. Both fixed.
14. **On pages over the clearing, Help opened behind the page**, so nothing seemed to happen. Found while fixing something else.

Not changed, on purpose: the app doesn't search what people write for signs of danger (D55), "You can keep this" still comes first for a memory (D52), and a day still ends at 4 am (D34).

## Round 3, on commit `ad57f4f`

| Who                                                     | What they did                                                                                 |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Henry, 76, a landlord's letter with an inspection in it | From the letter to the day after the inspection, with the largest text                        |
| Priya, 29, buys online at night                         | Two weeks in ninety-second visits: a cart, a sale until midnight, a forgotten parcel, returns |
| Lou, 52, lives with a partner who keeps everything      | Ten days through the door for others, and then through the other one                          |
| June, 60, has used it for three weeks                   | Two more months, with nine days away, and then her notebook from end to end                   |
| A tester                                                | What was left from round 2, and every way to break what was new                               |
| An editor and an art director                           | Every sentence, and every screen                                                              |

They found more than 130 things. What they were, and what changed:

1. **A man with a letter got a lesson.** The day of his inspection was nowhere, and Today went quiet while the stove still wasn't safe. Now "I have a letter, or an inspection" is one of the first answers in the welcome. Its day stands on Today, "You can ask for more time" comes first, and there is a note to the landlord ready to change and send.
2. **Buying online was treated like a curb.** Every example was a parking lot. Now the lesson, the thoughts, the questions and the ways out know a cart, a parcel, a return and its last day.
3. **What was planned for a day came up after it.** Now it is on Today that morning, and the evening asks whether it is gone. "Not today" has "Pick another day" beside it. What's waiting has all of it on one page.
4. **People who live together were told about visits.** Now they are asked once, and every page fits. There are two new pages: "I'm about to throw something out", and "If you need room, or time away".
5. **It named feelings nobody had picked.** "Being ashamed is tiring", on her mother's birthday. Now a line that names a feeling appears only when they picked it. A test makes up 200 days and reads every line that could show.
6. **Thoughts for the store were shown at home:** "It was never yours to keep", about a husband's things. They are two lists now.
7. **Letters were lost** when Back was pressed in the same second. Now every one is saved as it is typed, and the phone's Back goes one step back.
8. **It said kind things twice, and wise things at the end.** The slogans are gone. An ending says what is saved, shows it, and stops.
9. **Four things were called clearing, and tools had two names.** One name for each now, and the woods are the woods.
10. **Seeds were a sum that didn't come out.** No page shows a number of them any more.
11. **It asked the same person to sort things that weren't theirs.** Now: "Ask first about anything that isn't yours", and "It isn't mine" is one of the answers.
12. **After the tenth lesson there was nothing.** Now Learn has one page a week, often with a line they wrote themselves.
13. **In a browser, a week away can clear everything,** and Settings said that nothing could be lost. Now it says what is true, and offers a copy at the right time.

Not changed, on purpose: no counting down to the inspection (D57), no single reminder for a thing that is waiting (it needs a phone to try it on), no link in the message to a relative (D63), the robin and the hedgehog stay European (D42), and the app still doesn't search what people write (D55).

## The last check, on commit `3459a60`

Eight people had changed the app side by side in round 3, so four new ones went through the joined result.

| Who                                                         | What they did                                                                                                   |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Walter, 74, a widower with a landlord's letter              | Two and a half weeks: the letter, a day that moved, the inspection and the days after it, with the largest text |
| Tess, 31, buys online at night                              | Three weeks in short visits: a cart, a wait, a parcel, two returns, one of them missed                          |
| Rosa, 48, lives with a partner who can't throw anything out | Three weeks on both sides of the app                                                                            |
| A tester                                                    | What falls between the parts                                                                                    |

They found 54 smaller things. The ones that mattered:

1. **The same thing had two answers.** Towels ticked in a look-back that was left half-way went out by themselves two days later, though Today had been told they stay. Now the last answer counts everywhere, and a line taken out takes the answer back.
2. **The last day to return a coat was typed in and forgotten.** Now it is saved wherever a return can be planned, and stands on the card until the day is over. When it has passed, there is another way out.
3. **The day after the inspection, the app asked them to get ready for it.** Now nothing about a visit comes after it, a moved day says whom to tell, and on the day itself it is what Today is about.
4. **Her own note for that day was not on that day's card.** It stands there first now.
5. **A smoke alarm that doesn't work came after a cord she wasn't sure about.** What is known to be wrong now always comes first, in all four places.
6. **One line about a good evening emptied her page for the week.** Now it is added, with its day.
7. **A supporter could send a message about an app nobody can get.** Now there is a page to show instead.
8. **Long words broke in the middle** on small phones with large text. A script went through about 530 pages, and none does now.

Then the tester went through all 54 once more in the joined app, and every one was gone. Four new faults showed where the parts meet, and are fixed too:

1. **With names hidden, an inspection was missing from Today.** It says "Something is planned for today" now, and the page behind it says what.
2. **"Today is the last day" for a return could be folded away** under a lesson. It is always in sight now.
3. **A thing taken off the look-back stayed bought.** Now it is asked about again, like a thing that was to leave.
4. **The helper's page said nothing of their own letter** after "They're coming back". Now it does.

Small things that are left: on a phone 320 wide with large text, the second answer on Today's card can start under the tab bar when a note stands over it. The one-page look-back can't say that an ordered thing has come. "How did it go?" after an inspection can be skipped, and not put off for a day. The end of a sort has no sound in the phone apps.
