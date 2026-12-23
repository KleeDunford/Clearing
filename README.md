# Clearing

A self-help companion for people who hoard, and for the people who live with them. It adapts Dashwood's system (a short course, a pause before acquiring, reframing, a nightly reflection and a gentle incentive loop) to hoarding disorder, and grounds every feature in the research on what helps: cognitive behavioural therapy for hoarding, the *Buried in Treasures* self-help programme, motivational interviewing and harm reduction.

Clearing is not a treatment, a diagnosis or a substitute for a clinician. It is built to sit alongside one, or to help someone get started when no clinician is available.

## Status

The app is built and can be tried in a browser. It is not in any store, and nobody with lived experience has tested it yet. What is left before launch, and what only the owner can do, is in [docs/release](docs/release).

```
corepack enable && pnpm install
pnpm web        # the app in a browser
pnpm verify     # lint, types and tests
```

Everything a person writes stays on their device. An online copy exists as an option and is switched off.

## Documents

| Doc | What it is |
|---|---|
| [docs/build/BRIEF.md](docs/build/BRIEF.md) | The principles, the word rules and how the code fits together |
| [docs/decisions](docs/decisions) | Choices made along the way, and which ones still need the owner |
| [docs/copy](docs/copy) | Every word in the app, for reading and marking up |
| [docs/research/evidence.md](docs/research/evidence.md) | What the research says about hoarding disorder and what helps, as coded findings (F1…) with citations |
| [docs/reference/dashwood-carryover.md](docs/reference/dashwood-carryover.md) | Dashwood's mechanics, and what Clearing keeps, changes or drops |
| [docs/design/system.md](docs/design/system.md) | The growth loop, the features, how they intersect, the incentive rules, safety, decisions, risks and open questions |
| [docs/design/course-outline.md](docs/design/course-outline.md) | Draft course outline, day by day |

## Why the name

Dashwood's world is a wood with a garden. A clearing is the open space you make in a crowded wood, where light gets in and things can grow. It names the goal (room to live) without putting the word "hoarding" on someone's home screen.
