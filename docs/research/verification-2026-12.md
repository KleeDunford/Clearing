# Checking the research, December 2026

- **The research supports the app's direction.** Of the 24 original references, 17 were opened and checked and 7 could not be. 12 of the 20 findings had something to correct. No finding was thrown out.
- **Three results matter most:** in a randomized trial close to what we are building, only 13% finished the course and clutter improved no more than on a waiting list (F13); arguing with a thought worked no better than noticing it (F22); and past suicidal thoughts were common enough that Help must always be near (F24).
- **Still open:** seven references nobody here has read, no phone number has been dialed, and Clearing itself is untested. The app should go on saying so.

Checked on 2026-12-23 by an AI agent, for A1 in `docs/design/system.md`. The same day a second AI agent opened the sources behind most of the numbers again, with questions that didn't mention the first one's figures: C2, C4, C13, C15, C16, C19, C25, C27 to C32, C34, C36, C38, C39, C41, C43, C45, C46 and C48 to C50. The figures held. A few sentences were made more exact, and F26 and F27 are new. The corrected findings are in `evidence.md`; this file says what changed and why. Pages were read through a tool that fetches a page and answers questions about it, often from a stored copy. **Read the page itself before quoting anything word for word or using a number in public.**

## What was wrong, and what is right

| Code | It said | The source says | In the app |
|---|---|---|---|
| F2 | 12 studies; more common than OCD. | 11 studies with 12 samples, 53,378 working-age adults, 2.5% (1.7 to 3.6%). The comparison with OCD had no source, so it is gone. | Use no figure. "Many people" is true. |
| F3 | Starts at 11 to 15. | The first signs come between about 10 and 20. About a quarter of older adults in one study dated it after 40. The paper cited for "11 to 15" doesn't say that in its abstract. | Never "since childhood". |
| F4 | 80 to 90% acquire too much, in clinical samples. | 85% by their own account and 95% by relatives' account, in an internet survey where 93% of those answering were women. Only 7% over-collected free things alone. | Ask about bought and free things together. |
| F5 | Families rate insight lower than the person does. | More than half of 558 relatives said the person had little or no insight. Taken from a thesis that reports it, because the paper would not open. | Don't try to persuade anyone they have a problem. |
| F6 | About half have depression. | Between a third and over half in earlier work, 21% in a 2026 clinic study. About 3 in 10 have ADHD. | No figure. Short steps suit both. |
| F9 | A quarter to a third reach a clinically significant change. | 41% of those who finished in one trial, 30% in another. In 82% of samples the average person was still above the cut-off afterwards. Clutter moves least. | "Part of the way" is the honest promise. |
| F11 | The feeling is usually milder than people predict. | People overestimate how **long** it lasts. Nobody tested whether they overestimate how **strong** it is. It fell 28 to 40% in 30 to 40 minutes. | "It usually starts to ease", not "it won't be as bad as you think". |
| F12 | Groups run 13 to 20 sessions. | 13 in one trial and 15 in the other. | None. |
| F13 | Online self-help has thin evidence. | There are now two randomized trials. See F13 below. | Tools must not wait for lessons. |
| F14 | Teaching skills first (CREST) works better. | People rated themselves better, but the clinician-rated difference was not significant. In a 2026 trial, sorting alone did at least as well on hoarding. | Sort early, with short practice beside it. |
| F16 | Gave the questions as if quoted from *Buried in Treasures*. | The book was not opened. The questions were from memory. | Ours are our own words. Keep it so. |
| F17 | Forced clean-outs are "usually" followed by things coming back. | "Often". This is the settled view of professional bodies and agencies, but no controlled study measures it. | "Often", and no figure. |
| C18 | No year or journal. | 2018, _Journal of Clinical Psychology_ 74, 1092–1105. | None. |

F1, F7, F8, F10, F15, F18, F19 and F20 held up. Their wording was tightened and sources added.

## What is new

