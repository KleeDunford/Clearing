#!/usr/bin/env bash
# Tests the online copy on a throwaway PostgreSQL 16 or newer. Needs no Docker and no Supabase
# account, touches no other database, and leaves nothing behind.
#
#   supabase/tests/run.sh
#   PGBIN=/opt/homebrew/opt/postgresql@17/bin supabase/tests/run.sh      if it isn't found
#
# 1. records.sql: who can read and write what, newer wins, limits, deleting.
# 2. Two pushes at once are kept in order.
# 3. The app's own sync rules (packages/core/src/sync) against the real functions.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
bin=${PGBIN:-}
for dir in /usr/lib/postgresql/{18,17,16}/bin "$(pg_config --bindir 2>/dev/null || true)"; do
  [ -z "$bin" ] && [ -x "$dir/initdb" ] && bin=$dir
done
[ -x "$bin/initdb" ] || { echo "PostgreSQL not found. Install version 16 or newer, or set PGBIN." >&2; exit 1; }

# In the system's own temp folder: the socket's path must be short, and the postgres user must be
# able to reach it.
home=$(mktemp -d /tmp/clearing-db.XXXXXX)
as_owner=()
if [ "$(id -u)" = 0 ]; then # PostgreSQL refuses to run as root.
  chown postgres "$home"
  as_owner=(runuser -u postgres --)
fi
stop() {
  "${as_owner[@]+"${as_owner[@]}"}" "$bin/pg_ctl" -D "$home/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$home"
}
trap stop EXIT
chmod 755 "$home"

cd "$home"
"${as_owner[@]+"${as_owner[@]}"}" "$bin/initdb" -D "$home/data" -U postgres -A trust --no-sync -E UTF8 --locale=C >/dev/null
"${as_owner[@]+"${as_owner[@]}"}" "$bin/pg_ctl" -D "$home/data" -w -l "$home/log" \
  -o "-c listen_addresses='' -k $home -c fsync=off" start >/dev/null || { cat "$home/log" >&2; exit 1; }

export PGHOST=$home PGUSER=postgres PGDATABASE=postgres PGOPTIONS="-c client_min_messages=warning"
sql() { "$bin/psql" -X -q -v ON_ERROR_STOP=1 "$@"; }

sql -f "$here/stand-in.sql"
for migration in "$here"/../migrations/*.sql; do sql --single-transaction -f "$migration"; done
sql -f "$here/records.sql"

echo "Two phones at the same moment"
person='00000000-0000-4000-8000-00000000000c'
sql -c "insert into auth.users values ('$person', 'cat@example.com'); insert into auth.sessions values ('$person', '$person')"
push() { # id, seconds to hold the transaction open
  sql -o /dev/null <<SQL
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"$person","session_id":"$person"}', true);
select public.push_records('[{"collection":"rooms","id":"$1","schema":1,"updated_at":1,"data":{"id":"$1"}}]');
select pg_sleep($2);
commit;
SQL
}
stored() { sql -At -c "select count(*) from public.records where user_id = '$person'"; }
push slow 2 &
sleep 0.7
push quick 0 &
sleep 0.7
[ "$(stored)" = 0 ] || { echo "FAILED: the second push did not wait for the first" >&2; exit 1; }
wait
[ "$(stored)" = 2 ] || { echo "FAILED: both pushes should be stored" >&2; exit 1; }
echo "ok   the second push waits for the first, so no device can read past an unfinished write"

if [ -d "$here/../../node_modules/jest" ]; then
  echo "The app's sync rules against this database"
  cd "$here/../../packages/core"
  CLEARING_TEST_PSQL="$bin/psql" npx jest src/sync
fi
echo "All good."
