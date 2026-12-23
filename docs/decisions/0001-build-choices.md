# 0001 · Choices nobody has confirmed

- **Everything here is Claude's pick, not Kody's decision.** On 2026-12-23 Kody said: "just build out everything, but make sure you take the principles we learned from dashwood on the second brain." The questions in `docs/design/system.md` had no recorded answers.
- **Six need an answer before launch:** D3 to D8. The other choices can stay as they are until someone wants them different.
- To answer, say the code: "D4 yes", or "D21 off". An agent makes the change and writes the answer and the date in this file.

The principles themselves (P1 to P13 in `docs/build/BRIEF.md`) come from Kody's second brain, so they are not listed.

**How hard to change:** _Easy_ is a line or two. _Medium_ is a few files and another look at the screens. _Large_ is a project of its own. "Was" is the code used in the code's comments and in older documents.

## Who it is for, and what it is

| Code   | Was | Built as                                                                                                                                 | The other way                                  | To change it                                                                           |
| ------ | --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| **D1** | B2  | **It is for the person first, with a small part for supporters**: a second door on the first screen, four lessons, and messages to send. | No supporter part, or a full app for families. | Easy to remove (one option in the welcome). A fuller one is Large.                     |
| **D2** | B3  | **The course is our own, not a licensed program.** It doesn't name or quote _Buried in Treasures_.                                       | Ask its authors or publisher for a license.    | The lessons are text files, so the change is Medium. The permission could take months. |

## Needs your answer before launch

| Code   | Was | Built as                                                                                                      | The other way                                                                             | To change it                                                                           |
| ------ | --- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **D3** | B1  | The app is called **Clearing**. In the stores: "Clearing: Letting Things Go".                                 | "Room Again" is the best spare ([name check](../release/name-check.md)).                  | Easy now. **After the first store upload the app ids are permanent.**                  |
| **D4** | B7  | **Free, with nothing locked.**                                                                                | A one-time price, or a subscription.                                                      | Before launch: Medium. **On Google Play a free app can never become a paid download.** |
| **D5** |     | **No online copy in the first version**, so no accounts either.                                               | Turn it on: about $25 a month, and a lawyer's advice first ([how](../backend/README.md)). | Medium. The code is ready, but has never met a real server.                            |
| **D6** |     | **United States only, in English.** Every number in Help (911, 988, 211) and the housing advice are American. | Another country.                                                                          | Large: each country needs its own Help, checked by someone who lives there.            |
| **D7** |     | **For adults.** The app doesn't say so anywhere yet. We suggest 18 and over.                                  | 13 and over. That brings more rules, and nothing here was written for teenagers.          | Easy: one line on the Privacy page, and one answer in each store.                      |
| **D8** |     | **Every word is a first draft.** `docs/copy` has all of them, about 40,000.                                   |                                                                                           | Easy, line by line.                                                                    |

## What is left out

| Code | Was | Built as                                                                                                                                                | The other way                                                                                                   | To change it                                |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| D9   | B8  | Everything is kept on the phone. **A new phone starts empty** unless the person saved a backup file. The phone's own backups leave out what they wrote. | Let the phone's backups carry it. Apple doesn't allow personal health information in iCloud, so ask the lawyer. | Medium                                      |
| D10  |     | On an iPhone, photos added in the app can be in the phone's iCloud backup. The Privacy page says so.                                                    | Keep them out of it.                                                                                            | Medium: needs a small piece of iPhone code. |
| D11  |     | **The app has no lock.** Anyone who can open the phone can read it. A setting hides details on Today.                                                   | A passcode or Face ID.                                                                                          | Medium                                      |
| D12  | B13 | Updates to family go out through the phone's own share menu, written and checked by the person. Nobody can look in.                                     | A family member with their own view.                                                                            | Large: accounts and a server.               |
| D13  | B5  | No online shopping extension.                                                                                                                           | Bring Dashwood's over.                                                                                          | Large                                       |
| D14  | B6  | No groups or chat: they need moderators. Help lists real groups.                                                                                        |                                                                                                                 | Large                                       |

## How it teaches

| Code | Was | Built as                                                                                                                                                                                                    | The other way                                        | To change it                  |
| ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------- |
| D15  | B9  | Day 1 teaches one thing: the evening look-back.                                                                                                                                                             | All five steps at once, as first planned.            | Medium: new lesson text.      |
| D16  | B10 | Every tool works from the first minute.                                                                                                                                                                     | Tools open with their lessons.                       | Medium                        |
| D17  | B11 | After two shared lessons, the next one fits the person's biggest difficulty. **Any answer that a way out, a path, the stairs, the stove, a heater or an alarm isn't safe puts "Keep the way clear" first.** | The same order for everyone.                         | Easy                          |
| D18  |     | One new lesson a day.                                                                                                                                                                                       | As many as they like.                                | Easy                          |
| D19  | B4  | Our own five monthly questions, 0 to 4 each. No total, no label.                                                                                                                                            | A tested questionnaire, with its owner's permission. | Medium                        |
| D20  | B12 | "How well can you use this room for what it's for?", 1 to 5, for one room a week at most.                                                                                                                   | Rate the room against photos of clutter.             | Medium, and needs permission. |
| D21  |     | Groceries and things that get used up can be left out of the look-back.                                                                                                                                     | Write everything down.                               | Easy: a few lines of text.    |
| D22  |     | "Slip" is the word for something that came home unplanned.                                                                                                                                                  | Another word, or none.                               | Easy                          |

