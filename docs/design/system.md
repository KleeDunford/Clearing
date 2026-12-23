# Clearing: system design

Phase 1 design, 2026-12-01. Evidence codes (F1…) and citations (C1…) are in `docs/research/evidence.md`; Dashwood's mechanics are in `docs/reference/dashwood-carryover.md`.

**This is the first design, kept for its reasons.** The app is built. Where it differs, `docs/build/BRIEF.md` and `docs/decisions/0001-build-choices.md` win. The D codes in section 7 belong to this document and are not the ones in the decisions list, which also holds what became of Q1 to Q7.

Codes in this doc: **L** loop stages, **S** features, **I** incentive rules, **X** safety rules, **D** design decisions (proposed), **O** options, **R** risks, **Q** open questions, **A** next actions.

## 1. The goal in one sentence

Help people who hoard bring less in, let more go, and get their rooms back for the life they want, through small daily practice that they come back to because it feels good, not because they are afraid of losing something.

What success means, in order: (1) the home is safer, (2) rooms work for their purpose again, (3) less comes in, (4) letting go gets easier, (5) the person keeps going after slips. Item counts are never the measure (F17).

## 2. The growth loop

One loop, run daily, with a weekly and monthly turn. Each stage feeds the next.

```
            ┌───────────────────────── COURSE teaches a skill ─────────────────────────┐
            │                                                                           ▼
   L5 GROW ─┤                                                          L1 VALUES & ROOM GOALS
 (seeds, the│                                                          "why", safety first
  clearing, │                                                                           │
 milestones)│                                                                           ▼
            ▲                                                          L2 PRACTICE (daytime)
            │                                                   Pause when tempted · Sort session
   L4 AWARENESS                                                   · Maybe box revisit
 (Insights: triggers,                                                                   │
  beliefs, predicted vs                                                                 ▼
  actual discomfort)  ◄──────────────────── L3 REFLECTION (evening) ◄───────────────────┘
                                 what came in, what went out, discomfort learned,
                                 one reframe, day rating  → earns the day's seeds
```

