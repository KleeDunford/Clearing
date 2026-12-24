# The glade: rules and numbers

What `packages/core/src/glade` does, and why each number is what it is. The design is `system.md` §5 (I1 to I7); this is how it was built. The words are in `packages/content/src/glade`. On screen the place is called "The woods"; `glade` is only its name in the code.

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
| The first one | 2 extra seeds, once. The robin brought them, and the first evening says so | Enough for the small birds straight away |
| A day with a Pause or a Sort session in it | 1 seed, however many there were | I4. Whatever the outcome |
| The tin | holds 20 seeds. A seed past that falls on the ground: flowers come up, at most one patch every 3 days | Nothing piles up (I5), and nothing is taken away |
| A gift | at 14, 30, 45 and 60 journal days, then every 15 | The next closed path. When all are open, flowers. When all four kinds are in bloom, two more weeks for the one nearest its end |
| A room rated better than its earlier best | the same gift, once per room per day | I6. A day's last rating counts, so fixing a wrong tap opens nothing |
| Both on one evening | both gifts | A promise is never swallowed by another |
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
| Small birds | 3 seeds, 7 days | Something to do on the third evening |
| Flowers | 5 seeds, 14 days, one patch of each kind | |
| A path | 10 seeds, stays open | |

## Choices worth knowing

- **One new chapter a night.** There are 70 chapters. If every visitor told one, a nightly person with open spots would finish in about five weeks, and someone who kept their spots full would get less of the story. This way open spots bring livelier evenings, everyone gets the same story, and there is one short thing to read.
- **Nothing counts down.** The app never says how many evenings or seeds are left until a gift. A gift is a surprise, and is said once, that evening.
- **Told is told.** A visit counts as heard as soon as it is opened, also when it is closed halfway. Before, a visitor said the same first lines evening after evening. The part can be read again that evening, and later under the stories.
- **Stories wait.** A chapter nobody has opened is told again at the next visit. Someone who comes back to the glade after a month finds one chapter waiting, not thirty. An offer nobody saw was never made.
- **Nobody leaves because of the person.** The last visitors stay however long the spring is low, and no text says otherwise.
- **"No, thank you" costs nothing and earns nothing extra**, the same as yes. The visitors are warm about both. With no open spot, the answer is no, or pass something on first.
- **Passing on works at any time**, to anyone who is there, and always brings a note. There are 72 notes, one for every visitor and thing. The visitor says a word of thanks there and then, and that a note will come. It comes 7 days later (`NOTE_DAYS`), because it reads as if they've had the thing a while. It is news in the glade for 14 days, and stays in the notebook.
- **Odd clocks.** Visits dated in the future are left out until their day comes. Otherwise one evening with the device's clock set ahead would stay "the latest visit" for years, and nobody new would ever appear.
- **Flowers do nothing** except bloom, and the words say so.
- **No number of seeds on any page** (D60). `seedBalance` still counts them, to know what there is to give. A sum that people could see, they worked out, and it turned the glade into a shop.
- **The seeds page is not a shop.** "Something for the woods" lists what can be done now, as sentences, with no prices and nothing about what is missing.

## What the simulation shows

150 days, 12 runs each, with a Pause or Sort session on 4 days in 10. "Last new chapter" is the average.

| Person | Visitors a night | New chapters | Last new chapter | Seeds earned |
|---|---|---|---|---|
| Every evening, spends | 2.2 | 70 | day 71 | 214 |
| Every evening, never spends | 2.2 | 70 | day 70 | 20, then flowers |
| Every evening, takes every thing | 1.2 | 70 | day 71 | 214 |
| Every evening, passes everything on | 2.4 | 70 | day 71 | 214 |
| Three times a week | 2.1 | 65 so far | still going | 93 |
| Two weeks away in the middle | 2.2 | 70 | day 85 | 194 |
| Never opens the glade | 1.0 | waiting at the first | | 20, then flowers |

What becomes of the seeds, over 60 evenings and 4 runs each. "Looks in weekly" does something with their seeds about once a week. "Something out" is a night with flowers, small birds or a meal.

| Looks back | Seeds unspent on day 59, before these rules | Never spends: most in the tin | Looks in weekly: most in the tin | Nights with something out, looking in weekly |
|---|---|---|---|---|
| Every night | about 108 | 20 | 13 | 60 to 100% |
| Every other night | 60 | 20 | 9 | 69 to 81% |
| Twice a week | about 34 | 20 | 6 | 33 to 47% |

- There is a new chapter every evening for at least the first 64 look-backs. One visitor's chapters are about 6 evenings apart, and never more than 25.
- Logging slips and logging wins give identical seeds, visitors and glades. The test compares them record by record.

**The limit:** after about 11 weeks a nightly person has heard every story. Visitors keep coming, with 13 or 14 small lines each, and a line comes around again after about 8 weeks on average (19 days at the soonest). The next thing to add is a new visitor or a second story, not more things to own.

## For the next builder

- Backup and sync that merge two devices' `glade` record have to keep the union of `areas` and `roomsRewarded` and the later `springUntil`, or a part could close. Ledger, visits and thank-you notes merge safely by id. If two devices drew different visitors for one evening, both sets are kept and the glade shows the newest four.
- Visitors this version doesn't know are left out of the glade, so an older version on a second device keeps working.
- A new visitor needs a line in `VISITORS` (core) and a file in `content/src/glade/visitors`. The types and tests complain until both match.
