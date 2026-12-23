# Backup and sync

Clearing works fully without a server. There are two ways to keep a copy, and both are the person's choice.

|            | A file                                         | Sync                                                                    |
| ---------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| What it is | One file they save or send themselves          | An online copy that every signed-in device shares                       |
| Needs      | Nothing                                        | An email address, a connection, and a Supabase project (not set up yet) |
| Code       | `packages/core/src/backup`                     | `packages/core/src/sync`, `apps/mobile/src/services/sync`, `supabase/`  |
| Left out   | Photos, device settings, half-finished entries | The same                                                                |

**Sync is off.** No Supabase project exists. Until a build has the two values in step 6, the Account screen has nothing to offer (`isSyncConfigured` is false) and the Supabase library is not even in the app.

## How sync works

1. The person types their email address and gets a six-digit code. There is no password.
2. Everything on the device is compared with the online copy. Records only one side has are copied across.
3. After that, each change is sent a few seconds after it is made, when the app is put away, and when it is opened again. With no connection it waits.

What happens when two devices disagree:

- **The newer version of a record wins**, and the server decides, so an old phone can't undo a newer edit.
- **If both changed the same record before hearing from each other, the two are combined.** The newer one leads, lists are joined, and gaps are filled from the older one. Two reflections about one evening become one with everything in it.
- **Seeds are only ever added.** An entry's id says what earned it, so two devices can't be paid twice for the same evening.
- **Parts of the glade that are open stay open**, even when someone starts again on a new phone before signing in.
- **A deletion travels too**, unless the record was edited elsewhere after it.
- **Wrong clocks do no harm.** The server never stores a time more than five minutes ahead of its own, and an edit always counts as newer than the version it was made on.
- **A record the app can't read is never written over.** It may come from a newer Clearing. Changes made to it here wait on this device, are counted in `useSync().notCopied`, and are combined with it once the app is updated.

Signing out, deleting the online copy and deleting the account all leave the records on the device. Deleting the online copy signs out the other devices first, and the database takes nothing more from a device that was signed out [7]. Otherwise a forgotten tablet could put the copy back.

`packages/core/src/sync/sync.test.ts` runs three devices with wrong clocks, random edits and failing connections, and checks that they end up the same with nothing lost. `supabase/tests/run.sh` repeats that against the real database functions.

## Turning it on

Steps 1, 3 and 6 may cost money: see below.

1. **Create a project** at supabase.com, in the region nearest most people. Save the database password in a password manager.
2. **Add the table and the function.** From the top folder of this repo:
   ```
   npx supabase login
   npx supabase link --project-ref <the project's ref, from its address>
   npx supabase db push
   npx supabase functions deploy delete-account
   ```
