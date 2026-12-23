/// <reference types="node" />
/** For tests only: the real functions of supabase/migrations, called with psql. See supabase/tests/run.sh. */
import { spawnSync } from "node:child_process";
import type { SyncServer } from ".";

export const PSQL = process.env.CLEARING_TEST_PSQL;

function run(sql: string): string {
  const { status, stdout, stderr } = spawnSync(
    PSQL!,
    ["-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
    {
      input: sql,
      encoding: "utf8",
      maxBuffer: 1 << 28,
    },
  );
  if (status !== 0) throw new Error(stderr);
  return stdout.trim();
}

let people = 0;

/** A new person with an empty online copy. */
export function psqlServer(): SyncServer {
  const id = `00000000-0000-4000-9000-${String(++people).padStart(12, "0")}`;
  run(`insert into auth.users values ('${id}', 'test@example.com')`);
  const call = (sql: string) =>
    JSON.parse(
      run(`set request.jwt.claims = '{"sub":"${id}"}'; set role authenticated; select ${sql};`),
    );
  return {
    pull: async (after, limit) => call(`public.pull_records(${after}, ${limit})`),
    push: async (rows) => call(`public.push_records($rows$${JSON.stringify(rows)}$rows$)`),
  };
}
