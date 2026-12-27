-- Apply once after notebooks.sql. Never expose the seats schema via PostgREST.
begin;
create schema seats;
revoke all on schema seats from public;
grant usage on schema seats to anon, authenticated, service_role;

create table seats.offers (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid references auth.users on delete cascade,
 reddit_id text unique check(reddit_id ~ '^t[13]_[a-z0-9]{1,15}$'),
 permalink text check(permalink ~ '^/r/[A-Za-z0-9_]+/comments/[a-z0-9]+/[A-Za-z0-9_-]*/([a-z0-9]+/?)?$'),
 handle text not null check(handle ~ '^[A-Za-z0-9_-]{3,20}$'),
 city text not null check(city in ('hyderabad','bengaluru')),
 movie text not null check(length(movie) between 1 and 80),
 theatre text not null check(length(theatre) between 1 and 100),
 language text not null default '' check(length(language)<=24),
 format text not null default '' check(length(format)<=16),
 show_at timestamptz not null,
 quantity integer not null check(quantity between 1 and 20),
 price integer check(price between 0 and 50000),
 original integer check(original between 0 and 50000),
 posted timestamptz not null default now(),
 checked timestamptz not null default now(),
 status text not null default 'open' check(status in ('open','sold','removed','review')),
 check((owner_id is null and reddit_id is not null and permalink is not null)
   or (owner_id is not null and reddit_id is null and permalink is null and original is not null and price is not null)),
 check(price<=original),
 check(concat_ws(' ',movie,theatre,language,format) !~* 'https?[:/]|www\.|@|[0-9]{9}|[[:cntrl:]]')
);
create index seats_city_show on seats.offers(city,show_at);
create index seats_owner on seats.offers(owner_id,posted);
create table seats.reports(
 offer uuid references seats.offers on delete cascade,
 reporter uuid references auth.users on delete cascade,
 reason text not null check(reason in ('sold','misleading','unsafe')),
 reported timestamptz default now(),primary key(offer,reporter)
);
alter table seats.offers enable row level security;
alter table seats.reports enable row level security;
revoke all on all tables in schema seats from public,anon,authenticated;

create function seats.board(action text,city_key text,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result jsonb; item uuid; starts timestamptz;
begin
 if city_key is null or city_key not in ('hyderabad','bengaluru') then raise invalid_parameter_value; end if;
 if action='browse' then
   select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'mine',coalesce(owner_id=me,false),'source',case when reddit_id is null then 'Community' else 'Reddit' end,
    'path',permalink,'handle',handle,'movie',movie,'theatre',theatre,'language',language,'format',format,
    'show',show_at,'qty',quantity,'price',price,'original',original,'posted',posted,'checked',checked
   ) order by show_at,posted desc),'[]'::jsonb) into result from seats.offers
   where city=city_key and show_at>now() and status='open'
    and (reddit_id is null or (checked>now()-interval '20 minutes' and posted>now()-interval '96 hours'));
   return result;
 end if;
 if me is null or not exists(select from auth.users where id=me and email_confirmed_at is not null)
 then raise insufficient_privilege; end if;
 if action='publish' then
   if octet_length(payload::text)>2000 or payload->>'price' !~ '^\d+$' or payload->>'original' !~ '^\d+$'
     or payload->>'show' !~ '^\d{4}-\d\d-\d\dT\d\d:\d\d$' then raise invalid_parameter_value; end if;
   starts:=(payload->>'show')::timestamp at time zone 'Asia/Kolkata';
   if starts<=now() or starts>now()+interval '31 days' then return '{"error":"Choose a future show within 31 days."}'; end if;
   perform pg_advisory_xact_lock(hashtext(me::text));
   if (select count(*) from seats.offers where owner_id=me and posted>now()-interval '24 hours')>=5
   then return '{"error":"You can list five offers in 24 hours."}'; end if;
   if exists(select from seats.offers where owner_id=me and show_at=starts and status='open')
   then return '{"error":"You already listed seats for this showtime."}'; end if;
   insert into seats.offers(owner_id,city,movie,theatre,language,format,handle,show_at,quantity,price,original)
    values(me,city_key,trim(payload->>'movie'),trim(payload->>'theatre'),trim(payload->>'language'),
    trim(payload->>'format'),trim(payload->>'handle'),starts,(payload->>'qty')::integer,
    (payload->>'price')::integer,(payload->>'original')::integer) returning id into item;
   return jsonb_build_object('id',item);
 end if;
 item:=(payload->>'id')::uuid;
 if action in ('sold','removed') then
   update seats.offers set status=action where id=item and owner_id=me and city=city_key and status='open';
   if not found then raise insufficient_privilege; end if;
 elsif action='report' then
   perform 1 from seats.offers where id=item and city=city_key and owner_id is distinct from me and status='open' for update;
   if not found then raise insufficient_privilege; end if;
   insert into seats.reports(offer,reporter,reason) values(item,me,payload->>'reason') on conflict do nothing;
   if (select count(*) from seats.reports where offer=item)>=2 then
    update seats.offers set status='review' where id=item;
   end if;
 else raise invalid_parameter_value;
 end if;
 return '{}'::jsonb;
end $$;
create function public.gs_seats(action text,city_key text,payload jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select seats.board(action,city_key,payload)
$$;
revoke all on function seats.board(text,text,jsonb),public.gs_seats(text,text,jsonb) from public;
grant execute on function seats.board(text,text,jsonb),public.gs_seats(text,text,jsonb) to anon,authenticated;

-- Atomic authoritative snapshot. A refresh cannot reset moderation.
create function seats.refresh(items jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if jsonb_typeof(items) is distinct from 'array' then raise invalid_parameter_value; end if;
 delete from seats.offers where reddit_id is not null and
   (posted<=now()-interval '96 hours' or show_at<=now() or not exists(select from jsonb_array_elements(items) x where x->>'key'=reddit_id));
 insert into seats.offers(reddit_id,permalink,city,movie,theatre,language,format,handle,show_at,quantity,price,original,posted)
 select key,path,city,movie,theatre,language,format,handle,"show",qty,price,original,posted
 from jsonb_to_recordset(items) as r(key text,path text,city text,movie text,theatre text,language text,format text,
  handle text,"show" timestamptz,qty integer,price integer,original integer,posted timestamptz)
 where posted between now()-interval '96 hours' and now() and "show">now()
 on conflict(reddit_id) do update set checked=now(),movie=excluded.movie,theatre=excluded.theatre,
 language=excluded.language,format=excluded.format,quantity=excluded.quantity,price=excluded.price,
 original=excluded.original,city=excluded.city,show_at=excluded.show_at,handle=excluded.handle,permalink=excluded.permalink;
end $$;
create function public.gs_seats_refresh(items jsonb) returns void language sql security invoker set search_path='' as $$
 select seats.refresh(items)
$$;
revoke all on function seats.refresh(jsonb),public.gs_seats_refresh(jsonb) from public,anon,authenticated;
grant execute on function seats.refresh(jsonb),public.gs_seats_refresh(jsonb) to service_role;
commit;
