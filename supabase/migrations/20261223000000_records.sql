-- The optional online copy: one table of records, one person per row set.
--
-- A phone reads its own rows and writes only through push_records(), which decides on the server
-- whether a write is newer. The rules the app follows are in packages/core/src/sync.
-- The limits below are also in packages/core/src/sync/limits.test.ts: change both together.

create sequence public.records_seq;

create table public.records (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- PORTABLE in packages/core/src/backup: every collection except settings and half-done drafts.
  collection text not null check (collection in (
    'profile', 'course', 'pauses', 'sorts', 'maybeBoxes', 'memories', 'ownWords', 'reflections',
    'rooms', 'roomRatings', 'safety', 'checkIns', 'ledger', 'visits', 'glade', 'thankYous'
  )),
  id text not null check (char_length(id) between 1 and 200),
  data jsonb,
  -- SCHEMA_VERSION of the app that wrote `data`, so an older app never misreads a newer shape.
  schema integer not null check (schema between 1 and 10000),
  -- The writer's clock, in milliseconds. push_records() keeps it out of the future.
  updated_at bigint not null check (updated_at between 0 and 8640000000000000),
  -- A deleted record keeps its row, so other devices hear about it.
  deleted boolean not null default false,
  -- Grows with every write. A device asks for everything after the last one it has seen.
  seq bigint not null default nextval('public.records_seq'),
  primary key (user_id, collection, id),
  constraint deleted_has_no_data check (deleted = (data is null)),
  constraint data_is_a_record check (
    data is null or (jsonb_typeof(data) = 'object' and (data ->> 'id') is not distinct from id)
  ),
  constraint data_fits check (octet_length(data::text) <= 65536),
  constraint seeds_are_kept check (not (deleted and collection = 'ledger'))
);
alter sequence public.records_seq owned by public.records.seq;
create index records_by_seq on public.records (user_id, seq);

-- Whose records this sign-in may touch, or null.
--
-- Clearing signs people in with a code sent to their address, and has no passwords. Supabase's own
-- sign-up is open to anyone, though, and takes a password with somebody else's address. Once the
-- owner of that address signs in with a code, such a password may work too (reported, and not tried
-- on a real project). So a sign-in made with a password opens nothing.
create function public.records_owner() returns uuid
language sql stable security invoker set search_path = ''
as $$
  select case
    when auth.jwt() -> 'amr' @> '[{"method": "password"}]' or auth.jwt() -> 'amr' @> '["password"]'
      then null
    else auth.uid()
  end
$$;

alter table public.records enable row level security;
create policy "People read their own records" on public.records
  for select to authenticated using (user_id = (select public.records_owner()));

-- Nobody writes to the table directly, and nobody signed out reaches any of it. Supabase projects
-- differ in what they grant by default, so everything is taken away first.
revoke all on table public.records from public, anon, authenticated, service_role;
revoke all on sequence public.records_seq from public, anon, authenticated, service_role;
grant select on table public.records to authenticated;

-- Everything after `p_after`, oldest write first.
create function public.pull_records(p_after bigint, p_limit integer default 500) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with page as (
    select collection, id, data, schema, updated_at, deleted, seq
    from public.records
    where user_id = (select public.records_owner()) and seq > p_after
    order by seq
    limit greatest(1, least(p_limit, 500))
  )
  select jsonb_build_object(
    'rows', coalesce(jsonb_agg(to_jsonb(page) - 'seq' order by seq), '[]'),
    'cursor', coalesce(max(seq), p_after),
    'now', floor(extract(epoch from now()) * 1000)::bigint
  )
  from page
$$;

