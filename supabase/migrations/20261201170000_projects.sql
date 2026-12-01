-- Projects: one jsonb document per project, owned by a verified user.
-- Three independent barriers on every row: column privileges, the owner policy (with a fresh
-- email_confirmed_at check) and the document validator. See plan.md §5.2, §7.3 and §8.1.

-- New hosted Supabase projects no longer grant the Data API anything by default; do the same
-- locally so tests never pass on borrowed privileges.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create extension if not exists pg_jsonschema with schema extensions;

-- ---------------------------------------------------------------- validator

-- plpgsql, not sql: the steps run in this order. Arrays are only expanded once the shape passed
-- the schema (in a SQL AND the evaluation order is not guaranteed).
create function private.project_doc_ok(doc jsonb) returns boolean
  language plpgsql immutable set search_path = ''
as $fn$
begin
  if doc is null then return null; end if;  -- content is NOT NULL: a null document fails with 23502
  if octet_length(doc::text) > 200000 then return false; end if;
  if not extensions.jsonb_matches_schema($schema${
    "type": "object",
    "additionalProperties": false,
    "required": ["version", "platform", "name", "palette", "font", "radius", "screens"],
    "properties": {
      "version": { "type": "integer", "const": 1 },
      "platform": { "type": "string", "enum": ["web", "escritorio", "movil"] },
      "name": { "type": "string", "minLength": 1, "maxLength": 80, "pattern": "\\S" },
      "palette": {
        "type": "object",
        "additionalProperties": false,
        "required": ["primario", "acento", "fondo", "texto"],
        "properties": {
          "primario": { "$ref": "#/$defs/hex" },
          "acento": { "$ref": "#/$defs/hex" },
          "fondo": { "$ref": "#/$defs/hex" },
          "texto": { "$ref": "#/$defs/hex" }
        }
      },
      "font": { "type": "string", "enum": ["moderna", "clasica", "elegante", "editorial", "cartel", "impacto", "amable", "tecnica", "amano", "audaz"] },
      "radius": { "type": "string", "enum": ["recto", "suave", "pildora"] },
      "screens": {
        "type": "array",
        "minItems": 1,
        "maxItems": 8,
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": ["id", "name", "blocks"],
          "properties": {
            "id": { "$ref": "#/$defs/uuid" },
            "name": { "type": "string", "minLength": 1, "maxLength": 40 },
            "blocks": { "type": "array", "maxItems": 40, "items": { "$ref": "#/$defs/block" } }
          }
        }
      }
    },
    "$defs": {
      "hex": { "type": "string", "pattern": "^#[0-9a-f]{6}$" },
      "uuid": { "type": "string", "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
      "block": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "type", "props"],
        "properties": {
          "id": { "$ref": "#/$defs/uuid" },
          "type": { "type": "string", "pattern": "^[a-z]+\\.[a-z0-9-]{1,40}$" },
          "hidden": { "type": "boolean" },
          "props": {
            "type": "object",
            "maxProperties": 24,
            "propertyNames": { "pattern": "^[a-z][a-zA-Z0-9]{0,31}$" },
            "additionalProperties": { "type": "string", "maxLength": 600 }
          }
        },
        "if": { "properties": { "type": { "const": "comun.personalizado" } } },
        "then": {
          "properties": {
            "props": {
              "properties": {
                "titulo": { "type": "string", "maxLength": 80 },
                "descripcion": { "type": "string", "maxLength": 600 }
              }
            }
          }
        }
      }
    }
  }$schema$::json, doc) then
    return false;
  end if;
  return (select count(*) = count(distinct s ->> 'id') from jsonb_array_elements(doc -> 'screens') s)
     and (select count(*) = count(distinct b ->> 'id')
            from jsonb_array_elements(doc -> 'screens') s, jsonb_array_elements(s -> 'blocks') b);
end $fn$;

-- ---------------------------------------------------------------- verification

-- Read from auth.users on every query, never from the JWT: unconfirming an account cuts its access
-- on the next query. Valid only while "Confirm email" is on (plan.md §7.3).
create function private.is_verified() returns boolean
  language sql stable security definer set search_path = ''
as $fn$
  select exists (
    select 1 from auth.users u
     where u.id = (select auth.uid()) and u.email_confirmed_at is not null)
$fn$;

-- ---------------------------------------------------------------- table

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content     jsonb not null,
  -- No NOT NULL here: the schema in content_valid owns that rule, so a document without a name
  -- fails with 23514 (check) and not with 23502 (plan.md §16.1).
  name        text generated always as (content ->> 'name') stored,
  platform    text generated always as (content ->> 'platform') stored,
  whatsapp_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint content_valid check (private.project_doc_ok(content))
);
create index projects_user_updated on public.projects (user_id, updated_at desc);

-- updated_at moves only when content really changes; whatsapp_at is stamped by the server.
create function private.projects_touch() returns trigger
  language plpgsql set search_path = ''
as $fn$
begin
  if new.content is distinct from old.content then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  if new.whatsapp_at is distinct from old.whatsapp_at then
    new.whatsapp_at := now();
  end if;
  return new;
end $fn$;

create trigger projects_touch before update on public.projects
  for each row execute function private.projects_touch();

-- At most 20 projects per user. The advisory lock serialises concurrent inserts of one user so two
-- simultaneous inserts with one free slot cannot both pass.
create function private.projects_quota() returns trigger
  language plpgsql security definer set search_path = ''
as $fn$
begin
  perform pg_advisory_xact_lock(hashtextextended('projects_quota:' || new.user_id::text, 0));
  if (select count(*) from public.projects where user_id = new.user_id) >= 20 then
    raise exception 'project quota reached' using errcode = 'P0020', hint = 'cupo';
  end if;
  return new;
end $fn$;

create trigger projects_quota before insert on public.projects
  for each row execute function private.projects_quota();

-- ---------------------------------------------------------------- privileges and RLS

revoke all on public.projects from public, anon, authenticated;
grant select, delete on public.projects to authenticated;
grant insert (content) on public.projects to authenticated;
grant update (content, whatsapp_at) on public.projects to authenticated;

alter table public.projects enable row level security;

create policy projects_owner on public.projects for all to authenticated
  using      (user_id = (select auth.uid()) and (select private.is_verified()))
  with check (user_id = (select auth.uid()) and (select private.is_verified()));

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_verified() to authenticated;
grant execute on function private.project_doc_ok(jsonb) to authenticated;
