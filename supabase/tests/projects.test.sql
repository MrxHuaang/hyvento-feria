-- pgTAP: privileges, owner policy with email_confirmed_at, validator and triggers of public.projects.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(66);

-- ---------------------------------------------------------------- fixtures

create temp table doc_base as select '{
  "version": 1, "platform": "web", "name": "Mi proyecto",
  "palette": {"primario": "#2f7bff", "acento": "#c8a15a", "fondo": "#f4ebd9", "texto": "#16110b"},
  "font": "moderna", "radius": "suave",
  "screens": [{"id": "00000000-0000-4000-8000-000000000001", "name": "Inicio", "blocks": [
    {"id": "00000000-0000-4000-8000-000000000002", "type": "web.hero", "props": {"titulo": "Hola"}}
  ]}]
}'::jsonb as d;
grant select on doc_base to authenticated;

create function pg_temp.doc() returns jsonb language sql as $$ select d from doc_base $$;
create function pg_temp.ok(j jsonb) returns boolean language sql as $$ select private.project_doc_ok(j) $$;
-- n screens with one block each, or one screen with n blocks; ids are unique
create function pg_temp.screens(n int) returns jsonb language sql as $$
  select jsonb_set(pg_temp.doc(), '{screens}', (select jsonb_agg(jsonb_build_object(
    'id', gen_random_uuid(), 'name', 'P' || i, 'blocks', '[]'::jsonb)) from generate_series(1, n) i)) $$;
create function pg_temp.blocks(n int) returns jsonb language sql as $$
  select jsonb_set(pg_temp.doc(), '{screens,0,blocks}', coalesce((select jsonb_agg(jsonb_build_object(
    'id', gen_random_uuid(), 'type', 'web.texto', 'props', '{}'::jsonb)) from generate_series(1, n) i), '[]')) $$;
create function pg_temp.props(n int) returns jsonb language sql as $$
  select jsonb_set(pg_temp.doc(), '{screens,0,blocks,0,props}',
    (select jsonb_object_agg('k' || i, 'v') from generate_series(1, n) i)) $$;