| Code | What was found | What it means for the app |
|---|---|---|
| F13 | _Making Space_ (2023, 73 people): a 16-session website beat a waitlist on hoarding severity but not on clutter. People did 7 sessions on average; 13% did all 16. A 2026 trial of a prototype app (99 people) found that short daily exercises about personal values beat a waitlist on clutter and distress, though writing did mostly as well. | Most people won't reach Day 10, so the best things come first. Show the person's own "why" often and briefly. |
| F12 | Groups with ten home visits from trained volunteers beat a waitlist on clutter as well (41 people). | Company at home may be what moves clutter. Make it easy to ask someone to come and sit with you while you decide. |
| F21 | People known to local services are older, poorer, more often men, and nearly always without a partner, compared with people in studies. About 8% asked for help themselves. | Work offline, on old phones, in large type. Never assume money, a car or family nearby. |
| F22 | Being questioned about reasons for keeping things did no better than saying the thoughts aloud, and people went on to keep more. | Let people name the thought first. Then offer one reframe, as a question, that can be skipped. |
| F23 | In 38 app trials, game elements changed neither mood nor how many people kept going. | The glade is there because it is kind. Nothing useful sits behind it. Don't call it proven. |
| F24 | Of 99 adults with hoarding disorder, 16% had wished in the past month to be dead or not wake up, and 13% had attempted suicide at some time. | Help is one tap from Today, the look-back and anything that asks about distress. No screening or scoring: there is nobody here to act on an answer. |
| F25 | Rooms change later than feelings and skills do. | Say so early, so week three isn't read as failure. |
| F26 | Eight people described asking for help: shame, dread of someone seeing the home, fear of being reported, and few who would use the word "hoarder". | Say what to expect before each call. Nobody has to fix the home first. Keep the word out of the rest of the app. |
| F27 | CBT by video: 305 people, scores about a quarter lower by the end, no comparison group, not yet peer reviewed. | Help suggests asking about video visits. |
| F19 | Higher hoarding scores went with more spending on loot boxes (1,049 players; a link, not a cause). | No shop, random items, rarity or sets in the glade. |

### To look for in the finished app

At commit `3cd258d` the words already followed the rest of this table. These two could not be seen yet, because the screens were being built:

- Help is one tap from Today and from the evening look-back (F24).
- The person's own "why" comes back after the welcome, often and briefly (F13).

## Sentences for the app

| Fine to say | Don't say |
|---|---|
| "Many people find this hard." | Any percentage |
| "The feeling usually starts to ease if you stay with it. Some of it may hang around." | "It goes away." "It won't be as bad as you fear." |
| "Letting go often gets easier before the rooms look different." | "You'll have your home back in ten days." |
| "The ideas come from published research. Clearing itself hasn't been tested in a study." | "Proven", "clinically tested", "treats", "works" |
| "Most people get part of the way." | "Overcome", "beat", "recover from" |
| "When someone else clears things out, they often come back." | "They always come back." |
| "It can start at any age." | "You've been this way since childhood." |
| "Your answers over time, next to each other." | "Your hoarding score." Any cut-off |
| "Some people find it helps to say the thought out loud." | "That thought isn't true." |

## Not opened, so nothing rests on them alone

| Code | Why |
|---|---|
| C5 insight study, C24 Clutter Image Rating paper | The publisher's page would not load. C5's finding comes from a thesis that reports it. |
| C22 Saving Inventory-Revised paper | No readable copy found. Described in two later papers by overlapping authors. |
| C6, C7, C20, C21 | Books. Only publisher or library listings were seen. No finding rests on C21. |

Volume and page numbers for these, and for C12, are as they were in the first version. Several other papers were read as abstracts only; the "Read" column in `evidence.md` says which. Two more things could not be reached: a University of British Columbia report on clean-outs, and the registration of a prototype hoarding app trial (NCT06108245). PubMed pages were blocked, so abstracts came through Europe PMC and journal pages.

## How the Help resources were checked

The words are in `packages/content/src/help/index.ts`. Each number was read on the organization's own page or on a US government page. **No number was called or texted.** Someone needs to try each one on a phone before launch, except 911, and again before each release. "Read" is the date of the copy that was read; "live" means the page itself, on 2026-12-23.