- **L1 Values and room goals.** The onramp asks what the person wants their home to let them do, and which room matters most. Safety goals are suggested first (F15). Goals are the "why" every later reframe points back to (F5).
- **L2 Practice.** During the day, two tools: **Pause** when tempted to bring something in, and a **Sort session** when the person chooses to practise letting go. Both are optional on any given day; the evening reflection is the one daily habit (Dashwood's "everyone journals at night").
- **L3 Reflection.** Each evening: what came in, what went out, any Pause or Sort session (pre-filled), urges ridden out, how discomfort went, one reframe in their own words, how the day felt. Honest logging of a slip earns exactly what a good day earns (I1).
- **L4 Awareness.** Insights turn reflections into patterns: where and when acquiring happens, which of the four belief types (emotional, memory, control, responsibility, F7) show up most, the person's own gap between predicted and actual discomfort (F11), which reframes they used before letting go.
- **L5 Grow.** The incentive layer (§5) shows progress as a living place, and the course unlocks the next skill. Insights choose which course review cards and which reframes are offered next. Back to L1: room goals are revisited weekly.

**Why it is a growth loop, not a habit loop:** the skill level rises. Sort sessions are graded (easy items and short sessions first, then harder categories), and the app suggests the next step up only after the person's own discomfort data shows the current step has become manageable (F11). Reframes are personalised from the belief types the person actually logs (F7).

## 3. Features

Each feature lists the evidence it rests on and how it connects to the others.

### S1 · Onramp (first run, about 8 screens)
Values ("what would you do with a clear room?"), the room that matters most, safety check (exits, kitchen, bathroom, bed, fire risk: X1), what tends to come in (bought, free, gifts, found), a gentle self-rating of severity (S10), reminder time. Ends on Day 1 of the course.
Evidence: F5 (motivation first), F15 (safety first), F20. Feeds: L1 goals, S6 Insights baseline, S10 first check-in.

### S2 · Course (Learn tab)
About ten short days of cards, modelled on the *Buried in Treasures* sequence (F12): Day 1 required, the rest unlock one per day and stay optional. Kinds of card, as in Dashwood: insight, how-to, practice. Each day ends by enabling or upgrading a tool (the Pause on Day 4, the Sort session on Day 5, the reframing library on Day 6). Outline: `course-outline.md`.
Evidence: F10, F12, F14 (skill practice). Feeds: unlocks S3–S5, review cards chosen from S6.

### S3 · Pause (before bringing something in)
Dashwood's Check, rebuilt for acquiring. Steps:
1. **What is it** (photo optional, stays on the device), where (shop, online, curbside, free table, gift), price or "free".
2. **The questions** (F16): Do I already have something like it? Will I use it in the next month? Where exactly will it live? Could I get it later if I need it? Does this help my room goal?
3. **Verdict** (necessary, not necessary, in between), overridable, as in Dashwood.
4. **Reframes** from the library (S5), picked to match the person's belief types: space cost ("its spot is the shelf you're clearing for your goal"), time cost, the goal comparison, personal growth ("practise leaving it"), urge riding (20–30 minutes), a message from past self.
5. **Last-chance choice**: leave it, wait (save to a "maybe later" list with a date), or take it. Taking it is always allowed (X3) and is logged without judgement.
Evidence: F4, F16, F10 (non-acquiring exposure). Feeds: L3 pre-filled, S6 triggers.

### S4 · Sort session (practise letting go)
The core new tool. A short, bounded exposure exercise:
1. **Pick a small area** (one bag, one shelf, one surface) and a length (10, 15 or 25 minutes). The app suggests easy categories first (F8, F14).
2. **Predict** discomfort for letting go (0–10).
3. **Sort** with a simple timer and four destinations: keep (with a home), let go (rehome, donate, recycle, discard), Maybe box (S7), and "already decided" for repeats. For each "keep", one optional question: where will it live?
4. **Peak and end discomfort** (0–10), and a one-line note: what was hardest, what was easier than expected.
5. **Where it goes**: a plan for the let-go pile leaving the house today or this week (unfinished let-go piles are a known trap).
No item counts are required; if entered, they are never scored or ranked.
Evidence: F10, F11, F8. Feeds: L3 pre-filled, S6 predicted-vs-actual chart, grading of the next suggested session.

### S5 · Reframing library
Short cards the person can open any time, each tagged with the belief it answers (F7):
- *Emotional*: "Does keeping it keep the feeling, or does the feeling live in me?"
- *Memory*: "Take a photo and write one sentence about it. Which holds the memory better?"
- *Control*: "I decide. Letting go is a choice I make, not something done to me."
- *Responsibility / waste*: "Is it more wasteful to keep it unused for years, or to pass it to someone who will use it today?" "Could I get another if I truly needed one?"
- *Thinking styles*: all-or-nothing, overestimating future need, "just in case", "it's perfectly good".
- **Advantages and disadvantages** of keeping vs letting go (Dashwood's three-reasons-for-and-against).
Cards used before a successful Pause or let-go are remembered; the library sorts by what works for this person (Dashwood's "which techniques work for you", F9).

### S6 · Insights
Patterns from reflections: acquiring triggers (place, time of day, feeling), belief types over time, predicted vs actual discomfort per session (the person's own evidence, F11), reframes that helped, room goal progress, monthly self-check trend (S10). Plain charts, large text. Only what is logged; says so.

### S7 · Maybe box
"Not sure yet" items go in a real box with a date. On the date the app asks once: did you need anything from it? Usually the answer is no, which is a behavioural experiment the person runs on themselves (F11). Lightens decisions in the moment (F8).

### S8 · Evening reflection (journal)
L3 above. Pre-filled from the day's Pauses and Sort sessions; quick add for anything forgotten. Fields: came in (and how: bought, free, gift), went out, urges ridden out, discomfort learned, feeling, one reframe in own words, day rating. A quiet day is still a full journal (Dashwood rule). Editable for yesterday; earns once per day (I2).

### S9 · Room goals and safety plan
Rooms with a purpose ("cook dinner at the stove", "sleep in the bed", "clear path from bed to door"). Each has a simple 1–9 picture rating (Clutter Image Rating style, F20, licensing Q4) and a list of small steps. Safety steps are always listed first (X1). Weekly prompt: rate one room, pick one step.

### S10 · Monthly self-check
Five questions modelled on the Hoarding Rating Scale (clutter, difficulty discarding, acquiring, distress, impairment) plus room ratings. Private by default. Shows a trend, never a label or diagnosis. Large worsening or safety answers show support resources (X2).

### S11 · The Clearing (incentive scene)
See §5.

### S12 · Support person (Phase 2+)
An invited family member or friend: their own short course (what helps, why clean-outs backfire, F17, F18), and the ability to send encouragement. They see only what the person chooses to share (for example "did a sort session today"). Never photos, never ratings unless shared.

### S13 · Reminders
One evening reminder at the person's time (as Dashwood). Optional daytime nudges at the person's known trigger times ("you often shop on Saturday mornings; want a Pause ready?"). Never guilt copy. Snooze and off are one tap.

## 4. How the pieces intersect

| From → To | Connection |
|---|---|
| S1 Onramp → S9 Room goals | Values and the first room become the first goals; safety answers become the first steps. |
| S2 Course → S3/S4/S5 | Each course day unlocks or upgrades a tool, so learning is immediately practised. |
| S3 Pause, S4 Sort → S8 Reflection | Every Pause and Sort session pre-fills the evening reflection; the person only adds feeling and a reframe. |
| S8 Reflection → S6 Insights | Reflections are the only data source for patterns (honest logs make better insights, which is the honest-logging argument made in Dashwood's course). |
| S6 Insights → S5 Library, S2 Course | Most-logged belief types decide which reframes are shown first and which review cards appear. |
| S4 Sort data → S4 next session | Predicted vs actual discomfort decides when to suggest a harder category or longer session (graded exposure). |
| S7 Maybe box → S6, S5 | "Didn't need anything from it" outcomes become evidence cards in the library ("Last time you didn't open the box at all"). |
| S8 Reflection → S11 Clearing | The evening journal is what earns and refills (I2). |
| S4, S3 → S11 Clearing | Practice sessions count toward practice milestones (I4), never by item count. |
| S9 Room goals → S11 Clearing | When the person rates a room better, a new part of the clearing opens up: physical room in the home mirrors room in the glade (I6). |
| S10 Self-check → S6, X2 | Trend for Insights; worsening or safety answers trigger the support screen. |

## 5. Incentives

Dashwood's Garden works because it is warm, daily and never punishing. Clearing keeps that and changes one thing: **the reward is room and the visitors it brings, not things to own** (F19).

### The Clearing
A glade in a wood. Each evening journal refills the spring (Dashwood's food bowl). Visitors (animals, travellers) come through overnight; the evening reveal shows who came. Visitors stay longer and bring stories when there is **open space** for them. The person can place a few things in the glade (a bench, a lantern), but the glade has **a fixed number of spots**, and things can be **passed on** to a visitor who needs them ("the heron is building a nest; would you give her the old basket?"). Passing something on is celebrated by the visitor and earns a thank-you note for the person's notebook. Owning more never earns more; open spots bring more visitors.

### Rules
- **I1 · Content-blind.** A journal earns the same whether the day was a slip or a win. Honest logging is the behaviour we reward (kept from Dashwood).
- **I2 · Idempotent, recent only.** One grant per journal date, only for today or yesterday; edits, retries and second devices never pay twice; deleting never claws back (kept from Dashwood's ledger).
- **I3 · Never lost.** No streak loss, no timers, nothing leaves the clearing because the person was away. A gap empties the spring; the next journal refills it. No "welcome back" guilt.
- **I4 · Reward practice, not outcomes.** Milestones count journal days and practice sessions (Pauses and Sort sessions completed), never items discarded, bags filled or money saved (F9, F17).
- **I5 · Limited space by design.** The glade cannot be filled with collectibles. Seeds buy temporary things (a meal for a visitor, flowers that last a season) or open paths, not permanent possessions to accumulate. Hosting, not hoarding (F19).
- **I6 · Mirror the real home.** Rating a room better on the weekly check opens a new part of the clearing (a path, a pond view). The person sees the link between real space and the glade. Because this rewards an outcome, it is never removed if the rating goes back down (I3).
- **I7 · Small and growing.** Few things at launch, more added over time (Dashwood's "don't overwhelm").

## 6. Safety and ethics

- **X1 · Safety first.** Onramp and room goals ask about exits, stairs, the kitchen, the bathroom, the bed, heaters and smoke alarms, and put fixes first. Copy is practical, not alarming.
- **X2 · Escalation.** Answers that suggest danger (blocked exits, no working kitchen or toilet, eviction threat, fire risk) or severe distress show a support screen: local hoarding task forces and the International OCD Foundation's hoarding resources, how to find a clinician who uses CBT for hoarding, and crisis lines for distress. The app never says the person "has" a disorder.
- **X3 · The person always decides.** They can always keep, always take, always skip. No forced timers (Dashwood PD8).
- **X4 · Private by default.** Photos of homes stay on the device unless the person chooses otherwise. Support people see only what is shared. No sale of data.
- **X5 · Not a medical device.** Positioned as self-help and education (general wellness). No claims of treating or curing. Copy says the methods are drawn from published research, citing *Buried in Treasures* by name only if permissions allow (Q3).
- **X6 · Scope.** Animal hoarding is out of scope (different needs and legal issues); the app points to local resources if it comes up.

## 7. Proposed decisions

| Code | Decision | Basis |
|---|---|---|
| D1 | Name the product and repo **Clearing**. | README |
| D2 | Five steps: Awareness, Intervention, Reframing, Reflection (Dashwood's four) plus **Practice**. | F10, F11 |
| D3 | The evening reflection is the only daily habit; Pause and Sort are optional tools. | Dashwood garden rules; F6 |
| D4 | Never score item counts; reward journaling and practice sessions only. | F9, F17 |
| D5 | The incentive is a space-and-hosting scene with a fixed number of spots, not a collection game. | F19 |
| D6 | The course follows the *Buried in Treasures* order: motivation, understanding, acquiring, sorting, thinking, organising, safety, support, keeping it going. | F12 |
| D7 | Safety goals are suggested before any other goal. | F15 |
| D8 | Same stack as Dashwood (O1), in this new repo, lifting only pure rule modules. | carryover doc |

## 8. Options for the build

- **O1 · Same stack, fresh repo (recommended).** Expo (iOS, Android, web) + Supabase + a zero-dependency core package. Reuses Kody's tooling knowledge and lets us copy Dashwood's ledger, journal-day and course-card code.
- **O2 · Fork Dashwood.** Fastest start, but carries Dashwood's money features, extension, history and process overhead that Clearing does not need.
- **O3 · Web-first prototype.** A small web app to test the course and Sort session with ten people before building mobile. Cheapest way to test R1 and R2.

## 9. Risks

| Code | Risk | Mitigation |
|---|---|---|
| R1 | Evidence is for therapist-led and group programmes, not apps; a standalone app may help less (F13). | Say so plainly; build S10 measurement in from day one; consider a small pilot study with a researcher. |
| R2 | A reward scene could feed collecting (F19). | I5 fixed spots, passing on; test with users; drop the scene if it backfires. |
| R3 | Shame and low mood make people quit (F6). | No-loss rules (I3), warm copy, low-mood days still count. |
| R4 | Sorting can stir strong distress, and a dangerous home needs more than an app. | Short bounded sessions, easy-first grading, X2 escalation. |
| R5 | Copyright and licensing: *Buried in Treasures* text, SI-R, HRS, CIR images. | Write our own wording; check each instrument's terms (Q3, Q4). |
| R6 | Family members may use the app to pressure the person (F17). | Support person sees only what is shared; their course says why pressure backfires. |
| R7 | Low insight means many who need it won't seek it (F5). | Position around values and "room to live", not the disorder; support-person entry point. |
| R8 | Health data and home photos are sensitive. | X4; on-device photos; privacy review before launch. |

## 10. Open questions for Kody

- **Q1 ·** Is "Clearing" the name you want, for the product as well as the repo?
- **Q2 ·** Who is the first audience: the person who hoards, a family member, or both from the start?
- **Q3 ·** Do we want to approach the *Buried in Treasures* authors or publisher for permission to reference or license the programme, or write a fully independent course?
- **Q4 ·** Should we include validated measures (SI-R, HRS, CIR) after checking licensing, or only our own simpler ratings?
- **Q5 ·** Is an online-shopping extension (Dashwood's Chrome extension) worth bringing, given free items matter as much as purchases?
- **Q6 ·** Peer support (groups like BIT, F12): in scope later, or out?
- **Q7 ·** Pricing model: paid like Dashwood (PD15), free with paid extras, or partnering with clinics and hoarding task forces?

## 11. Next actions

- **A1 ·** Verify each unmarked citation against its paper before any number appears in product copy.
- **A2 ·** Kody reviews this design and answers Q1–Q7.
- **A3 ·** Write Day 1 card copy and the Sort session flow in detail (screens and wording).
- **A4 ·** Decide O1/O2/O3, then scaffold the repo (Phase 2).
- **A5 ·** Find 5–10 people with lived experience (or a hoarding task force) to react to the Clearing scene and the Sort session before building them.
