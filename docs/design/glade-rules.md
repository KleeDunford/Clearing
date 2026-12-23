# The glade: rules and numbers

What `packages/core/src/glade` does, and why each number is what it is. The design is `system.md` §5 (I1 to I7); this is how it was built. The words are in `packages/content/src/glade`.

**Every number here is a guess that has only met simulated people.** `simulation.test.ts` lives 150 days as seven invented people and checks the promises below. Nobody has tested the numbers, the stories or the offers with real people yet. R2 (a reward scene could feed collecting) and B14 (visitors offering things) are the two to watch.

## An evening

1. The person looks back on today or yesterday. That date pays once.
2. The spring fills, through the end of the next journal date.
3. One to three visitors come. **One tells the next part of their story; the others come for company and say one small line.**
4. They stay until the next visitors come. When the spring runs low, nobody new comes and nothing else changes.

## Rules

| Rule | Number | Why |
|---|---|---|
| A look-back | 1 seed per journal date, today's or yesterday's | I1, I2 |
| The first one | 2 extra seeds, once | Enough for a first meal straight away |
| Every 5th journal day | 1 extra seed | A small, steady surprise |
| Journal milestones | 3, 7, 14, 30, 45, 60, 100, then every 50: 2 to 10 seeds | There is always a next one |
| Practice milestones | 1, 3, 6, 10, 20, 35, 50, 75, 100, then every 50: 2 to 10 seeds | A Pause and a Sort session each count one, whatever the outcome (I4) |
| Paths that open by themselves | at 14, 30, 45 and 60 journal days | So someone who never spends a seed still meets everyone |
| A room rated better than its earlier best | opens the next closed part, once per room per day | I6. A day's last rating counts, so fixing a wrong tap opens nothing |
| Spots | 5, fixed. The basket is there from the start | I5 |
| Visitors a night | 1, plus two chances of 15% for each open spot | 1.0 on average with every spot full, about 2.2 with four open, 2.5 with five |
| Two look-backs in one evening | 4 visitors at most | More than that is a crowd |
| New faces | after 1 more night, then 2, 3, 4 … | I7. All nine take at least 37 look-backs |
| Who needs what | heron, otter: pond or stream · owl: orchard · deer: hilltop | A new part brings someone |
| Who tells a story | whoever has waited longest is much likelier (wait cubed); nobody twice running | No story hangs for long |
| The traveler | stays away 7 visit nights each time, and can't be called with a meal | Rare |
| Offers | on 30% of nights, at least 5 days apart, never at a first meeting | About one every 8 look-backs |
| A thing that came up | rests for 30 days | An offer is never repeated at someone |
| Meal | 3 seeds, eaten on the next visit night | |
| Flowers | 5 seeds, 14 days, 3 patches at most, one of each kind | |
| A path | 15 seeds, stays open | The first is about a week of saving |

## Choices worth knowing

- **One new chapter a night.** There are 70 chapters. If every visitor told one, a nightly person with open spots would finish in about five weeks, and someone who kept their spots full would get less of the story. This way open spots bring livelier evenings, everyone gets the same story, and there is one short thing to read.
- **Stories wait.** A chapter nobody has read is told again at the next visit. Someone who comes back to the glade after a month finds one chapter waiting, not thirty. An offer nobody saw was never made.
- **Nobody leaves because of the person.** The last visitors stay however long the spring is low, and no text says otherwise.
- **"No, thank you" costs nothing and earns nothing extra**, the same as yes. The visitors are warm about both. With no open spot, the answer is no, or pass something on first.
- **Passing on works at any time**, to anyone who is there, and always brings a note. There are 72 notes, one for every visitor and thing. The visitor says a word of thanks there and then; the note reads as if written later, once they've had it a while.
- **Odd clocks.** Visits dated in the future are left out until their day comes. Otherwise one evening with the device's clock set ahead would stay "the latest visit" for years, and nobody new would ever appear.
- **Flowers do nothing** except bloom, and the words say so.

## What the simulation shows

150 days, 60 runs each, with a Pause or Sort session on 4 days in 10. "Last new chapter" is the average.

| Person | Visitors a night | New chapters | Last new chapter | Seeds earned |
|---|---|---|---|---|
| Every evening, spends | 2.2 | 70 | day 78 | 247 |
| Every evening, never spends | 2.2 | 70 | day 71 | 247 |
| Every evening, takes every thing | 1.2 | 70 | day 78 | 247 |
| Every evening, passes everything on | 2.5 | 70 | day 78 | 247 |
| Three times a week | 2.1 | 65 so far | still going | 115 |
| Two weeks away in the middle | 2.2 | 70 | day 92 | 219 |
| Never opens the glade | 1.0 | waiting at the first | | 247 |

- There is a new chapter every evening for at least the first 64 look-backs. One visitor's chapters are about 6 evenings apart, and never more than 25.
- Logging slips and logging wins give identical seeds, visitors and glades. The test compares them record by record.

**The limit:** after about 11 weeks a nightly person has heard every story. Visitors keep coming, with 13 or 14 small lines each, and a line comes around again after about 8 weeks on average (19 days at the soonest). The next thing to add is a new visitor or a second story, not more things to own.

## For the next builder

- Backup and sync that merge two devices' `glade` record have to keep the union of `areas` and `roomsRewarded` and the later `springUntil`, or a part could close. Ledger, visits and thank-you notes merge safely by id. If two devices drew different visitors for one evening, both sets are kept and the glade shows the newest four.
- Visitors this version doesn't know are left out of the glade, so an older version on a second device keeps working.
- A new visitor needs a line in `VISITORS` (core) and a file in `content/src/glade/visitors`. The types and tests complain until both match.