## The glade and its visitors

| Code | Was | Built as                                                                                                                                               | The other way                                      | To change it                          |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ------------------------------------- |
| D23  | B14 | Visitors sometimes **offer** a thing. "No, thank you" is met as warmly as yes. It is gentle practice at not taking, and it could also feed collecting. | No offers.                                         | Easy: one number.                     |
| D24  |     | A few stories are sad. The traveler's is about his wife's coat, and the otter's is about her mother.                                                   | Lighter stories only.                              | Medium: new text for two of the nine. |
| D25  |     | One new part of a story each evening. Someone who looks back every night hears them all in about 11 weeks.                                             | Add a visitor later, or a second round of stories. | Medium for each visitor.              |
| D26  |     | Prices, milestones and how often visitors come were tried on invented people only ([the numbers](../design/glade-rules.md)).                           |                                                    | Easy: one table.                      |

## Safety: read these with an expert

Who to ask is in [readers.md](../release/readers.md).

| Code | Was | Built as                                                                                                                                                                                                                                                                             | The other way                                | To change it                    |
| ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------- |
| D27  |     | **When the app offers Help by itself:** the look-back day was the worst of five, or two heavy feelings on a day rated 3 or less; distress or daily life at 3 or 4 of 4 in a monthly check, or up by 2; or one of eight safety answers is a no. It never asks about suicide directly. | More or fewer moments, or a direct question. | Easy. Ask a clinician.          |
| D28  |     | When sorting feels bad, the app says the feeling tends to rise and then ease. "It's too much right now" is always there, and stopping counts the same.                                                                                                                               | End the session for them at a high rating.   | Easy. Ask a clinician.          |
| D29  |     | Some fire and fall advice is our own judgment ([list](../research/safety-sources.md)). Example: clear stairs from the bottom up.                                                                                                                                                     |                                              | Easy. Ask a fire-safety person. |
| D30  |     | Help says a landlord may have to give more time to someone whose hoarding counts as a disability.                                                                                                                                                                                    | Leave the sentence out.                      | Easy. Ask a housing lawyer.     |
| D31  |     | 911 and 988 look calm, on pale blue, with no red and no warning sign.                                                                                                                                                                                                                | Make them stand out more.                    | Easy                            |
| D32  |     | Nothing about needles, chemicals, asbestos or pests. For animals there is one entry in Help.                                                                                                                                                                                         |                                              | Medium for each subject.        |

## Numbers nobody has tested

Each one is labeled as a guess in the code.

| Code | Built as                                                                                                                                                                                          | To change it |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| D33  | **Reminders** are off until someone turns them on. The evening one suggests 8:00 PM. They stop 28 days after the app was last opened. Supporters get none.                                        | Easy         |
| D34  | **A day ends at 4 AM.** A look-back can be written for today or yesterday, and earns the same on both.                                                                                            | Easy         |
| D35  | **Sorting** starts with two minutes, then ten. It goes from trash to keepsakes, one step harder after two calm endings (4 or less of 10), and one step easier after a very hard one (8 or more).  | Easy         |
| D36  | **The Pause** says "you need it" only with a use for it within a month, a place for it, and none like it at home. Two answers against say "you don't". The person can always change it.           | Easy         |
| D37  | **A Maybe box** waits 30 days. **"Wait"** on a Pause suggests tomorrow.                                                                                                                           | Easy         |
| D38  | **Patterns** shows a chart after 3 rated sessions, 5 days with a feeling or a reason, or 8 days for times and places.                                                                             | Easy         |
| D39  | **Needing it less.** After about 20 look-backs in 28 days the app offers fewer reminders, and later a shorter look-back or the next habit. It doesn't offer this in a month when things are hard. | Easy         |
| D40  | **The first monthly check** comes after 7 days, then every 28.                                                                                                                                    | Easy         |

## Look and tone

| Code | Built as                                                                                                               | The other way                                                               | To change it                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------- |
| D41  | The sign: four trees around a patch of sunlight, on dark green.                                                        | Another drawing.                                                            | Easy before launch: `pnpm icons` draws every size. |
| D42  | A hand-drawn glade with European animals: a robin, a hedgehog, a tawny owl. An American may expect the American robin. | Redraw the robin.                                                           | Medium                                             |
| D43  | People in the lessons are invented and introduced as "someone like Ruth, 63".                                          | Real stories, with permission. They would need people willing to tell them. | Medium                                             |
| D44  | An update can also say that something came in, not only good news.                                                     | Leave that message out.                                                     | Easy                                               |
