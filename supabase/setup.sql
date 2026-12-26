-- Manisha Printers: database setup for Supabase.
--
-- Before you run this: Authentication > Users > Add user > Create new user (the owner's email and a
-- password, with "Auto Confirm User" ticked). This script makes that one user the shop owner.
--
-- Then: SQL Editor > New query > paste this whole file > Run. It is safe to run again.
-- It never deletes products, orders or enquiries.

begin;

-- ---------- The owner ----------
create table if not exists public.owners (user_id uuid primary key references auth.users (id) on delete cascade);
alter table public.owners enable row level security;
revoke all on public.owners from anon, authenticated;

do $$
declare n int;
begin
  if exists (select 1 from public.owners) then return; end if;
  select count(*) into n from auth.users;
  if n = 0 then raise exception 'Create the owner login first: Authentication > Users > Add user. Then run this again.'; end if;
  if n > 1 then raise exception 'There are % users. Keep only the owner under Authentication > Users, then run this again.', n; end if;
  insert into public.owners select id from auth.users;
end $$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.owners where user_id = (select auth.uid())) $$;
revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to anon, authenticated;

-- ---------- Shop content: everyone reads what is showing, only the owner reads the rest and writes ----------
create table if not exists public.products (
  id text primary key, pos int not null default 0, data jsonb not null,
  visible boolean generated always as ((data ->> 'on') is distinct from 'false') stored);
create table if not exists public.categories (like public.products including all);
create table if not exists public.offers (like public.products including all);
create table if not exists public.pages (like public.products including all);
-- 'settings' and 'home' are public. 'private' holds what customers must never see.
create table if not exists public.shop (
  name text primary key, data jsonb not null,
  visible boolean generated always as (name <> 'private') stored);

do $$
declare t text;
begin
  foreach t in array array['products', 'categories', 'offers', 'pages', 'shop'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "read what is showing" on public.%I', t);
    execute format('create policy "read what is showing" on public.%I for select to anon, authenticated using (visible or (select public.is_owner()))', t);
    execute format('drop policy if exists "owner writes" on public.%I', t);
    execute format('create policy "owner writes" on public.%I for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()))', t);
  end loop;
end $$;

-- The whole shop in one request. The read rules above still apply to whoever asks.
create or replace function public.load_shop() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'owner', public.is_owner(),
    'shop', (select coalesce(jsonb_object_agg(name, data), '{}') from public.shop),
    'products', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'pos', pos, 'data', data) order by pos, id), '[]') from public.products),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'pos', pos, 'data', data) order by pos, id), '[]') from public.categories),
    'offers', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'pos', pos, 'data', data) order by pos, id), '[]') from public.offers),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'pos', pos, 'data', data) order by pos, id), '[]') from public.pages))
$$;

