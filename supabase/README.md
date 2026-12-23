# supabase

The optional online copy of a person's records. The app runs without it, and no project exists yet. How it works, how to turn it on, what it costs and what to say about privacy: [docs/backend](../docs/backend/README.md).

| | |
|---|---|
| `migrations/` | One table, `records`, and the three functions the app calls: `pull_records`, `push_records`, `delete_my_records` |
| `functions/delete-account/` | Deletes the caller's account. Needs the project's secret key, so it runs on the server |
| `templates/code.html` | The email with the sign-in code |
| `config.toml` | Settings for a local copy (`npx supabase start`, needs Docker) |
| `tests/` | Tests on a throwaway PostgreSQL. No Docker and no account needed |

```
pnpm --filter @clearing/supabase test       the delete-account function
pnpm --filter @clearing/supabase test:db    the database: needs PostgreSQL 16 or newer
```
