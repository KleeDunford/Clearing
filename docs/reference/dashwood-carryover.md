# What Clearing takes from Dashwood

Dashwood (`KleeDunford/Dashwood`) is an impulse-spending app. Clearing reuses its structure and its rules about honesty and rewards, and changes the content to fit hoarding. Sources in Dashwood: `docs/course/outline.md`, `packages/core/src/check/machine.ts`, `apps/mobile/lib/garden/economy.ts`, `docs/design/garden-visitor-rules/README.md`, `docs/handoff/owner-preferences.md` (PD8, PD15, PD16).

## Dashwood's system in one paragraph

Four public steps (PD16): **Awareness** (know your tendencies), **Intervention** (stop and test whether a purchase is necessary), **Reframing** (see it differently: reasons for and against, relative cost, goals, urge riding) and **Reflection** (review each decision in the nightly journal). The **Check** runs Intervention and Reframing at the moment of purchase as a state machine (necessity questions, verdict, personal growth, relative cost, goal comparison, cooling-off, a message to your future self, last-chance choices) and logs the outcome. The **journal** each night lists what was bought or avoided, the feeling and the technique used, and a day rating. The **course** (Learn tab) teaches the system in short card decks: Day 1 required, later days optional. **Insights** show patterns (heaviest day, which techniques stopped you). The **Garden** is the incentive: journaling earns acorns and refills the food bowl, visitors arrive, and the person collects items and visitors. Its rules: grants are content-blind and idempotent, only today's or yesterday's journal earns, nothing is ever lost, no obligation to check in during the day, no streak loss, start small and add more over time.

## Mapping

| Dashwood | Clearing | Change and why |
|---|---|---|
| Four steps: Awareness, Intervention, Reframing, Reflection | Same four, plus **Practice** | Hoarding needs a doing step: graded sorting and non-acquiring exposure (F10, F11). |
| Check (stop before paying) | **Pause** (stop before bringing something home) | Covers free items, gifts and found things as well as purchases (F4). Uses the BIT acquiring questions (F16). Adds space cost and time cost, because money cost is empty for free items. |
| Necessity questions | BIT acquiring questions + "where will it live?" | Same idea, evidence-backed wording (F16). |
| Relative cost (days of groceries) | **Space cost** ("this needs a spot the size of a shoebox; your spot for this kind of thing is full") and **time cost** | Translates cost into the currency that matters here: room. |
| Personal growth ("practise leaving it") | Same | Directly an exposure framing; keep it. |
| Urge riding (20–30 minutes) | Same | Same urge model applies to acquiring. |
| Goals (savings goals) | **Room goals and values** | Goals are rooms and uses ("cook in my kitchen", "have my grandchild stay over"), tied to values from the onramp (F5). Safety goals come first (F15). |
| (nothing) | **Sort session** | New: a timed, small-scope sorting exercise with predicted, peak and end discomfort (F11). The core new tool. |
| (nothing) | **Maybe box** | New: a place for "not sure yet" with a revisit date, to lighten decisions (F8). |
| Journal: bought or avoided, feeling, technique, day rating | **Evening reflection**: what came in, what went out, sort sessions, urges ridden out, discomfort learned, feeling, one reframe, day rating | Same shape; counts are optional and never scored (F17). |
| Insights | **Insights**: acquiring triggers (places, times, feelings), which beliefs show up most (the four SCI beliefs, F7), predicted vs actual discomfort, which reframes helped | Awareness grounded in the hoarding belief model. |
| Course: Day 1 required, later days optional | Same structure, about ten days, modelled on the *Buried in Treasures* sequence | See `docs/design/course-outline.md`. |
| Garden: collect items and visitors with acorns | **The Clearing**: a glade with limited room that visitors pass through; the person passes things on rather than keeping them | A collection game may feed the condition (F19). Keep the warmth and the daily reveal, flip owning into hosting. |
| Acorns from journaling; stamp card; milestones | **Seeds** from journaling; milestones from journal days *and* practice sessions | Content-blind, idempotent, never lost: kept exactly. Practice milestones count sessions, not items discarded (F9, F17). |
| No streak loss, no timers, can always buy (PD8) | Same, plus "can always keep" | The person always decides. Nothing is ever forced (F17). |
| Honesty rules (log slips and wins) | Same | Logging something that came in earns exactly what a win earns. |
| Monthly allowance, budget (Day 3) | Dropped from the core; optional "spending on acquiring" note | Money matters less than space for most people with HD. |
| Chrome extension (Check while shopping online) | Phase 2 candidate | Online buying is one acquiring route; free physical items matter more (Q5). |
| Paid journaling (PD15) | Open | Pricing and paywall are Kody's call (Q7). |

## Code worth lifting (Phase 2)

Pure modules that encode rules Clearing keeps, to be copied (not shared) into the new repo and renamed:

- `apps/mobile/lib/garden/ledger.ts` and `economy.ts`: idempotent, content-blind grants keyed by journal date; earning window; balance never below zero.
- `apps/mobile/lib/garden/time.ts` and `packages/core/src/time/journal-day.ts`: the 4 am journal-day boundary.
- `packages/core/src/check/machine.ts`: the pattern (a pure state machine with step types and settings), not the content.
- The course card player (`apps/mobile/components/course/deck/`) and the card format in `docs/course/README.md`.

Stack: Expo (iOS, Android, web) + Supabase, as in Dashwood, unless Kody chooses otherwise (O1–O3 in system.md).
