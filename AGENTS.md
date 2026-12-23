# Clearing: agent rules

A self-help app for people who struggle with letting things go. Read `docs/build/BRIEF.md` before changing anything: it holds the principles, the word rules and what must always be true. Choices nobody has confirmed are in `docs/decisions/`.

## Layout

| Folder | What it holds |
|---|---|
| `packages/core` | The rules. Pure TypeScript: no clock, no randomness, no words a person reads. Every write is a function that returns `Change[]`. |
| `packages/content` | Every word in the app, and the course. Screens contain no sentences. |
| `apps/mobile` | The app (Expo: iOS, Android, web). Routes in `src/app` are one-liners; screens are in `src/screens`. |
| `supabase` | Optional online copy. The app runs without it, and no project exists yet. |
| `tooling` | Icons, the copy generator, the browser helper and the preview build. |

## Commands

Node version in `.nvmrc`, then `corepack enable && pnpm install --frozen-lockfile`.

| Command | What it does |
|---|---|
| `pnpm web` | Runs the app in a browser |
| `pnpm verify` | Lint, types and tests. Run it before every push. |
| `pnpm copy` | Rewrites `docs/copy`: every word in the app, for reading and marking up |
| `pnpm icons` | Draws the app icons again from the mark |
| `node tooling/preview.mjs <file.html>` | One file with the whole app in it, with preview tools to jump between days |

## Rules that are easy to break

- Rewards never depend on what was logged. Never count, total or praise things thrown out.
- Nothing is lost for being away. No streaks.
- A new kind of record needs a line on the privacy page; a test checks.
- A changed stored shape needs a higher `SCHEMA_VERSION` and a step in `MIGRATIONS` (`packages/core/src/backup`).
- Look at a screen before calling it finished: `tooling/web.mjs` opens it in a real browser at any date. Check 320 px, dark, and the largest text.
- Kody approves words line by line. Say which lines you changed.
- Never commit secrets, `.env` files, screenshots or build output.
- Dashwood is a different repo. Copy ideas from it, never change it from here.

## Kody decides

App ids, price, legal text, creating a Supabase project, store accounts and submissions, and anything that costs money. See `docs/release/`.

GitHub Actions minutes are limited: CI is one short job and skips draft pull requests. Run `pnpm verify` locally and push once.