-- Saves up to 500 records and says what became of each one:
--   saved    stored, at the returned updated_at
--   kept     the server's copy stays; it comes back so the device can combine the two and try again
--   refused  not a record this table takes (too long, unknown kind); the others are still saved
--
-- A write wins only if it is newer than the stored one AND its device has seen the stored one
-- (`base` is the updated_at it last saw). So an old phone can't undo a newer edit, and two phones
-- writing at the same moment can't silently replace each other.
create function public.push_records(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := public.records_owner();
  v_now bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  v_before bigint;
  v_after bigint;
  v_in jsonb;
  v_old public.records;
  v_at bigint;
  v_result jsonb;
  v_results jsonb[] := '{}';
  v_count bigint;
  v_bytes bigint;
begin
  -- Signing out ends the session at once, but a token already handed out works for up to an hour.
  -- Without this, a forgotten tablet could put back a copy its owner has just deleted.
  if not exists (
    select 1 from auth.sessions
    where id = (auth.jwt() ->> 'session_id')::uuid and user_id = v_user
  ) then
    raise exception 'Not signed in' using errcode = 'CL002';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'Expected a list of at most 500 records' using errcode = '22023';
  end if;

  -- One push at a time per person. Without this, a slower push could commit a lower seq after
  -- another device has already read past it, and that device would never see the record.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select coalesce(max(seq), 0) into v_before from public.records where user_id = v_user;

  for v_in in select value from jsonb_array_elements(p_rows) loop
    v_result := jsonb_build_object('collection', v_in -> 'collection', 'id', v_in -> 'id');
    v_at := (v_in ->> 'updated_at')::bigint;
    select * into v_old from public.records
      where user_id = v_user and collection = v_in ->> 'collection' and id = v_in ->> 'id';

    if found and (
      v_old.collection = 'ledger'
      or (v_in ->> 'base')::bigint is distinct from v_old.updated_at
      or v_at <= v_old.updated_at
    ) then
      v_results := v_results || (v_result || jsonb_build_object(
        'result', 'kept', 'data', v_old.data, 'schema', v_old.schema,
        'updated_at', v_old.updated_at, 'deleted', v_old.deleted));
      continue;
    end if;

    -- A clock that runs ahead counts as "five minutes from now" at most, so it can't win forever.
    v_at := least(v_at, v_now + 300000);
    if v_old.updated_at is not null then
      v_at := greatest(v_at, v_old.updated_at + 1);
    end if;

    begin
      insert into public.records (user_id, collection, id, data, schema, updated_at, deleted)
      values (
        v_user, v_in ->> 'collection', v_in ->> 'id',
        nullif(v_in -> 'data', 'null'), (v_in ->> 'schema')::integer, v_at,
        coalesce((v_in ->> 'deleted')::boolean, false)
      )
      on conflict (user_id, collection, id) do update set
        data = excluded.data, schema = excluded.schema, updated_at = excluded.updated_at,
        deleted = excluded.deleted, seq = nextval('public.records_seq');
      v_results := v_results || (v_result || jsonb_build_object('result', 'saved', 'updated_at', v_at));
    exception when check_violation or not_null_violation then
      v_results := v_results || (v_result || jsonb_build_object('result', 'refused'));
    end;
  end loop;

  -- About ten years of daily use. Protects the database from one account filling it.
  select count(*), coalesce(sum(pg_column_size(data)), 0), coalesce(max(seq), 0)
    into v_count, v_bytes, v_after
    from public.records where user_id = v_user;
  if v_count > 20000 or v_bytes > 20 * 1024 * 1024 then
    raise exception 'This account is full' using errcode = 'CL001';
  end if;

  -- `before` lets a device that was up to date skip reading back what it has just written.
  return jsonb_build_object(
    'results', to_jsonb(v_results), 'before', v_before, 'cursor', v_after, 'now', v_now);
end
$$;

-- Empties the online copy and keeps the account. Returns how many records went.
create function public.delete_my_records() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := public.records_owner();
  v_count integer;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  delete from public.records where user_id = v_user;
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

revoke all on function public.records_owner() from public, anon, authenticated, service_role;
revoke all on function public.pull_records(bigint, integer) from public, anon, authenticated, service_role;
revoke all on function public.push_records(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.delete_my_records() from public, anon, authenticated, service_role;
grant execute on function public.records_owner() to authenticated;
grant execute on function public.pull_records(bigint, integer) to authenticated;
grant execute on function public.push_records(jsonb) to authenticated;
grant execute on function public.delete_my_records() to authenticated;
