# Clearing: agent rules

A self-help app for people who struggle with letting things go. Read `docs/build/BRIEF.md` before changing anything: it holds the principles, the word rules and what must always be true. Choices nobody has confirmed are in `docs/decisions/`.

## Layout

| Folder             | What it holds                                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`    | The rules. Pure TypeScript: no clock, no randomness, no words a person reads. Every write is a function that returns `Change[]`.                    |
| `packages/content` | Every word in the app, and the course. Screens contain no sentences.                                                                                |
| `apps/mobile`      | The app (Expo: iOS, Android, web). Routes in `src/app` are one-liners; screens are in `src/screens`.                                                |
| `supabase`         | Optional online copy. The app runs without it, and no project exists yet.                                                                           |
| `tooling`          | Icons, the copy generator, the browser helper and the preview build.                                                                                |
| `docs`             | `build/BRIEF.md` the rules, `decisions` the open choices, `release` the way to the stores, `research` the sources. The full list is in `README.md`. |

## Commands

Use the Node version in `.nvmrc`, then `corepack enable && pnpm install --frozen-lockfile`.

| Command                                                         | What it does                                                                                                                              |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm web`                                                      | Runs the app in a browser                                                                                                                 |
| `pnpm verify`                                                   | Lint, types, tests and a web build: all that CI runs. About 4 minutes. Run it before every push.                                          |
| `pnpm --filter @clearing/<core, content or mobile> test <file>` | The tests of one part, while you work                                                                                                     |
| `pnpm --filter @clearing/supabase test:db`                      | The database rules. Needs PostgreSQL 16. Not in `verify`.                                                                                 |
| `pnpm format`                                                   | Prettier on the code. For Markdown you wrote: `npx prettier --write <file>`.                                                              |
| `pnpm copy`                                                     | Rewrites `docs/copy`: every word in the app, for reading and marking up. Run it after changing words, and commit it.                      |
| `pnpm icons`                                                    | Draws the app icons again from the mark                                                                                                   |
| `node tooling/preview.mjs <file.html>`                          | One file with the whole app in it, with preview tools to jump between days. Opens from disk or inside a frame. Write it outside the repo. |

`tooling/web.mjs` and `pnpm icons` drive a real browser with Playwright, which is not in `package.json`: its version has to match the browser on the machine. If `require("playwright")` fails, run `npm install -g playwright && npx playwright install chromium`, and start the script with `NODE_PATH="$(npm root -g)"`.

## Rules that are easy to break

- Rewards never depend on what was logged. Never count, total or praise things thrown out.
- Nothing is lost for being away. No streaks.
- A new kind of record needs a line on the privacy page; a test checks.
- A changed stored shape needs a higher `SCHEMA_VERSION` and a step in `MIGRATIONS` (`packages/core/src/backup`).
- Look at a screen before calling it finished: `tooling/web.mjs` opens it in a real browser at any date. Check 320 px, dark, and the largest text.
- Kody approves words line by line. Say which lines you changed.
- Never commit secrets, `.env` files, screenshots or build output.
- Dashwood is a different repo. Copy ideas from it, never change it from here.

## Known faults

Seen on 2026-12-23 and not fixed. Take the line out when you fix it.

- Settings, Backup says "Everything from the file is here" without waiting for the save, so it can be wrong on a full device (`screens/settings/backup/restore.tsx`).
- `/room/constructor`, `/maybe/constructor` and `/reflect/constructor` open the "Something went wrong" screen, not "That page isn't here".
- `/history?removed=<date>` says a look-back was deleted when there never was one.
- Text fields leave the browser's own suggestions on (`components/field.tsx`), so a shared computer might offer earlier words again. Nobody has seen it happen.
- `pnpm audit --prod` lists 15 results, in build tools or behind `react-native-svg`. None looked reachable from the web app. The phone builds weren't checked. Expo's own command still calls `cdp.expo.dev` during a build, even with telemetry off. The app never does.

## Kody decides

App ids, price, legal text, creating a Supabase project, store accounts and submissions, and anything that costs money. The steps, in order, are in `docs/release/checklist.md`. Never create an account, make a build on Expo, upload, publish or buy without being asked for that step in the chat.

GitHub Actions minutes are limited: CI is one job, runs `pnpm verify` and skips draft pull requests. Run it locally first and push once. Nothing else starts by itself: there are no other workflows and no secrets in the repo.
