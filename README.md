# Clearing

A self-help app for people who find it hard to let things go, and for the people who care about them. It takes the system behind Dashwood (a short course, a pause before bringing something in, a second look at the thought behind it, an evening look-back and a gentle place that grows with practice) and rebuilds it around what research says helps with hoarding.

Clearing is not a treatment or a diagnosis, and doesn't replace a clinician. It works beside one, or helps someone begin when none is available.

## Status

**The app is built and runs in a browser. It has never run on a phone, and it is not in any store.** Nobody who has lived with hoarding has tried it yet, and nobody who treats it has read it.

- **Kody, start here:** [docs/release/checklist.md](docs/release/checklist.md), every step from here to the stores.
- **Agents, start here:** [AGENTS.md](AGENTS.md).

What a person writes stays on their device. An online copy exists as an option and is switched off.

## Try it

```
corepack enable && pnpm install --frozen-lockfile
pnpm web        # the app in a browser
pnpm verify     # everything CI checks
node tooling/preview.mjs clearing.html    # the whole app in one file, to open or send
```

It needs the Node version in `.nvmrc`.

## Documents

| Doc                                                                                                                                                          | What it is                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| [docs/release/checklist.md](docs/release/checklist.md)                                                                                                       | From here to the app stores, step by step                                                                 |
| [docs/release/phone-test.md](docs/release/phone-test.md), [readers.md](docs/release/readers.md), [store-forms.md](docs/release/store-forms.md)               | What to try on a real phone, who should read the app before launch, and what to answer in the store forms |
| [docs/release/store-readiness.md](docs/release/store-readiness.md), [app-config.md](docs/release/app-config.md), [name-check.md](docs/release/name-check.md) | Store rules and answers, build settings, and the name                                                     |
| [docs/decisions](docs/decisions/0001-build-choices.md)                                                                                                       | Every choice nobody has confirmed, and the ones that need an answer                                       |
| [docs/build/BRIEF.md](docs/build/BRIEF.md)                                                                                                                   | The principles, the word rules and how the code fits together                                             |
| [docs/copy](docs/copy)                                                                                                                                       | Every word in the app, for reading and marking up. `pnpm copy` writes it                                  |
| [docs/design/course-outline.md](docs/design/course-outline.md)                                                                                               | The course, day by day                                                                                    |
| [docs/design/glade-rules.md](docs/design/glade-rules.md)                                                                                                     | How the glade and its visitors work, with the numbers                                                     |
| [docs/design/system.md](docs/design/system.md)                                                                                                               | The first design: why each part exists. Where it differs from the app, the app is right                   |
| [docs/research](docs/research/evidence.md)                                                                                                                   | What the research says (F1 and on), how it was checked, and where the safety facts come from              |
| [docs/reference/dashwood-carryover.md](docs/reference/dashwood-carryover.md)                                                                                 | What came from Dashwood, and what was changed or left out                                                 |
| [docs/backend](docs/backend/README.md)                                                                                                                       | Backup files, and the online copy: how it works, how to turn it on, what it costs                         |

## Why the name

Dashwood's world is a wood with a garden. A clearing is the open space in a crowded wood, where light gets in and things can grow. It names the goal (room to live) without putting the word "hoarding" on someone's home screen.
