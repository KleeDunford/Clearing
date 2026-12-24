-- What the online copy promises. Each check prints "ok", or stops the run.
\set ON_ERROR_STOP on
\set QUIET on
\pset format unaligned
\pset tuples_only on

create schema test;
grant usage on schema test to public;

create function test.ok(p_pass boolean, p_name text) returns text language plpgsql as $$
begin
  if p_pass is not true then raise exception 'FAILED: %', p_name; end if;
  return 'ok   ' || p_name;
end $$;

-- Runs p_sql and expects it to be turned away with this error code.
create function test.refused(p_sql text, p_code text, p_name text) returns text language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlstate = p_code then return 'ok   ' || p_name; end if;
    raise exception 'FAILED: % (got % %, expected %)', p_name, sqlstate, sqlerrm, p_code;
  end;
  raise exception 'FAILED: % (it was allowed)', p_name;
end $$;

-- One row as a device sends it.
create function test.row(
  p_collection text, p_id text, p_at bigint, p_base bigint default null, p_text text default 'x'
) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object(
    'collection', p_collection, 'id', p_id, 'schema', 1, 'updated_at', p_at, 'base', p_base,
    'data', jsonb_build_object('id', p_id, 'updatedAt', p_at, 'text', p_text)))
$$;
create function test.gone(p_collection text, p_id text, p_at bigint, p_base bigint) returns jsonb
language sql as $$
  select jsonb_build_array(jsonb_build_object(
    'collection', p_collection, 'id', p_id, 'schema', 1, 'updated_at', p_at, 'base', p_base,
    'data', null, 'deleted', true))
$$;
create function test.push(p_rows jsonb) returns text language sql as $$
  select public.push_records(p_rows) -> 'results' -> 0 ->> 'result'
$$;
create function test.text_of(p_collection text, p_id text) returns text language sql as $$
  select data ->> 'text' from public.records where collection = p_collection and id = p_id
$$;

\set ann '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a1"}'
\set ben '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000b1"}'
\set tablet '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a2"}'
insert into auth.users values
  ('00000000-0000-4000-8000-00000000000a', 'ann@example.com'),
  ('00000000-0000-4000-8000-00000000000b', 'ben@example.com');
insert into auth.sessions values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b');

\echo 'Signed out'
set role anon;
select test.refused('select * from public.records', '42501', 'anon cannot read the table');
select test.refused($$select public.pull_records(0)$$, '42501', 'anon cannot call pull_records');
select test.refused($$select public.push_records('[]')$$, '42501', 'anon cannot call push_records');
select test.refused($$select public.delete_my_records()$$, '42501', 'anon cannot call delete_my_records');
select test.refused($$select nextval('public.records_seq')$$, '42501', 'anon cannot use the sequence');
reset role;
set role service_role;
select test.refused('select * from public.records', '42501', 'the service role cannot read anyone''s records');
reset role;
set role authenticated;
select test.refused($$select public.push_records('[]')$$, 'CL002', 'a token with no person in it cannot write');
select test.refused($$select public.delete_my_records()$$, '42501', 'a token with no person in it cannot delete');

\echo 'Reading and writing your own'
select set_config('request.jwt.claims', :'ann', false) \g /dev/null
select test.ok(test.push(test.row('reflections', '2027-01-05', 1000, null, 'Ann wrote this')) = 'saved', 'a new record is saved');
select test.ok(test.text_of('reflections', '2027-01-05') = 'Ann wrote this', 'and can be read back');
select test.ok(public.pull_records(0) -> 'rows' -> 0 ->> 'id' = '2027-01-05', 'pull_records returns it');
select test.ok(not (public.pull_records(0) -> 'rows' -> 0 ? 'user_id'), 'without the account id');
select test.ok(jsonb_array_length(public.pull_records((public.pull_records(0) ->> 'cursor')::bigint) -> 'rows') = 0, 'and nothing after the last one');

\echo 'Other people'
select set_config('request.jwt.claims', :'ben', false) \g /dev/null
select test.ok((select count(*) from public.records) = 0, 'Ben sees none of Ann''s rows in the table');
select test.ok(jsonb_array_length(public.pull_records(0) -> 'rows') = 0, 'nor through pull_records');
select test.ok(test.push(test.row('reflections', '2027-01-05', 9000, 1000, 'Ben wrote this')) = 'saved', 'Ben can use the same record id');
select test.ok(public.delete_my_records() = 1, 'Ben deletes his own copy');
select set_config('request.jwt.claims', :'ann', false) \g /dev/null
select test.ok(test.text_of('reflections', '2027-01-05') = 'Ann wrote this', 'and Ann''s record is untouched');
select test.refused($$insert into public.records (user_id, collection, id, data, schema, updated_at) values ('00000000-0000-4000-8000-00000000000b', 'rooms', 'r', '{"id":"r"}', 1, 1)$$, '42501', 'nobody can insert into the table directly');
select test.refused($$update public.records set updated_at = 5$$, '42501', 'nobody can update the table directly');
select test.refused($$delete from public.records$$, '42501', 'nobody can delete from the table directly');
select test.refused($$truncate public.records$$, '42501', 'nobody can empty the table');

