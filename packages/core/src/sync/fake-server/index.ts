/**
 * For tests only: the online copy in memory, with the same rules as
 * supabase/migrations/20261223000000_records.sql. supabase/tests/run.sh runs the sync tests against
 * both, so the two can't drift apart.
 */
import type { PushOutcome, SyncRow, SyncServer } from "..";

const AHEAD = 5 * 60_000;
const COLLECTIONS =
  "profile course pauses sorts maybeBoxes memories ownWords reflections rooms roomRatings safety checkIns ledger visits glade thankYous".split(
    " ",
  );

export interface FakeServer extends SyncServer {
  /** What is stored, by "collection/id". */
  rows: Map<string, SyncRow & { seq: number }>;
}

export function fakeServer(now: () => number): FakeServer {
  const rows: FakeServer["rows"] = new Map();
  let seq = 0;
  const last = () => Math.max(0, ...[...rows.values()].map((r) => r.seq));
  const copy = <T>(value: T) => JSON.parse(JSON.stringify(value)) as T;

  return {
    rows,
    async pull(after, limit) {
      const page = [...rows.values()]
        .filter((r) => r.seq > after)
        .sort((a, b) => a.seq - b.seq)
        .slice(0, limit);
      return copy({
        rows: page.map(({ seq: _, ...row }) => row),
        cursor: page.at(-1)?.seq ?? after,
        now: now(),
      });
    },
    async push(writes) {
      if (/(^|[^\\])(\\\\)*\\u(0000|d[89a-f])/.test(JSON.stringify(writes)))
        throw new Error("Postgres can't store this text");
      const before = last();
      const results = writes.map(({ base, ...write }): PushOutcome => {
        const { collection, id, deleted } = write;
        const key = `${collection}/${id}`;
        const old = rows.get(key);
        if (
          old &&
          (collection === "ledger" || base !== old.updated_at || write.updated_at <= old.updated_at)
        ) {
          const { seq: _, ...row } = old;
          return { ...row, result: "kept" };
        }
        const data = write.data as { id?: string } | null;
        const fits =
          COLLECTIONS.includes(collection) &&
          id.length <= 200 &&
          deleted === (data === null) &&
          (deleted ? collection !== "ledger" : data?.id === id) &&
          JSON.stringify(data).length <= 65536;
        if (!fits) return { collection, id, result: "refused" };
        const updated_at = Math.max(
          Math.min(write.updated_at, now() + AHEAD),
          old ? old.updated_at + 1 : 0,
        );
        rows.set(key, { ...write, updated_at, seq: ++seq });
        return { collection, id, result: "saved", updated_at };
      });
      return copy({ results, before, cursor: last(), now: now() });
    },
  };
}
