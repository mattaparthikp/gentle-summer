-- Only authenticated calls to the functions below can access these tables.
create schema gs_private;
revoke all on schema gs_private from public, anon, authenticated;
create table gs_private.notebooks (
  owner_id uuid primary key references auth.users on delete cascade,
  revision bigint not null default 1,
  body jsonb not null check (jsonb_typeof(body)='object' and octet_length(body::text)<=24000000),
  modified timestamptz not null default now()
);
create table gs_private.itineraries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  revision bigint not null default 1,
  body jsonb not null check (jsonb_typeof(body)='object' and octet_length(body::text)<=256000
    and body ?& array['name','stops'] and jsonb_typeof(body->'stops')='array' and jsonb_typeof(body->'name')='string'),
  modified timestamptz not null default now()
);
create index gs_owned on gs_private.itineraries(owner_id);
create table gs_private.grants (
  itinerary uuid references gs_private.itineraries on delete cascade,
  recipient text not null check(length(recipient)<=254 and position('@' in recipient)>1),
  permission text not null check(permission in ('viewer','editor')),
  primary key(itinerary,recipient)
);
create index gs_received on gs_private.grants(recipient);
alter table gs_private.notebooks enable row level security;
alter table gs_private.itineraries enable row level security;
alter table gs_private.grants enable row level security;

-- Compare revisions on every write. A stale device must resolve its copy explicitly.
create function gs_private.gs_notebook(expected bigint default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result jsonb;
begin
  if me is null or not exists(select 1 from auth.users where id=me and email_confirmed_at is not null)
    then raise insufficient_privilege; end if;
  if payload is null then
    select jsonb_build_object('revision',revision,'modified',modified,
      'body',case when revision is distinct from expected then body end)
      into result from gs_private.notebooks where owner_id=me;
    return coalesce(result,'{"revision":0}'::jsonb);
  end if;
  if expected=0 then
    insert into gs_private.notebooks(owner_id,body) values(me,payload)
      on conflict do nothing returning jsonb_build_object('revision',revision,'modified',modified) into result;
  else
    update gs_private.notebooks set body=payload,revision=revision+1,modified=now()
      where owner_id=me and revision=expected
      returning jsonb_build_object('revision',revision,'modified',modified) into result;
  end if;
  return coalesce(result,'{"conflict":true}'::jsonb);
end $$;

-- A verified address controls access to an independent, limited itinerary.
-- Check the current address in Auth, never a profile field supplied by the client.
create function gs_private.gs_trips(action text, trip uuid default null, expected bigint default null,
  payload jsonb default null, recipient_email text default null, access_level text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); mail text; result jsonb; owns boolean; allowed text;
begin
  if me is null or not exists(select 1 from auth.users where id=me and email_confirmed_at is not null)
    then raise insufficient_privilege; end if;
  select lower(email) into mail from auth.users where id=me and email_confirmed_at is not null;
  if action='list' then
    select jsonb_agg(jsonb_build_object('id',i.id,'name',i.body->>'name','role',
      case when i.owner_id=me then 'owner' else g.permission end) order by i.modified desc)
    into result from gs_private.itineraries i left join gs_private.grants g
      on g.itinerary=i.id and g.recipient=mail where i.owner_id=me or g.permission is not null;
    return coalesce(result,'[]'::jsonb);
  end if;
  if action='create' then
    insert into gs_private.itineraries(owner_id,body) values(me,payload) returning id into trip;
    action:='open';
  end if;
  select owner_id=me into owns from gs_private.itineraries where id=trip for update;
  if owns then allowed:='owner';
  else select permission into allowed from gs_private.grants where itinerary=trip and recipient=mail; end if;
  if allowed is null then raise insufficient_privilege; end if;
  if action='edit' and allowed in ('editor','owner') then
    update gs_private.itineraries set body=payload,revision=revision+1,modified=now()
      where id=trip and revision=expected;
    if not found then return '{"conflict":true}'::jsonb; end if;
  elsif action='invite' and owns then
    insert into gs_private.grants values(trip,lower(trim(recipient_email)),access_level)
      on conflict(itinerary,recipient) do update set permission=excluded.permission;
  elsif action='revoke' and owns then
    delete from gs_private.grants where itinerary=trip and recipient=lower(trim(recipient_email));
  elsif action='delete' and owns then
    delete from gs_private.itineraries where id=trip;
    return '{}'::jsonb;
  elsif action is distinct from 'open' then raise insufficient_privilege;
  end if;
  select jsonb_build_object('id',id,'body',body,'revision',revision,'role',allowed,
    'members',case when owns then (select jsonb_object_agg(recipient,permission)
      from gs_private.grants where itinerary=trip) end)
    into result from gs_private.itineraries where id=trip;
  return result;
end $$;
revoke all on function gs_private.gs_notebook(bigint,jsonb), gs_private.gs_trips(text,uuid,bigint,jsonb,text,text) from public,anon,authenticated;
grant execute on function gs_private.gs_notebook(bigint,jsonb), gs_private.gs_trips(text,uuid,bigint,jsonb,text,text) to authenticated;

-- Only invoker wrappers are exposed through PostgREST.
grant usage on schema gs_private to authenticated;
create function public.gs_notebook(expected bigint default null, payload jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$
  select gs_private.gs_notebook(expected,payload)
$$;
create function public.gs_trips(action text, trip uuid default null, expected bigint default null,
  payload jsonb default null, recipient_email text default null, access_level text default null)
returns jsonb language sql security invoker set search_path='' as $$
  select gs_private.gs_trips(action,trip,expected,payload,recipient_email,access_level)
$$;
revoke all on function public.gs_notebook(bigint,jsonb), public.gs_trips(text,uuid,bigint,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.gs_notebook(bigint,jsonb), public.gs_trips(text,uuid,bigint,jsonb,text,text) to authenticated;