\echo 'A password somebody else set for her address'
select set_config('request.jwt.claims', (:'ann'::jsonb || '{"amr":[{"method":"password","timestamp":1}]}')::text, false) \g /dev/null
select test.ok((select count(*) from public.records) = 0, 'a sign-in with a password sees nothing in the table');
select test.ok(jsonb_array_length(public.pull_records(0) -> 'rows') = 0, 'nor through pull_records');
select test.refused($$select public.push_records(test.row('rooms', 'attic', 1))$$, 'CL002', 'and cannot write');
select test.refused($$select public.delete_my_records()$$, '42501', 'or delete');
select set_config('request.jwt.claims', (:'ann'::jsonb || '{"amr":["password"]}')::text, false) \g /dev/null
select test.ok((select count(*) from public.records) = 0, 'also when the token lists it the short way');
select set_config('request.jwt.claims', (:'ann'::jsonb || '{"amr":[{"method":"otp","timestamp":1}]}')::text, false) \g /dev/null
select test.ok(test.text_of('reflections', '2027-01-05') = 'Ann wrote this', 'a sign-in with a code sees her records');
select set_config('request.jwt.claims', :'ann', false) \g /dev/null

\echo 'Newer wins'
select test.ok(test.push(test.row('rooms', 'kitchen', 2000, null, 'first')) = 'saved', 'first write');
select test.ok(test.push(test.row('rooms', 'kitchen', 1500, 2000, 'older')) = 'kept', 'an older write loses');
select test.ok(test.push(test.row('rooms', 'kitchen', 2000, 2000, 'same time')) = 'kept', 'a write at the same time loses');
select test.ok(test.push(test.row('rooms', 'kitchen', 3000, 1000, 'unseen')) = 'kept', 'a newer write that never saw the stored one is held back');
select test.ok(test.push(test.row('rooms', 'kitchen', 3000, null, 'unseen')) = 'kept', 'also from a device that has seen nothing');
select test.ok(public.push_records(test.row('rooms', 'kitchen', 1500, 1500, 'older')) -> 'results' -> 0 -> 'data' ->> 'text' = 'first', 'the stored record comes back so the device can combine them');
select test.ok(test.push(test.row('rooms', 'kitchen', 3000, 2000, 'second')) = 'saved', 'a newer write that has seen it wins');
select test.ok(test.text_of('rooms', 'kitchen') = 'second', 'and is what is stored');

\echo 'Clocks that run ahead'
select test.ok((public.push_records(test.row('rooms', 'hall', 4102444800000)) -> 'results' -> 0 ->> 'updated_at')::bigint
  <= extract(epoch from clock_timestamp()) * 1000 + 300000, 'a write from the future is stored as nearly now');
select test.ok((
  select (public.push_records(test.row('rooms', 'hall', 4102444800001, updated_at)) -> 'results' -> 0 ->> 'updated_at')::bigint > updated_at
  from public.records where id = 'hall'), 'and the next edit still moves forward');

\echo 'Deleting'
select test.ok(test.push(test.gone('rooms', 'kitchen', 4000, 3000)) = 'saved', 'a deletion is saved');
select test.ok((select deleted and data is null from public.records where id = 'kitchen'), 'as an empty marker other devices can read');
select test.ok(test.push(test.row('rooms', 'kitchen', 3500, 4000, 'older')) = 'kept', 'an older edit does not bring it back');
select test.ok(test.push(test.row('rooms', 'kitchen', 5000, 4000, 'again')) = 'saved', 'a newer one does');

\echo 'Seeds'
select test.ok(test.push(test.row('ledger', 'jg:2027-01-05', 1000, null, '10')) = 'saved', 'a ledger entry is saved');
select test.ok(test.push(test.row('ledger', 'jg:2027-01-05', 9000, 1000, '99')) = 'kept', 'it cannot be changed');
select test.ok(test.push(test.gone('ledger', 'jg:2027-01-05', 9000, 1000)) = 'kept', 'it cannot be deleted');
select test.ok(test.push(test.gone('ledger', 'jg:2027-01-06', 9000, null)) = 'refused', 'nor marked deleted before it exists');
select test.ok(test.text_of('ledger', 'jg:2027-01-05') = '10' and (select count(*) from public.records where collection = 'ledger') = 1, 'the first entry stands, once');

