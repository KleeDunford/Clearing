# 0001 · Choices made to start the build

2026-12-23. Kody: "just build out everything, but make sure you take the principles we learned from dashwood on the second brain."

Q1 to Q7 in `docs/design/system.md` had no recorded answers when the build started. These are the choices the build runs on. **They are Claude's picks, not Kody's decisions**, and each says what changing it would take.

| Code | Question | Built as | To change it |
|---|---|---|---|
| B1 | Q1 name | "Clearing" for the app and the repo. | The name is in `apps/mobile/app.json` and `packages/content`. App ids for the stores are not set yet, because they can't be changed after launch. |
| B2 | Q2 who first | The person who hoards. A second, smaller door on the first screen leads people who care about someone to their own short course. | Remove the second door: one option in the welcome. |
| B3 | Q3 course | An independent course in our own words. *Buried in Treasures* is not quoted and not named in the app. | Replace files in `packages/content/src/course`. |
| B4 | Q4 measures | Our own simple ratings: how usable a room is (1 to 5), and five monthly questions. No SI-R, HRS or Clutter Image Rating. | Needs each owner's permission first. |
| B5 | Q5 shopping extension | Not built. | A later project. |
| B6 | Q6 peer groups | Not built: they need moderators. | A later project. |
| B7 | Q7 price | Nothing is charged and nothing is locked. | Decide before launch; the store listing depends on it. |
| B8 | O1 stack | Expo (iOS, Android, web), as in Dashwood. Data lives on the device. Supabase is optional and only for backup between devices. | |

## Changes to the design

| Code | The design said | Built as | Why |
|---|---|---|---|
| B9 | Day 1 teaches the five steps, the reflection and the Clearing. | Day 1 teaches one thing: the evening look-back. The five steps come in as each is used. | Teaching everything at once overwhelmed people in Dashwood. |
| B10 | Tools unlock on Days 4, 5 and 6. | Every tool works from the first minute. The course introduces them one at a time. | A tool should help in the moment. Someone standing in a shop on day one needs the Pause on day one. |
| B11 | One course order for everyone. | After Days 1 and 2, the lesson for the person's biggest sticking point comes next. | Personalise around what holds each person back. |
| B12 | A 1 to 9 picture rating per room. | "How well can you use this room for what it's for?", 1 to 5. | It measures use, which is the goal, and avoids a licensed instrument. |
| B13 | Support people see what is shared through the app. | Updates go out through the phone's own share sheet, written and checked by the person. | No server, no accounts for the family, and nobody can look in. |
| B14 | Visitors take things. | Visitors sometimes also *offer* a thing, and "no, thank you" is celebrated just as much. | A gentle place to practise not acquiring. A guess, to test (R2). |