-- Three users: A and B confirmed, C not confirmed.
insert into auth.users (id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'a@prueba.test', now(), '{}', '{}', now(), now()),
  ('22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'b@prueba.test', now(), '{}', '{}', now(), now()),
  ('33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'c@prueba.test', null,  '{}', '{}', now(), now());

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', null, true);
end $$;

-- ---------------------------------------------------------------- privileges

select table_privs_are('public', 'projects', 'anon', array[]::text[], 'anon has no privilege on projects');
select table_privs_are('public', 'projects', 'authenticated', array['SELECT', 'DELETE'], 'authenticated: table SELECT and DELETE only');
select column_privs_are('public', 'projects', 'content', 'authenticated', array['INSERT', 'SELECT', 'UPDATE'], 'content: insert and update');
select column_privs_are('public', 'projects', 'whatsapp_at', 'authenticated', array['SELECT', 'UPDATE'], 'whatsapp_at: update only');
select column_privs_are('public', 'projects', 'user_id', 'authenticated', array['SELECT'], 'user_id: read only');
select column_privs_are('public', 'projects', 'id', 'authenticated', array['SELECT'], 'id: read only');
select column_privs_are('public', 'projects', 'updated_at', 'authenticated', array['SELECT'], 'updated_at: read only');
select is((select count(*)::int from pg_policies where tablename = 'projects' and 'anon' = any(roles)), 0, 'no policy for anon');
select is((select relrowsecurity from pg_class where oid = 'public.projects'::regclass), true, 'RLS is on');
select ok(not has_function_privilege('anon', 'private.is_verified()', 'execute'), 'anon cannot execute is_verified');
select ok(has_function_privilege('authenticated', 'private.is_verified()', 'execute'), 'authenticated can execute is_verified');
select is((select count(*)::int from information_schema.tables
            where table_schema in ('public', 'private') and table_name ilike '%proof%'), 0, 'no email proof table');

-- ---------------------------------------------------------------- owner

select pg_temp.login('11111111-1111-4111-8111-111111111111');
select lives_ok($$ insert into projects (content) values (pg_temp.doc()) $$, 'A inserts');
select is((select count(*)::int from projects), 1, 'A reads her project');
select lives_ok($$ update projects set content = jsonb_set(content, '{name}', '"Otro"') $$, 'A updates');
select is((select name from projects), 'Otro', 'the generated name follows content');
select throws_ok($$ insert into projects (id, content) values (gen_random_uuid(), pg_temp.doc()) $$, '42501', null, 'inserting id is denied');
select throws_ok($$ insert into projects (user_id, content) values ('22222222-2222-4222-8222-222222222222', pg_temp.doc()) $$, '42501', null, 'inserting user_id is denied');
select throws_ok($$ update projects set user_id = '22222222-2222-4222-8222-222222222222' $$, '42501', null, 'updating user_id is denied');
select throws_ok($$ update projects set updated_at = now() - interval '1 day' $$, '42501', null, 'updating updated_at is denied');

select pg_temp.login('22222222-2222-4222-8222-222222222222');
select is((select count(*)::int from projects), 0, 'B does not see A''s rows');
select is_empty($$ update projects set content = pg_temp.doc() returning id $$, 'B cannot update A''s rows');
select is_empty($$ delete from projects returning id $$, 'B cannot delete A''s rows');
select lives_ok($$ insert into projects (content) values (pg_temp.doc()) $$, 'B inserts his own');

select pg_temp.login('11111111-1111-4111-8111-111111111111');
select is((select count(*)::int from projects), 1, 'A still sees only her row');
with d as (delete from projects returning id) select is((select count(*)::int from d), 1, 'A deletes her row');

-- ---------------------------------------------------------------- verification

select pg_temp.login('33333333-3333-4333-8333-333333333333');
select throws_ok($$ insert into projects (content) values (pg_temp.doc()) $$, '42501', null, 'unconfirmed C cannot insert');
select pg_temp.logout();
update auth.users set email_confirmed_at = now() where id = '33333333-3333-4333-8333-333333333333';
select pg_temp.login('33333333-3333-4333-8333-333333333333');
select lives_ok($$ insert into projects (content) values (pg_temp.doc()) $$, 'once confirmed C inserts');
select is((select count(*)::int from projects), 1, 'once confirmed C reads');
select pg_temp.logout();
update auth.users set email_confirmed_at = null where id = '33333333-3333-4333-8333-333333333333';
select pg_temp.login('33333333-3333-4333-8333-333333333333');
select is((select count(*)::int from projects), 0, 'unconfirmed again: C no longer reads, same JWT');
select throws_ok($$ insert into projects (content) values (pg_temp.doc()) $$, '42501', null, 'unconfirmed again: C no longer writes');
select pg_temp.logout();

-- ---------------------------------------------------------------- validator

select ok(pg_temp.ok(pg_temp.doc()), 'minimal document');
select ok(pg_temp.ok(pg_temp.screens(8)), '8 screens');
select ok(pg_temp.ok(pg_temp.blocks(40)), '40 blocks');
select ok(pg_temp.ok(jsonb_set(pg_temp.doc(), '{name}', to_jsonb(repeat('😀', 80)))), 'name of 80 emojis');
select ok(pg_temp.ok(jsonb_set(pg_temp.doc(), '{screens,0,blocks,0,type}', '"retirado.cosa"')), 'retired block type');
select ok(not pg_temp.ok(pg_temp.doc() - 'name'), 'missing name');
select ok(not pg_temp.ok(pg_temp.doc() - 'screens'), 'missing screens');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{platform}', 'null')), 'null platform');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{palette}', 'null')), 'null palette');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{name}', '12')), 'numeric name');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{version}', '2')), 'version 2');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{version}', '"1"')), 'version "1"');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{platform}', '"tv"')), 'unknown platform');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{palette,primario}', '"#FFFFFF"')), 'uppercase hex');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{name}', '"   "')), 'blank name');
select ok(not pg_temp.ok(pg_temp.screens(9)), '9 screens');
select ok(not pg_temp.ok(pg_temp.blocks(41)), '41 blocks');
select ok(not pg_temp.ok(pg_temp.props(25)), '25 prop keys');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{screens,0,blocks,0,props,titulo}', to_jsonb(repeat('a', 601)))), 'value of 601');
select ok(not pg_temp.ok(jsonb_set(jsonb_set(pg_temp.doc(), '{screens,0,blocks,0,type}', '"comun.personalizado"'),
  '{screens,0,blocks,0,props,titulo}', to_jsonb(repeat('a', 81)))), 'custom title of 81');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{screens,0,blocks}',
  (pg_temp.doc() #> '{screens,0,blocks}') || (pg_temp.doc() #> '{screens,0,blocks}'))), 'repeated block ids');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{screens}',
  (pg_temp.doc() -> 'screens') || jsonb_set(pg_temp.doc() #> '{screens,0}', '{blocks}', '[]'))), 'repeated screen ids');
select ok(not pg_temp.ok(pg_temp.doc() || '{"extra": 1}'), 'extra key');
select ok(not pg_temp.ok(jsonb_set(pg_temp.doc(), '{name}', to_jsonb(repeat('a', 200001)))), 'document over 200 000 bytes');

select pg_temp.login('11111111-1111-4111-8111-111111111111');
select throws_ok($$ insert into projects (content) values (jsonb_set(pg_temp.doc(), '{screens}', '"x"')) $$, '23514', null, 'screens not an array: CHECK violation');
select throws_ok($$ insert into projects (content) values (jsonb_set(pg_temp.doc(), '{screens,0,blocks}', '{}')) $$, '23514', null, 'blocks not an array: CHECK violation');
select throws_ok($$ insert into projects (content) values (pg_temp.doc() - 'name') $$, '23514', null, 'missing name: 23514, not 23502');
select throws_ok($$ insert into projects (content) values (null) $$, '23502', null, 'null document: 23502');

-- ---------------------------------------------------------------- triggers

select lives_ok($$ insert into projects (content) select pg_temp.doc() from generate_series(1, 20) $$, 'A fills her 20 projects');
select throws_ok($$ insert into projects (content) values (pg_temp.doc()) $$, 'P0020', null, 'project 21 is rejected with the quota code');

create temp table seen as select id, updated_at from projects limit 1;
select lives_ok($$ update projects set whatsapp_at = '2000-01-01' where id = (select id from seen) $$, 'A marks WhatsApp');
select is((select updated_at from projects where id = (select id from seen)), (select updated_at from seen), 'whatsapp_at alone keeps updated_at');
select ok((select whatsapp_at > '2020-01-01' from projects where id = (select id from seen)), 'whatsapp_at is now(), not the client value');
select lives_ok($$ update projects set content = jsonb_set(content, '{name}', '"Nuevo"') where id = (select id from seen) $$, 'A updates content');
select ok((select updated_at >= (select updated_at from seen) from projects where id = (select id from seen)), 'updated_at moves with content');

select * from finish();
rollback;