-- Saves only the rows that changed. put: [{id, pos, data}], or [{id, pos}] when only the order changed.
create or replace function public.save_list(list text, put jsonb, gone text[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not_owner'; end if;
  if list not in ('products', 'categories', 'offers', 'pages') then raise exception 'unknown list'; end if;
  execute format('delete from public.%I where id = any ($1)', list) using gone;
  execute format('insert into public.%I (id, pos, data) select x ->> ''id'', (x ->> ''pos'')::int, x -> ''data'' from jsonb_array_elements($1) x where x ? ''data''
                  on conflict (id) do update set pos = excluded.pos, data = excluded.data', list) using put;
  execute format('update public.%I t set pos = (x ->> ''pos'')::int from jsonb_array_elements($1) x where t.id = x ->> ''id'' and not x ? ''data''', list) using put;
end $$;

-- ---------- Orders and enquiries: customers send them, only the owner reads them ----------
create table if not exists public.orders (
  id text primary key, key uuid not null default gen_random_uuid(), at timestamptz not null default now(), status text not null default 'New',
  name text not null, phone text not null, email text not null default '', how text not null, address text not null default '', note text not null default '',
  items jsonb not null, sub numeric not null, off numeric not null default 0, code text not null default '', fee numeric not null default 0, total numeric not null,
  pay jsonb not null default '{"state": "due", "ref": "", "shot": ""}');
create index if not exists orders_at on public.orders (at desc);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(), status text not null default 'New',
  kind text not null check (length(kind) between 1 and 40), name text not null default '' check (length(name) <= 120), phone text not null default '' check (length(phone) <= 30),
  email text not null default '' check (length(email) <= 200),
  fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array' and pg_column_size(fields) < 20000),
  files jsonb not null default '[]' check (jsonb_typeof(files) = 'array' and pg_column_size(files) < 4000));
create index if not exists enquiries_at on public.enquiries (at desc);

alter table public.orders enable row level security;
alter table public.enquiries enable row level security;
revoke all on public.orders, public.enquiries from anon, authenticated;
grant select, insert, update, delete on public.orders, public.enquiries to authenticated;
grant insert (kind, name, phone, email, fields, files) on public.enquiries to anon; -- not the date or the status
drop policy if exists "owner only" on public.orders;
create policy "owner only" on public.orders for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "owner only" on public.enquiries;
create policy "owner only" on public.enquiries for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "anyone may send" on public.enquiries;
create policy "anyone may send" on public.enquiries for insert to anon with check (true);

-- A limit on how many orders and enquiries one connection can send in an hour.
create table if not exists public.hits (who text not null, at timestamptz not null default now());
create index if not exists hits_who on public.hits (who, at);
alter table public.hits enable row level security;
revoke all on public.hits from anon, authenticated;

create or replace function public.slow_down() returns void
language plpgsql security definer set search_path = '' as $$
declare h jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
        w text := md5(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), ''));
begin
  if public.is_owner() then return; end if;
  delete from public.hits where at < now() - interval '1 hour';
  if (select count(*) from public.hits where who = w) >= 40 or (select count(*) from public.hits) >= 600 then raise exception 'too_many'; end if;
  insert into public.hits (who) values (w);
end $$;
revoke all on function public.slow_down() from public, anon, authenticated;

create or replace function public.enquiry_limit() returns trigger
language plpgsql security definer set search_path = '' as $$ begin perform public.slow_down(); return new; end $$;
revoke all on function public.enquiry_limit() from public, anon, authenticated;
drop trigger if exists enquiry_limit on public.enquiries;
create trigger enquiry_limit before insert on public.enquiries for each row execute function public.enquiry_limit();