| Resource | Page | Read | What was confirmed |
|---|---|---|---|
| 911 | [911.gov FAQ](https://911.gov/calling-911/frequently-asked-questions) | Live | Call if you can, text if you can't; texting isn't everywhere; a message bounces back if it fails |
| 988 | [988lifeline.org](https://988lifeline.org/) | 2026-12-23 | Call, text, chat; free; day and night |
| Crisis Text Line | [crisistextline.org](https://www.crisistextline.org/text-us/) | 2026-12-23 | HOME to 741741; HOLA for Spanish; phone plan rates may apply |
| Domestic Violence Hotline | [thehotline.org](https://www.thehotline.org/) | 2026-12-23 | 1-800-799-7233; START to 88788 |
| Fire department | US Fire Administration on [hoarding](https://usfa.fema.gov/prevention/home-fires/at-risk-audiences/hoarding) and [smoke alarms](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/), [Portland's program](https://www.portland.gov/fire/your-safety/home-fire-safety-assessment-program) | Live | 3 feet from heat, clear ways out; test alarms every month with the button; some departments put alarms up for free, through their everyday number. Portland shows that free visits exist; the app says "some" |
| Red Cross | [redcross.org](https://redcross.org/soundthealarm) | Live | Free visit and alarm, depending on area |
| 211 | [211.org](https://211.org/about-us) | 2026-12-23 | Day and night, private, no name needed |
| LawHelp | [lawhelp.org](https://www.lawhelp.org/find-help) | Live | Listed by state |
| Housing counselor | [CFPB eviction page](https://www.consumerfinance.gov/housing/housing-insecurity/help-for-renters/what-to-do-if-youre-facing-eviction/), [CFPB finder](https://www.consumerfinance.gov/find-a-housing-counselor/) | Live; finder 2026-12-22 | 800-569-4287; often little or no cost |
| Asking for more time | [Legal summary for the US aging agency, 2019 (PDF)](https://pfs2.acl.gov/strapib/assets/Eviction_Defense_2_0_Ch_Summary_Final_7a31662cd3.pdf), [Virginia's fair housing leaflet](https://dpor.ar.virginia.gov/sites/default/files/Virginia%20Fair%20Housing/B493-VFH-Hoarders_Gen.pdf), [HUD's questions and answers](https://hud.gov/program_offices/fair_housing_equal_opp/reasonable_accommodations_and_modifications/faqs) | Live; the summary is from October 2019, the other two have no date | Hoarding can count as a disability; more time can be a fair change; danger still has to be dealt with at once; people can ask at any time, even during an eviction. **See the note below.** |
| IOCDF site, directory, groups | [Directory guide](https://hoarding.iocdf.org/how-to-use-the-resource-directory/), [groups](https://hoarding.iocdf.org/supportgroups/) | Live | The search option is called "Hoarding Disorder (HD)" |
| Task forces | [IOCDF list](https://hoarding.iocdf.org/hoarding-task-forces/) | 2026-12-23 | A list by state |
| Eldercare Locator | [Contact page](https://eldercare.acl.gov/Public/About/Contact_Info/Index.aspx) | Copy with no date | 1-800-677-1116, Monday to Friday, 8 am to 9 pm Eastern |
| NAMI caregivers | [Family line](https://www.nami.org/nami-helpline/family-caregiver-helpline) | Copy with no date | 1-800-950-6264, press 4; FAMILY to 62640; Monday to Friday, 10 am to 10 pm Eastern |
| Find A Helpline | [findahelpline.com](https://findahelpline.com/) | 2026-12-23 | More than 175 countries |
| ASPCA | [Animal hoarding](https://www.aspca.org/helping-people-pets/animal-hoarding) | Live | Signs, and who to call |

- **The two pages with no date are the likeliest to be out of date.** Ring them first. The home page of the Eldercare Locator was changed on November 30, 2026 and gives the same number.
- **A housing lawyer needs to read the line about more time.** HUD withdrew [eight](https://infobytes.orrick.com/2026-04-10/hud-withdraws-eight-fair-housing-guidance-documents-as-part-of-deregulatory-review/) and then [thirteen](https://www.govinfo.gov/content/pkg/FR-2026-07-17/html/2026-14432.htm) fair housing documents in 2026. The only ones on either list about changes for a disability are about animals, so nothing found contradicts the line. But the ground is moving, so check it again before launch. The app says a landlord "may have to", not "must".
- **What to ask a therapist** follows the foundation's [own list](https://hoarding.iocdf.org/how-to-find-the-right-therapist/), including looking elsewhere if someone is annoyed by the questions.
- **The ASPCA page speaks to a worried relative or neighbor**, not to the person with the animals, so the app says so.
- Our own judgment, with no page behind it: "you don't have to get the home ready first", and the order of the sections.
- Added beyond the brief: the Domestic Violence Hotline, because someone living with an angry person may open this screen. Left out: the Disaster Distress Helpline, which is for disasters.

## Licensing the three measures (Q4)

Clearing uses none of these (B4). This is for later, and it is information, not legal advice. **No public page that was found gives free permission for any of the three, so ask in writing before using one.**

**Saving Inventory-Revised (SI-R).** Oxford University Press prints it in its _Treatment for Hoarding Disorder_ [therapist guide](https://academic.oup.com/book/1360/chapter/140349403), and a copy in circulation carries "Copyright © 2014 by Oxford University Press". No licence for apps was found. Treat it as the publisher's: write to Oxford's permissions team, and to the authors (Frost, Steketee, Grisham).

**Hoarding Rating Scale (HRS).** Also [in Oxford's books](https://academic.oup.com/book/1180), and first published in a journal owned by Elsevier (C23). A self-report version is posted on many clinic sites with no terms on it. Being easy to find isn't permission. Ask the first author, David Tolin, who can say which publisher holds what.

**Clutter Image Rating.** The [copy on the IOCDF site](https://hoarding.iocdf.org/wp-content/uploads/sites/7/2016/12/Clutter-Image-Rating-3-18-16.pdf) says "Reprinted with permission from Oxford University Press", so even the foundation asked. Boston University has a free app of it, marked © 2015 Trustees of Boston University. The photographs need permission from Oxford and perhaps from the university too. Drawing our own set of rooms would avoid the photographs, but the result would no longer be the tested measure.