3. **Set up email sending** (Authentication → SMTP). This has to come before step 4. Supabase's own sender only reaches members of your team, two emails an hour [1], and a new free project can't change its email texts while using it [2]. Any email service works; Resend is one, and needs a domain you own.
4. **Change the email texts** (Authentication → Email Templates). Paste `supabase/templates/code.html` into both **Confirm sign up** and **Magic link or OTP**, with the subject "Your Clearing code". The first is what a new person gets, the second is for everyone after that. If either is missed, people get a link instead of a code, and the app can't use a link.
5. **Check the sign-in settings** (Authentication). Email sign-in on, "Confirm email" on, anonymous sign-ins off, code length 6, code lifetime 3600 seconds.
6. **Give the app the two values** and make a new build. Both are in the project's API settings:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<the publishable key>
   ```
   On your own computer they go in `apps/mobile/.env` (see `.env.example`). A build made by EAS never sees that file, so put them in the Expo project too: expo.dev → the project → Project settings → Environment variables, for `production` and `preview`, as plain text. They are not secrets: anyone can read them in the app, and the access rules are what protect people. **Never put the secret or `service_role` key here.**
7. **Try it** with two devices and an address you own: sign in on both, write on one, open the other. Then delete the account in the app, and check that the user and the rows are gone in the dashboard. **Then try to break in:** sign up through Supabase's own API with an address you own and a password, confirm the address from the app with a code, and check that the password sign-in reads nothing. Don't turn this on for other people until that has been seen. Nothing here has run on a real project yet, so this is its first real test. If every copy fails, look at the database logs: `push_records` reads `auth.sessions`, which the tests could only imitate.
8. **Update the privacy policy and the store privacy answers** before anyone else gets that build. The in-app Privacy page and Apple's privacy file change by themselves with the two values. The public web page and the forms in both stores don't (`docs/release/store-readiness.md`).

To turn it off again, make a build without the two values. The online copies stay until you delete them or the project.

## What it costs

Prices checked on 2026-12-23. A busy year of one person's writing is about 1,450 records. That is roughly 1 MB in the database: an estimate from made-up records, not a measurement.

|                                | Free                                    | Pro                               |
| ------------------------------ | --------------------------------------- | --------------------------------- |
| Price                          | $0                                      | from $25 a month                  |
| Database                       | 500 MB: a few hundred people for a year | 8 GB included, then $0.125 per GB |
| People signing in each month   | 50,000                                  | 100,000 included                  |
| When nobody uses it for a week | The project is paused, and sync stops   | Never paused                      |
| Backups of the database        | None                                    | Daily, kept 7 days                |

Source: [3]. **Suggestion:** use Free to try it, and move to Pro before real people rely on it, because of the pausing and the missing backups.

Email is separate. Resend's free plan covers 3,000 emails a month, at most 100 a day; the next plan is $20 a month [4]. People need a new code only when they sign in again, so the free plan goes a long way.

Two limits to know about: with your own sender, Supabase still sends at most 30 sign-in emails an hour until you raise it [1], and one person can ask for a code once a minute [5].

## Privacy, honestly

What is true, and what the app may say:

- **Only the person's own sign-in can read their records.** The database enforces this for every request, and the tests prove it.
- **A sign-in made with a password opens nothing.** Supabase's sign-up takes a password with anybody's address, and one user reports that it survives when the owner of the address confirms it later [8]. Nobody at Supabase has confirmed that, and it hasn't been tried here. The app has no passwords, so the database and the delete function turn such a sign-in away.
- **The connection is encrypted, and so are the disks** the database is on [6].
- **It is not end-to-end encrypted.** Whoever runs the Supabase project can read the records in its dashboard, and so could Supabase, or someone who got into either account. **Never say "only you can read it".**
- **Two gaps to know about.** After signing out, that device's old token can still read or delete the online copy for up to an hour; it can't write. And signing in on a device whose entries never belonged to an account copies them up without asking, which matters on a shared tablet. Decide on both before turning it on.
- Photos and device settings are never sent. The database refuses settings even if an app tried.
- Deleting the account deletes its records from the live database at once. On Pro, the daily backups still hold them for up to 7 days.
- What is stored: an email address, the times it signed in, and everything the person wrote.

These records are notes about hoarding, feelings and someone's home. Some places treat that as health information, with their own rules. **Get advice on that before turning sync on for the public**; this page is not legal advice.

Turn on two-step sign-in for the Supabase account, and keep the number of people with access to it as small as possible.

## For whoever changes it

- **A new field** needs a line in `backup/shapes.ts`, or core doesn't compile. A field that may be missing goes in `optional(…)`.
- **A new kind of record** has to be added in three places: `types/` and `data/` in core, `backup/shapes.ts`, and the list of collections in a new migration. The compiler and `limits.test.ts` complain until all three agree.
- **A changed shape, or a new word in a list of choices** (a new feeling, say) needs a higher `SCHEMA_VERSION` once the app is in people's hands, because an older app can't read it. A changed shape also needs a step in `MIGRATIONS` (`backup/index.ts`). Devices with an older app then stop syncing and ask for an update, and lose nothing. Backup files and sync use these steps already. The app's own storage (`apps/mobile/src/data/storage.ts`) doesn't yet, because there is only version 1: that has to be added with the first change.
- **Limits:** 64 KB for one record, 20,000 records and 20 MB for one person (more than ten years of daily use). A record that is too long stays on the device, and `notCopied` counts it too.
- Never edit a migration that has been run on the real project. Add a new one.

## Sources

Read on 2026-12-23.

1. https://supabase.com/docs/guides/auth/auth-smtp
2. https://supabase.com/docs/guides/auth/auth-email-templates (projects created on or after June 3, 2026)
3. https://supabase.com/pricing
4. https://resend.com/pricing
5. https://supabase.com/docs/guides/auth/rate-limits
6. https://supabase.com/security
7. https://supabase.com/docs/guides/auth/sessions (a signed-out device's token works until it expires; how to check for that)
8. https://github.com/orgs/supabase/discussions/29327 (a user's report, without an answer). How a token says which way someone signed in: https://supabase.com/docs/guides/auth/jwt-fields