-- Attached files as [{name, path}], keeping only paths that our own upload makes.
create or replace function public.clean_files(f jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', left(x ->> 'name', 120), 'path', case when x ->> 'path' ~ '^[0-9a-f-]{36}\.[a-z0-9]{2,5}$' then x ->> 'path' else '' end)), '[]')
  from (select x from jsonb_array_elements(case when jsonb_typeof(f) = 'array' then f else '[]' end) x limit 3) y
$$;
revoke all on function public.clean_files(jsonb) from public, anon, authenticated;

-- What a customer may see of an order.
create or replace function public.order_view(o public.orders) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(o) - 'at' || jsonb_build_object('at', (extract(epoch from o.at) * 1000)::bigint)
$$;
revoke all on function public.order_view(public.orders) from public, anon, authenticated;

-- Places an order. Every price is worked out here from the saved products, never taken from the browser.
-- o: {name, phone, email, how, address, note, code, total, items: [{pid, sel: {opt, qty, w, h}, colour, answers, files}]}
-- The sums must stay the same as priceOf(), discount() and ship() in js/shop.js.
create or replace function public.place_order(o jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  st jsonb := (select data from public.shop where name = 'settings');
  day text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD');
  it jsonb; p jsonb; opt jsonb; v jsonb; q jsonb; f jsonb; sel jsonb; lines jsonb; items jsonb := '[]';
  i int; n int; unit float8; each float8; w float8; h float8; t float8; sub float8 := 0; base float8 := 0; cut float8 := 0; fee float8 := 0;
  want text := lower(trim(coalesce(o ->> 'code', ''))); used text := ''; d jsonb; new_id text; r public.orders;
begin
  if st is null then raise exception 'not_ready'; end if;
  if coalesce(length(trim(o ->> 'name')), 0) not between 1 and 120 or length(regexp_replace(coalesce(o ->> 'phone', ''), '\D', '', 'g')) not between 10 and 13
    or length(o ->> 'phone') > 30 or coalesce(length(o ->> 'email'), 0) > 200 or coalesce(length(o ->> 'address'), 0) > 600 or coalesce(length(o ->> 'note'), 0) > 1000
    or coalesce(o ->> 'how', '') not in ('pickup', 'delivery') or (o ->> 'how' = 'delivery' and coalesce(length(trim(o ->> 'address')), 0) < 10)
    or jsonb_typeof(o -> 'items') is distinct from 'array' or jsonb_array_length(o -> 'items') not between 1 and 40 then raise exception 'bad_order'; end if;
  perform public.slow_down();
  select data into d from public.offers where visible and want <> '' and lower(data ->> 'code') = want
    and coalesce(data ->> 'from', '') <= day and (coalesce(data ->> 'to', '') = '' or data ->> 'to' >= day) order by pos limit 1;

  for it in select * from jsonb_array_elements(o -> 'items') loop
    select x.data into p from public.products x join public.categories c on c.id = x.data ->> 'cat' where x.id = it ->> 'pid' and x.visible and c.visible;
    if p is null or not coalesce((p ->> 'price')::float8 > 0, false) then raise exception 'price_changed'; end if;
    sel := coalesce(it -> 'sel', '{}'); lines := '[]'; unit := (p ->> 'price')::float8; i := 0;
    if p ->> 'unit' = 'sqft' then
      w := coalesce((sel ->> 'w')::float8, 0); h := coalesce((sel ->> 'h')::float8, 0);
      if not (w > 0 and w <= 200 and h > 0 and h <= 200) then raise exception 'bad_order'; end if;
      lines := lines || to_jsonb(w || ' × ' || h || ' ft');
    end if;
    for opt in select * from jsonb_array_elements(coalesce(p -> 'options', '[]')) loop
      n := jsonb_array_length(opt -> 'values');
      if n > 0 then
        v := opt -> 'values' -> least(greatest(coalesce((sel -> 'opt' ->> i)::int, 0), 0), n - 1);
        unit := unit + coalesce((v ->> 'p')::float8, 0); lines := lines || to_jsonb((opt ->> 'name') || ': ' || (v ->> 'n'));
      end if;
      i := i + 1;
    end loop;
    if coalesce(it ->> 'colour', '') <> '' then lines := lines || to_jsonb('Colour: ' || left(it ->> 'colour', 40)); end if;
    n := jsonb_array_length(p -> 'qtys'); q := coalesce(p -> 'qtys' -> least(greatest(coalesce((sel ->> 'qty')::int, 0), 0), n - 1), '{"n": 1, "off": 0}');
    each := greatest(0, unit * (1 - coalesce((q ->> 'off')::float8, 0) / 100)) * case when p ->> 'unit' = 'sqft' then greatest(1, w * h) else 1 end;
    t := floor(each * (q ->> 'n')::float8 + 0.5); sub := sub + t;
    if d is not null and coalesce(d ->> 'cat', '') in ('', p ->> 'cat') then base := base + t; end if;
    items := items || jsonb_build_object('name', p ->> 'name', 'lines', lines, 'qty', (q ->> 'n')::float8, 'total', t, 'files', public.clean_files(it -> 'files'),
      'answers', (select coalesce(jsonb_agg(jsonb_build_array(left(a ->> 0, 120), left(a ->> 1, 1500))), '[]') from (select a from jsonb_array_elements(case when jsonb_typeof(it -> 'answers') = 'array' then it -> 'answers' else '[]' end) a limit 12) z));
  end loop;

  if d is not null and base > 0 and base >= coalesce((d ->> 'min')::float8, 0) then
    cut := least(base, floor(case when d ->> 'type' = 'flat' then (d ->> 'value')::float8 else base * (d ->> 'value')::float8 / 100 end + 0.5)); used := d ->> 'code';
  end if;
  f := coalesce(st -> 'delivery', '{}');
  if o ->> 'how' = 'delivery' and coalesce((f ->> 'fee')::float8, 0) > 0 and not (coalesce((f ->> 'freeAbove')::float8, 0) > 0 and sub >= (f ->> 'freeAbove')::float8) then fee := (f ->> 'fee')::float8; end if;
  t := greatest(0, sub - cut + fee);
  if t is distinct from (o ->> 'total')::float8 then raise exception 'price_changed'; end if; -- the customer saw another price

  for i in 1..20 loop
    new_id := 'MP-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    insert into public.orders (id, name, phone, email, how, address, note, items, sub, off, code, fee, total)
    values (new_id, trim(o ->> 'name'), o ->> 'phone', coalesce(o ->> 'email', ''), o ->> 'how', case when o ->> 'how' = 'delivery' then o ->> 'address' else '' end, coalesce(o ->> 'note', ''), items, sub, cut, used, fee, t)
    on conflict (id) do nothing returning * into r;
    if r.id is not null then return public.order_view(r); end if;
  end loop;
  raise exception 'too_many';
end $$;

-- A customer opens an order with its number and its secret key, which only their browser has.
create or replace function public.get_order(order_id text, order_key uuid) returns jsonb
language sql stable security definer set search_path = '' as
$$ select public.order_view(o) from public.orders o where o.id = order_id and o.key = order_key $$;

-- "I have paid". Only the transaction ID and the screenshot can change, and never after the owner marked it paid.
create or replace function public.claim_payment(order_id text, order_key uuid, ref text, shot text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.orders;
begin
  if coalesce(ref, '') !~ '^([A-Za-z0-9]{8,35})?$' or coalesce(shot, '') !~ '^([0-9a-f-]{36}\.[a-z0-9]{2,5})?$' or coalesce(ref, '') || coalesce(shot, '') = '' then raise exception 'bad_payment'; end if;
  update public.orders o set pay = jsonb_build_object('state', 'claimed', 'ref', coalesce(claim_payment.ref, ''), 'shot', coalesce(claim_payment.shot, ''))
    where o.id = order_id and o.key = order_key and o.pay ->> 'state' <> 'received' returning * into r;
  if r.id is null then return public.get_order(order_id, order_key); end if;
  return public.order_view(r);
end $$;

revoke all on function public.load_shop(), public.save_list(text, jsonb, text[]), public.place_order(jsonb), public.get_order(text, uuid), public.claim_payment(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.load_shop(), public.place_order(jsonb), public.get_order(text, uuid), public.claim_payment(text, uuid, text, text) to anon, authenticated;
grant execute on function public.save_list(text, jsonb, text[]) to authenticated;

-- ---------- Pictures and files ----------
-- 'pictures' is public: product photos, banners, logo, UPI QR code. 'artwork' is private: what customers attach.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pictures', 'pictures', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('artwork', 'artwork', false, 15728640, null)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.artwork_ok(file text) returns boolean
language sql stable security definer set search_path = '' as $$
  select file ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|pdf|cdr|ai|psd|eps|svg|tif|tiff|zip)$'
    and (select count(*) from storage.objects where bucket_id = 'artwork' and created_at > now() - interval '1 hour') < 200
$$;
revoke all on function public.artwork_ok(text) from public;
grant execute on function public.artwork_ok(text) to anon, authenticated;

drop policy if exists "manisha owner pictures" on storage.objects;
create policy "manisha owner pictures" on storage.objects for all to authenticated
  using (bucket_id in ('pictures', 'artwork') and (select public.is_owner())) with check (bucket_id in ('pictures', 'artwork') and (select public.is_owner()));
drop policy if exists "manisha customers attach" on storage.objects;
create policy "manisha customers attach" on storage.objects for insert to anon with check (bucket_id = 'artwork' and public.artwork_ok(name));

commit;

notify pgrst, 'reload schema';
select 'Setup finished. The shop owner is ' || (select email from auth.users where id = (select user_id from public.owners limit 1)) as result;