\echo 'What is not taken'
select test.ok(test.push(test.row('settings', 'main', 1000)) = 'refused', 'settings stay on the device');
select test.ok(test.push(test.row('secrets', 'x', 1000)) = 'refused', 'unknown collections');
select test.ok(test.push(test.row('rooms', repeat('x', 201), 1000)) = 'refused', 'ids over 200 characters');
select test.ok(test.push(test.row('rooms', 'long', 1000, null, repeat('x', 65536))) = 'refused', 'records over 64 KB');
select test.ok(test.push('[{"collection":"rooms","id":"a","schema":1,"updated_at":1,"data":{"id":"b"}}]') = 'refused', 'a record under someone else''s id');
select test.ok(test.push('[{"collection":"rooms","id":"a","schema":1,"updated_at":1,"data":[1]}]') = 'refused', 'data that is not a record');
select test.ok(test.push('[{"collection":"rooms","id":"a","schema":1,"updated_at":1,"data":null}]') = 'refused', 'no data and not deleted');
select test.ok(public.push_records(test.row('secrets', 'x', 1) || test.row('rooms', 'bath', 1)) -> 'results' -> 1 ->> 'result' = 'saved', 'one bad record does not stop the good one after it');
select test.refused($$select public.push_records('{}')$$, '22023', 'something that is not a list');
select test.refused($$select public.push_records((select jsonb_agg(1) from generate_series(1, 501)))$$, '22023', 'more than 500 at once');
reset role;

\echo 'Limits'
select set_config('request.jwt.claims', :'ben', false) \g /dev/null
insert into public.records (user_id, collection, id, data, schema, updated_at)
  select '00000000-0000-4000-8000-00000000000b', 'memories', 'm' || n, jsonb_build_object('id', 'm' || n), 1, 1
  from generate_series(1, 19999) n;
set role authenticated;
select test.ok(test.push(test.row('memories', 'last', 1)) = 'saved', '20,000 records fit');
select test.refused($$select public.push_records(test.row('memories', 'one too many', 1))$$, 'CL001', 'the next one does not');
select test.ok(test.push(test.row('memories', 'last', 2, 1, 'edited')) = 'saved', 'a full account can still be edited');
select test.ok((select count(*) from public.records where id = 'one too many') = 0, 'and nothing of the refused push stays');
reset role;
delete from public.records where user_id = '00000000-0000-4000-8000-00000000000b';
insert into public.records (user_id, collection, id, data, schema, updated_at)
  select '00000000-0000-4000-8000-00000000000b', 'memories', 'm' || n, jsonb_build_object('id', 'm' || n, 'text',
    (select string_agg(md5(n || ':' || k), '') from generate_series(1, 1900) k)), 1, 1
  from generate_series(1, 360) n;
set role authenticated;
select test.refused($$select public.push_records(test.row('memories', 'big', 1))$$, 'CL001', 'nor more than 20 MB');

\echo 'Leaving'
select set_config('request.jwt.claims', :'tablet', false) \g /dev/null
select test.ok(test.push(test.row('rooms', 'attic', 1)) = 'saved', 'a second device can write');
reset role;
delete from auth.sessions where id = '00000000-0000-4000-8000-0000000000a2';
set role authenticated;
select test.refused($$select public.push_records(test.row('rooms', 'attic', 2, 1))$$, 'CL002', 'but not once it is signed out, though its token still works');
select test.refused($$select 1 from auth.sessions$$, '42501', 'nobody can look at the sign-ins');
select set_config('request.jwt.claims', :'ann', false) \g /dev/null
select test.ok(public.delete_my_records() > 0, 'delete_my_records deletes your copy');
select test.ok((select count(*) from public.records) = 0, 'all of it');
select test.ok(test.push(test.row('rooms', 'kitchen', 1)) = 'saved', 'and you can start again');
reset role;
delete from auth.users where email = 'ann@example.com';
select test.ok((select count(*) from public.records where user_id = '00000000-0000-4000-8000-00000000000a') = 0, 'deleting the account deletes its records');
set role authenticated;
select test.refused($$select public.push_records(test.row('rooms', 'kitchen', 1))$$, 'CL002', 'and a phone still signed in to it cannot write more');
reset role;
delete from auth.users;
drop schema test cascade;
