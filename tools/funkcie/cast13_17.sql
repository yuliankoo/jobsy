-- ------------------------------------------------------------
-- 13) Peňaženka brigádnika — zárobky z brigád a limity
--     Údaje vidí len uchádzač sám (ani firma, ani admin).
-- ------------------------------------------------------------
create table if not exists public.penazenka (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  datum      date not null check (datum >= date '2020-01-01'),
  firma      text not null check (char_length(btrim(firma)) between 1 and 80),
  suma       numeric(9,2) not null check (suma > 0 and suma <= 50000),
  hodiny     numeric(5,1) check (hodiny is null or (hodiny > 0 and hodiny <= 400)),
  dohoda     text not null default 'dobps' check (dohoda in ('dobps', 'dopc', 'dovp', 'pp', 'zivnost', 'ine')),
  pozn       text check (char_length(pozn) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists penazenka_user on public.penazenka(user_id, datum);
alter table public.penazenka enable row level security;
drop policy if exists penazenka_own on public.penazenka;
create policy penazenka_own on public.penazenka for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and datum <= current_date + 60);
revoke all on public.penazenka from anon;
grant select, insert, update, delete on public.penazenka to authenticated;

-- u ktorej firmy si v danom roku uplatňuje odvodovú úľavu (dá sa len u jednej)
create table if not exists public.penazenka_ulava (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  rok     int  not null check (rok between 2020 and 2100),
  firma   text not null check (char_length(btrim(firma)) between 1 and 80),
  primary key (user_id, rok)
);
alter table public.penazenka_ulava enable row level security;
drop policy if exists penazenka_ulava_own on public.penazenka_ulava;
create policy penazenka_ulava_own on public.penazenka_ulava for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.penazenka_ulava from anon;
grant select, insert, update, delete on public.penazenka_ulava to authenticated;

create or replace function public.jobsy_pen_limit() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.penazenka where user_id = new.user_id) >= 3000 then
    raise exception 'Peňaženka je plná (najviac 3000 záznamov).';
  end if;
  return new;
end $$;
drop trigger if exists penazenka_limit on public.penazenka;
create trigger penazenka_limit before insert on public.penazenka
  for each row execute function public.jobsy_pen_limit();


-- ------------------------------------------------------------
-- 14) Skúšobná zmena s rezerváciou termínu
--     Firma vypíše termíny, uchádzač si jeden zarezervuje jedným ťuknutím.
--     Rezervácia = prihláška na ponuku (ak ešte nebola) + správa firme.
-- ------------------------------------------------------------
create table if not exists public.skusky (
  id         bigint generated always as identity primary key,
  job_id     bigint not null references public.jobs(id) on delete cascade,
  company_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  zaciatok   timestamptz not null,
  koniec     timestamptz not null,
  miest      int not null default 1 check (miest between 1 and 20),
  miesto     text check (char_length(miesto) <= 120),
  pozn       text check (char_length(pozn) <= 200),
  zrusena    boolean not null default false,
  created_at timestamptz not null default now(),
  constraint skusky_cas check (koniec > zaciatok and koniec <= zaciatok + interval '14 hours')
);
create index if not exists skusky_job on public.skusky(job_id, zaciatok);
alter table public.skusky enable row level security;
drop policy if exists skusky_firma on public.skusky;
create policy skusky_firma on public.skusky for all to authenticated
  using (company_id = auth.uid())
  with check (company_id = auth.uid()
              and exists (select 1 from public.jobs j where j.id = job_id and j.company_id = auth.uid()));
drop policy if exists skusky_admin on public.skusky;
create policy skusky_admin on public.skusky for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
revoke all on public.skusky from anon;
revoke update, delete on public.skusky from authenticated;
grant select, insert on public.skusky to authenticated;

create table if not exists public.skusky_rez (
  id         bigint generated always as identity primary key,
  skuska_id  bigint not null references public.skusky(id) on delete cascade,
  app_id     bigint not null unique references public.applications(id) on delete cascade,
  worker_id  uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists skusky_rez_skuska on public.skusky_rez(skuska_id);
alter table public.skusky_rez enable row level security;
drop policy if exists skusky_rez_sel on public.skusky_rez;
create policy skusky_rez_sel on public.skusky_rez for select to authenticated
  using (worker_id = auth.uid()
         or exists (select 1 from public.skusky s where s.id = skuska_id and s.company_id = auth.uid()));
drop policy if exists skusky_rez_admin on public.skusky_rez;
create policy skusky_rez_admin on public.skusky_rez for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
revoke all on public.skusky_rez from anon;
revoke insert, update, delete on public.skusky_rez from authenticated;
grant select on public.skusky_rez to authenticated;

-- nový termín: v budúcnosti (aspoň o hodinu, najviac o 90 dní), na aktívnu ponuku, najviac 40 naraz
create or replace function public.jobsy_skuska_kontrola() returns trigger
language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.zaciatok < now() + interval '1 hour' then raise exception 'Termín musí byť aspoň o hodinu neskôr.'; end if;
    if new.zaciatok > now() + interval '90 days' then raise exception 'Termín môže byť najviac 90 dní dopredu.'; end if;
    if not exists (select 1 from public.jobs j where j.id = new.job_id and j.active) then
      raise exception 'Ponuka nie je aktívna.';
    end if;
    if (select count(*) from public.skusky s where s.job_id = new.job_id and not s.zrusena and s.zaciatok > now()) >= 40 then
      raise exception 'Najviac 40 termínov na jednu ponuku.';
    end if;
    new.zrusena := false;
  end if;
  return new;
end $$;
drop trigger if exists skusky_kontrola on public.skusky;
create trigger skusky_kontrola before insert on public.skusky
  for each row execute function public.jobsy_skuska_kontrola();

-- „pi 12. 12. 9:00–13:00“ (slovenský čas)
create or replace function public.jobsy_termin(z timestamptz, k timestamptz) returns text
language sql stable as $$
  select (array['ne', 'po', 'ut', 'st', 'št', 'pi', 'so'])[extract(dow from z at time zone 'Europe/Bratislava')::int + 1]
      || ' ' || to_char(z at time zone 'Europe/Bratislava', 'FMDD. FMMM.')
      || ' ' || to_char(z at time zone 'Europe/Bratislava', 'FMHH24:MI')
      || '–' || to_char(k at time zone 'Europe/Bratislava', 'FMHH24:MI');
$$;

-- voľné termíny (pre web aj aplikáciu); miesto a poznámku vidí len prihlásený
create or replace function public.jobsy_skusky(p_job bigint default null)
returns table(id bigint, job_id bigint, zaciatok timestamptz, koniec timestamptz, miest int, volne int,
              miesto text, pozn text, moja boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.job_id, s.zaciatok, s.koniec, s.miest,
         greatest(0, s.miest - (select count(*) from public.skusky_rez r where r.skuska_id = s.id))::int,
         case when auth.uid() is not null then s.miesto end,
         case when auth.uid() is not null then s.pozn end,
         exists (select 1 from public.skusky_rez r where r.skuska_id = s.id and r.worker_id = auth.uid())
    from public.skusky s
    join public.jobs j on j.id = s.job_id
   where not s.zrusena and s.zaciatok > now() and j.active
     and (p_job is null or s.job_id = p_job)
   order by s.zaciatok
   limit 300;
$$;
revoke all on function public.jobsy_skusky(bigint) from public;
grant execute on function public.jobsy_skusky(bigint) to anon, authenticated;

-- moje rezervácie (uchádzač)
create or replace function public.jobsy_moje_skusky()
returns table(rez_id bigint, app_id bigint, job_id bigint, zaciatok timestamptz, koniec timestamptz,
              miesto text, pozn text, zrusena boolean)
language sql stable security definer set search_path = public as $$
  select r.id, r.app_id, s.job_id, s.zaciatok, s.koniec, s.miesto, s.pozn, s.zrusena
    from public.skusky_rez r join public.skusky s on s.id = r.skuska_id
   where r.worker_id = auth.uid()
   order by s.zaciatok desc
   limit 200;
$$;
revoke all on function public.jobsy_moje_skusky() from public, anon;
grant execute on function public.jobsy_moje_skusky() to authenticated;

-- termíny firmy aj s tým, kto si ich rezervoval
create or replace function public.jobsy_skusky_firmy()
returns table(id bigint, job_id bigint, zaciatok timestamptz, koniec timestamptz, miest int,
              miesto text, pozn text, zrusena boolean, rez jsonb)
language sql stable security definer set search_path = public as $$
  select s.id, s.job_id, s.zaciatok, s.koniec, s.miest, s.miesto, s.pozn, s.zrusena,
         coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'worker_id', r.worker_id, 'meno', p.name,
                                                       'app_id', r.app_id) order by r.created_at)
                     from public.skusky_rez r join public.profiles p on p.id = r.worker_id
                    where r.skuska_id = s.id), '[]'::jsonb)
    from public.skusky s
   where s.company_id = auth.uid() and s.zaciatok > now() - interval '14 days'
   order by s.zaciatok
   limit 300;
$$;
revoke all on function public.jobsy_skusky_firmy() from public, anon;
grant execute on function public.jobsy_skusky_firmy() to authenticated;

-- rezervácia (uchádzač): prípadne vytvorí prihlášku, firme pošle správu
create or replace function public.jobsy_rezervuj(p_skuska bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t record; a record; obs int; novy boolean := false; msg_id bigint;
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'worker' and not coalesce(blocked, false)) then
    raise exception 'Rezervovať si termín môže len uchádzač.';
  end if;
  if not public.jobsy_email_ok() then raise exception 'Najprv potvrď e-mail.'; end if;
  select s.id, s.job_id, s.zaciatok, s.koniec, s.miest, s.zrusena, j.title, j.company_id, j.active
    into t
    from public.skusky s join public.jobs j on j.id = s.job_id
   where s.id = p_skuska
   for update of s;
  if not found or t.zrusena or not t.active then raise exception 'Tento termín už neplatí.'; end if;
  if t.zaciatok < now() + interval '1 hour' then raise exception 'Na tento termín sa už rezervovať nedá.'; end if;
  select count(*) into obs from public.skusky_rez where skuska_id = t.id and worker_id <> auth.uid();
  if obs >= t.miest then raise exception 'Termín je už obsadený.'; end if;
  select * into a from public.applications where job_id = t.job_id and worker_id = auth.uid();
  if not found then
    insert into public.applications(job_id, worker_id, status) values (t.job_id, auth.uid(), 'wait') returning * into a;
    novy := true;
  elsif a.status = 'no' then
    raise exception 'Firma ti na túto ponuku už odpovedala.';
  end if;
  if exists (select 1 from public.skusky_rez where app_id = a.id and skuska_id = t.id) then
    return jsonb_build_object('app', a.id, 'msg', null, 'novy', false, 'uz', true);
  end if;
  -- rezervácia termínu = firma uvidí meno (aj pri anonymnej prihláške)
  update public.applications set odhalene_at = now() where id = a.id and anonym and odhalene_at is null;
  delete from public.skusky_rez where app_id = a.id;
  insert into public.skusky_rez(skuska_id, app_id, worker_id) values (t.id, a.id, auth.uid());
  insert into public.messages(sender_id, receiver_id, body)
  values (auth.uid(), t.company_id,
          'Rezervácia skúšobnej zmeny: „' || t.title || '“ — ' || public.jobsy_termin(t.zaciatok, t.koniec) || '.')
  returning id into msg_id;
  return jsonb_build_object('app', a.id, 'msg', msg_id, 'novy', novy);
end $$;
revoke all on function public.jobsy_rezervuj(bigint) from public, anon;
grant execute on function public.jobsy_rezervuj(bigint) to authenticated;

-- zrušenie rezervácie (uchádzač) — len pred začiatkom
create or replace function public.jobsy_rezervacia_zrus(p_app bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare t record; msg_id bigint;
begin
  select r.id, s.zaciatok, s.koniec, j.title, j.company_id
    into t
    from public.skusky_rez r join public.skusky s on s.id = r.skuska_id join public.jobs j on j.id = s.job_id
   where r.app_id = p_app and r.worker_id = auth.uid();
  if not found then raise exception 'Rezervácia neexistuje.'; end if;
  if t.zaciatok < now() then raise exception 'Termín už začal.'; end if;
  delete from public.skusky_rez where id = t.id;
  insert into public.messages(sender_id, receiver_id, body)
  values (auth.uid(), t.company_id,
          'Zrušená rezervácia skúšobnej zmeny: „' || t.title || '“ — ' || public.jobsy_termin(t.zaciatok, t.koniec) || '.')
  returning id into msg_id;
  return msg_id;
end $$;
revoke all on function public.jobsy_rezervacia_zrus(bigint) from public, anon;
grant execute on function public.jobsy_rezervacia_zrus(bigint) to authenticated;

-- zrušenie termínu (firma) — každému, kto ho mal rezervovaný, príde správa
create or replace function public.jobsy_skuska_zrus(p_id bigint) returns bigint[]
language plpgsql security definer set search_path = public as $$
declare t record; r record; ids bigint[] := '{}'; m bigint;
begin
  select s.id, s.zaciatok, s.koniec, s.zrusena, j.title, s.company_id
    into t
    from public.skusky s join public.jobs j on j.id = s.job_id
   where s.id = p_id and s.company_id = auth.uid()
   for update of s;
  if not found then raise exception 'Termín neexistuje.'; end if;
  if t.zrusena then return ids; end if;
  update public.skusky set zrusena = true where id = t.id;
  for r in select worker_id from public.skusky_rez where skuska_id = t.id loop
    insert into public.messages(sender_id, receiver_id, body)
    values (auth.uid(), r.worker_id,
            'Termín skúšobnej zmeny „' || t.title || '“ (' || public.jobsy_termin(t.zaciatok, t.koniec)
            || ') je zrušený. Vyber si, prosím, iný termín pri ponuke alebo nám napíš.')
    returning id into m;
    ids := ids || m;
  end loop;
  delete from public.skusky_rez where skuska_id = t.id;
  return ids;
end $$;
revoke all on function public.jobsy_skuska_zrus(bigint) from public, anon;
grant execute on function public.jobsy_skuska_zrus(bigint) to authenticated;


-- ------------------------------------------------------------
-- 15) „Súrne na zajtra“ — firma upozorní ľudí v okolí, ktorí si to zapli
--     Uchádzač to zapne v profile (+ okruh v km). Posiela /api/surne:
--     upozornenie do telefónu a e-mail. Najviac 3 výzvy na firmu za deň,
--     jedna na ponuku za deň a jeden človek dostane najviac 2 za deň.
-- ------------------------------------------------------------
alter table public.worker_profiles add column if not exists surne     boolean not null default false;
alter table public.worker_profiles add column if not exists surne_km  int not null default 30;
alter table public.worker_profiles add column if not exists surne_tok uuid not null default gen_random_uuid();
alter table public.worker_profiles add column if not exists anonym    boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'worker_profiles_surne_km') then
    alter table public.worker_profiles add constraint worker_profiles_surne_km check (surne_km in (10, 20, 30, 50));
  end if;
end $$;
create unique index if not exists worker_profiles_surne_tok on public.worker_profiles(surne_tok);

create table if not exists public.surne (
  id         bigint generated always as identity primary key,
  job_id     bigint not null references public.jobs(id) on delete cascade,
  company_id uuid not null references public.profiles(id) on delete cascade,
  den        date not null,
  od         text not null check (od ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$'),
  ludi       int  not null check (ludi between 1 and 50),
  pozn       text check (char_length(pozn) <= 160),
  created_at timestamptz not null default now(),
  spracovane timestamptz,
  oslovenych int not null default 0
);
create index if not exists surne_firma on public.surne(company_id, created_at);
alter table public.surne enable row level security;
drop policy if exists surne_firma on public.surne;
create policy surne_firma on public.surne for select to authenticated using (company_id = auth.uid());
drop policy if exists surne_admin on public.surne;
create policy surne_admin on public.surne for select to authenticated using ((select public.jobsy_is_admin()));
revoke all on public.surne from anon;
revoke insert, update, delete on public.surne from authenticated;
grant select on public.surne to authenticated;

create table if not exists public.surne_poslane (
  surne_id  bigint not null references public.surne(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  at        timestamptz not null default now(),
  primary key (surne_id, worker_id)
);
create index if not exists surne_poslane_kto on public.surne_poslane(worker_id, at);
alter table public.surne_poslane enable row level security;
revoke all on public.surne_poslane from anon, authenticated;

create or replace function public.jobsy_surne_vytvor(p_job bigint, p_den date, p_od text, p_ludi int, p_pozn text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare j record; dnes date := (now() at time zone 'Europe/Bratislava')::date; nid bigint;
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'company' and not coalesce(blocked, false)) then
    raise exception 'Súrnu výzvu môže poslať len firma.';
  end if;
  if not public.jobsy_email_ok() then raise exception 'Najprv potvrď e-mail.'; end if;
  select * into j from public.jobs where id = p_job and company_id = auth.uid();
  if not found then raise exception 'Ponuka neexistuje.'; end if;
  if not j.active then raise exception 'Ponuka nie je aktívna.'; end if;
  if j.city is null or j.city in ('Remote', 'Iné mesto') then
    raise exception 'Súrna výzva funguje len pri ponuke s konkrétnym mestom.';
  end if;
  if cardinality(coalesce(j.flags, '{}')) > 0 then
    raise exception 'Túto ponuku najprv skontroluje admin.';
  end if;
  if p_den is null or p_den not in (dnes, dnes + 1) then raise exception 'Vyber dnes alebo zajtra.'; end if;
  if p_od is null or p_od !~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Zadaj čas začiatku, napr. 7:00.'; end if;
  if p_den = dnes and p_od::time <= (now() at time zone 'Europe/Bratislava')::time then
    raise exception 'Čas začiatku už dnes prešiel.';
  end if;
  if p_ludi is null or p_ludi < 1 or p_ludi > 50 then raise exception 'Počet ľudí: 1 až 50.'; end if;
  if exists (select 1 from public.surne where job_id = p_job and created_at > now() - interval '20 hours') then
    raise exception 'Na túto ponuku si súrnu výzvu už dnes poslal(a).';
  end if;
  if (select count(*) from public.surne where company_id = auth.uid() and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'Najviac 3 súrne výzvy za deň.';
  end if;
  insert into public.surne(job_id, company_id, den, od, ludi, pozn)
  values (p_job, auth.uid(), p_den, p_od, p_ludi, nullif(left(btrim(coalesce(p_pozn, '')), 160), ''))
  returning id into nid;
  return nid;
end $$;
revoke all on function public.jobsy_surne_vytvor(bigint, date, text, int, text) from public, anon;
grant execute on function public.jobsy_surne_vytvor(bigint, date, text, int, text) to authenticated;

-- pre server (/api/surne): komu poslať — každá výzva sa spracuje len raz
create or replace function public.jobsy_surne_ciel(p_token text, p_od uuid, p_id bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare s record; j record;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  update public.surne set spracovane = now()
   where id = p_id and company_id = p_od and spracovane is null and created_at > now() - interval '15 minutes'
  returning * into s;
  if not found then return jsonb_build_object('kandidati', '[]'::jsonb, 'uz', true); end if;
  select * into j from public.jobs where id = s.job_id;
  return jsonb_build_object(
    'id', s.id, 'den', s.den, 'od', s.od, 'ludi', s.ludi, 'pozn', s.pozn,
    'dnes', (now() at time zone 'Europe/Bratislava')::date,
    'job', jsonb_build_object('id', j.id, 'title', j.title, 'city', j.city, 'pay', j.pay, 'cat', j.cat,
                              'company', j.company_name, 'type', j.type),
    'kandidati', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'meno', p.name, 'city', p.city, 'km', w.surne_km, 'tok', w.surne_tok, 'email', u.email,
               'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth))
                                   from public.push_subs ps where ps.user_id = p.id), '[]'::jsonb)))
        from public.worker_profiles w
        join public.profiles p on p.id = w.id
        join auth.users u on u.id = p.id
       where w.surne and p.role = 'worker' and not coalesce(p.blocked, false)
         and u.email_confirmed_at is not null
         and p.city is not null and p.city not in ('Remote', 'Iné mesto')
         and (cardinality(w.hladam) = 0 or j.cat = any(w.hladam))
         and not exists (select 1 from public.applications a where a.job_id = j.id and a.worker_id = p.id)
         and (select count(*) from public.surne_poslane sp where sp.worker_id = p.id and sp.at > now() - interval '1 day') < 2
    ), '[]'::jsonb));
end $$;
revoke all on function public.jobsy_surne_ciel(text, uuid, bigint) from public;
grant execute on function public.jobsy_surne_ciel(text, uuid, bigint) to anon, authenticated;

create or replace function public.jobsy_surne_hotovo(p_token text, p_id bigint, p_ludia uuid[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  insert into public.surne_poslane(surne_id, worker_id)
  select p_id, x from unnest(coalesce(p_ludia, '{}')) x on conflict do nothing;
  get diagnostics n = row_count;
  update public.surne set oslovenych = oslovenych + n where id = p_id;
  return n;
end $$;
revoke all on function public.jobsy_surne_hotovo(text, bigint, uuid[]) from public;
grant execute on function public.jobsy_surne_hotovo(text, bigint, uuid[]) to anon, authenticated;

-- odhlásenie zo súrnych výziev z e-mailu
create or replace function public.jobsy_surne_odhlas(p_t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.worker_profiles set surne = false where surne_tok = p_t and surne;
  return found;
end $$;
revoke all on function public.jobsy_surne_odhlas(uuid) from public;
grant execute on function public.jobsy_surne_odhlas(uuid) to anon, authenticated;


-- ------------------------------------------------------------
-- 16) Hodnotenia firiem — len od ľudí, ktorých firma cez Jobsy naozaj prijala
--     (prihláška so stavom „prijatá“, najskôr deň po prijatí). Mená sa nikde neukazujú.
-- ------------------------------------------------------------
create table if not exists public.recenzie (
  id          bigint generated always as identity primary key,
  app_id      bigint not null unique references public.applications(id) on delete cascade,
  company_id  uuid not null references public.profiles(id) on delete cascade,
  worker_id   uuid not null references public.profiles(id) on delete cascade,
  hviezdy     int  not null check (hviezdy between 1 and 5),
  platili     text not null check (platili in ('ano', 'nie', 'neviem')),
  mzda        text not null check (mzda in ('ano', 'nie', 'neviem')),
  text        text check (char_length(text) <= 500),
  odpoved     text check (char_length(odpoved) <= 500),
  odpoved_at  timestamptz,
  skryta      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists recenzie_firma on public.recenzie(company_id);
alter table public.recenzie enable row level security;
drop policy if exists recenzie_own on public.recenzie;
create policy recenzie_own on public.recenzie for select to authenticated using (worker_id = auth.uid());
drop policy if exists recenzie_admin on public.recenzie;
create policy recenzie_admin on public.recenzie for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
revoke all on public.recenzie from anon;
revoke insert, delete on public.recenzie from authenticated;
grant select, update on public.recenzie to authenticated;

create or replace function public.jobsy_recenzia_uloz(p_app bigint, p_hviezdy int, p_platili text, p_mzda text, p_text text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare x record; nid bigint;
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and coalesce(blocked, false)) then
    raise exception 'Účet je zablokovaný.';
  end if;
  if not public.jobsy_email_ok() then raise exception 'Najprv potvrď e-mail.'; end if;
  select a.id, a.status, a.created_at, a.decided_at, j.company_id
    into x
    from public.applications a join public.jobs j on j.id = a.job_id
   where a.id = p_app and a.worker_id = auth.uid();
  if not found or x.status <> 'ok' then
    raise exception 'Hodnotiť môžeš len firmu, ktorá ťa cez Jobsy prijala.';
  end if;
  if coalesce(x.decided_at, x.created_at) > now() - interval '1 day' then
    raise exception 'Hodnotiť sa dá najskôr deň po prijatí.';
  end if;
  if p_hviezdy is null or p_hviezdy < 1 or p_hviezdy > 5 then raise exception 'Vyber 1 až 5 hviezdičiek.'; end if;
  if p_platili not in ('ano', 'nie', 'neviem') or p_mzda not in ('ano', 'nie', 'neviem') then
    raise exception 'Odpovedz na obe otázky.';
  end if;
  insert into public.recenzie(app_id, company_id, worker_id, hviezdy, platili, mzda, text)
  values (x.id, x.company_id, auth.uid(), p_hviezdy, p_platili, p_mzda, nullif(left(btrim(coalesce(p_text, '')), 500), ''))
  on conflict (app_id) do update
     set hviezdy = excluded.hviezdy, platili = excluded.platili, mzda = excluded.mzda,
         text = excluded.text, updated_at = now()
  returning id into nid;
  return nid;
end $$;
revoke all on function public.jobsy_recenzia_uloz(bigint, int, text, text, text) from public, anon;
grant execute on function public.jobsy_recenzia_uloz(bigint, int, text, text, text) to authenticated;

create or replace function public.jobsy_recenzia_odpovedz(p_id bigint, p_text text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.recenzie
     set odpoved = nullif(left(btrim(coalesce(p_text, '')), 500), ''),
         odpoved_at = case when nullif(btrim(coalesce(p_text, '')), '') is null then null else now() end
   where id = p_id and company_id = auth.uid();
  if not found then raise exception 'Hodnotenie neexistuje.'; end if;
  return true;
end $$;
revoke all on function public.jobsy_recenzia_odpovedz(bigint, text) from public, anon;
grant execute on function public.jobsy_recenzia_odpovedz(bigint, text) to authenticated;

-- verejný prehľad hodnotení jednej firmy (bez mien)
create or replace function public.jobsy_recenzie_firmy(p_company uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with r as (
    select x.*, j.title
      from public.recenzie x
      join public.profiles w on w.id = x.worker_id
      join public.applications a on a.id = x.app_id
      join public.jobs j on j.id = a.job_id
     where x.company_id = p_company and not x.skryta and not coalesce(w.blocked, false)
  )
  select jsonb_build_object(
    'pocet', (select count(*) from r),
    'priemer', (select round(avg(hviezdy)::numeric, 1) from r),
    'platili_ano', (select count(*) from r where platili = 'ano'),
    'platili_spolu', (select count(*) from r where platili in ('ano', 'nie')),
    'mzda_ano', (select count(*) from r where mzda = 'ano'),
    'mzda_spolu', (select count(*) from r where mzda in ('ano', 'nie')),
    'list', coalesce((select jsonb_agg(jsonb_build_object(
                'id', id, 'hviezdy', hviezdy, 'platili', platili, 'mzda', mzda, 'text', text,
                'odpoved', odpoved, 'mesiac', to_char(created_at at time zone 'Europe/Bratislava', 'YYYY-MM'),
                'pozicia', title) order by created_at desc)
              from (select * from r order by created_at desc limit 50) z), '[]'::jsonb));
$$;
revoke all on function public.jobsy_recenzie_firmy(uuid) from public;
grant execute on function public.jobsy_recenzie_firmy(uuid) to anon, authenticated;

-- súhrn pre zoznamy ponúk
create or replace function public.jobsy_hodnotenia()
returns table(company_id uuid, pocet int, priemer numeric, platili_ano int, platili_spolu int)
language sql stable security definer set search_path = public as $$
  select x.company_id, count(*)::int, round(avg(x.hviezdy)::numeric, 1),
         count(*) filter (where x.platili = 'ano')::int,
         count(*) filter (where x.platili in ('ano', 'nie'))::int
    from public.recenzie x join public.profiles w on w.id = x.worker_id
   where not x.skryta and not coalesce(w.blocked, false)
   group by x.company_id;
$$;
revoke all on function public.jobsy_hodnotenia() from public;
grant execute on function public.jobsy_hodnotenia() to anon, authenticated;

-- hodnotenia pre admina (s menami, kvôli kontrole)
create or replace function public.jobsy_admin_recenzie()
returns table(id bigint, company text, worker text, pozicia text, hviezdy int, platili text, mzda text,
              text text, odpoved text, skryta boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select x.id, c.name, w.name, j.title, x.hviezdy, x.platili, x.mzda, x.text, x.odpoved, x.skryta, x.created_at
    from public.recenzie x
    join public.profiles c on c.id = x.company_id
    join public.profiles w on w.id = x.worker_id
    join public.applications a on a.id = x.app_id
    join public.jobs j on j.id = a.job_id
   where public.jobsy_is_admin()
   order by x.created_at desc
   limit 500;
$$;
revoke all on function public.jobsy_admin_recenzie() from public, anon;
grant execute on function public.jobsy_admin_recenzie() to authenticated;


-- ------------------------------------------------------------
-- 17) Anonymná prihláška — firma vidí profil bez mena, kým neprejaví záujem
--     Prihláška s anonym = true sa firme v tabuľke vôbec nezobrazí; dostane ju
--     len cez jobsy_anonymne (bez mena). Meno sa odhalí, keď firma klikne
--     „Mám záujem“ (jobsy_odhal) alebo keď si uchádzač rezervuje skúšobnú zmenu.
-- ------------------------------------------------------------
alter table public.applications add column if not exists anonym      boolean not null default false;
alter table public.applications add column if not exists odhalene_at timestamptz;

-- obmedzujúce pravidlo (platí popri všetkých ostatných pravidlách tabuľky, tie sa nemenia):
-- anonymnú prihlášku pred odhalením vidí a mení len uchádzač sám a admin
drop policy if exists jobsy_anonym_citanie on public.applications;
create policy jobsy_anonym_citanie on public.applications as restrictive for select to authenticated
  using (worker_id = auth.uid() or not anonym or odhalene_at is not null or (select public.jobsy_is_admin()));
drop policy if exists jobsy_anonym_zmena on public.applications;
create policy jobsy_anonym_zmena on public.applications as restrictive for update to authenticated
  using (worker_id = auth.uid() or not anonym or odhalene_at is not null or (select public.jobsy_is_admin()));

-- anonym a odhalene_at mení len databáza (funkcie nižšie), nie prehliadač
create or replace function public.jobsy_app_anonym_guard() returns trigger
language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not coalesce(public.jobsy_is_admin(), false) then
    if tg_op = 'INSERT' then
      new.odhalene_at := null;
    else
      new.anonym := old.anonym;
      new.odhalene_at := old.odhalene_at;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists applications_anonym on public.applications;
create trigger applications_anonym before insert or update on public.applications
  for each row execute function public.jobsy_app_anonym_guard();

create or replace function public.jobsy_anonymne()
returns table(id bigint, job_id bigint, status text, created_at timestamptz, decided_at timestamptz, auto_closed boolean,
              prezyvka text, city text, bio text, zrucnosti text, jazyky text, vodicak text, dostupnost text, hladam text[])
language sql stable security definer set search_path = public as $$
  select a.id, a.job_id, a.status, a.created_at, a.decided_at, a.auto_closed,
         'Uchádzač #' || upper(substr(md5('jobsy-anonym-' || a.id::text), 1, 4)),
         p.city, w.bio, w.zrucnosti, w.jazyky, w.vodicak, w.dostupnost, coalesce(w.hladam, '{}')
    from public.applications a
    join public.jobs j on j.id = a.job_id
    join public.profiles p on p.id = a.worker_id
    left join public.worker_profiles w on w.id = a.worker_id
   where j.company_id = auth.uid() and a.anonym and a.odhalene_at is null
   order by a.created_at desc
   limit 500;
$$;
revoke all on function public.jobsy_anonymne() from public, anon;
grant execute on function public.jobsy_anonymne() to authenticated;

-- „Mám záujem“: firma uvidí meno a môže písať; uchádzačovi príde správa
create or replace function public.jobsy_odhal(p_app bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare x record; msg_id bigint;
begin
  select a.id, a.worker_id, a.odhalene_at, a.anonym, j.title
    into x
    from public.applications a join public.jobs j on j.id = a.job_id
   where a.id = p_app and j.company_id = auth.uid()
   for update of a;
  if not found then raise exception 'Prihláška neexistuje.'; end if;
  if not x.anonym or x.odhalene_at is not null then return null; end if;
  update public.applications set odhalene_at = now() where id = x.id;
  insert into public.messages(sender_id, receiver_id, body)
  values (auth.uid(), x.worker_id,
          'Máme záujem o vašu prihlášku na „' || x.title || '“. Odteraz vidíme vaše meno a môžeme si písať tu v Správach.')
  returning id into msg_id;
  return msg_id;
end $$;
revoke all on function public.jobsy_odhal(bigint) from public, anon;
grant execute on function public.jobsy_odhal(bigint) to authenticated;

-- zamietnutie bez odhalenia mena
create or replace function public.jobsy_anonym_zamietni(p_app bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare x record; msg_id bigint;
begin
  select a.id, a.worker_id, a.status, j.title
    into x
    from public.applications a join public.jobs j on j.id = a.job_id
   where a.id = p_app and j.company_id = auth.uid() and a.anonym and a.odhalene_at is null
   for update of a;
  if not found then raise exception 'Prihláška neexistuje.'; end if;
  if x.status <> 'wait' then return null; end if;
  update public.applications set status = 'no' where id = x.id;
  insert into public.messages(sender_id, receiver_id, body)
  values (auth.uid(), x.worker_id,
          'Ďakujeme za prihlášku na „' || x.title || '", tentokrát sme vybrali niekoho iného. Skús ďalšie ponuky!')
  returning id into msg_id;
  return msg_id;
end $$;
revoke all on function public.jobsy_anonym_zamietni(bigint) from public, anon;
grant execute on function public.jobsy_anonym_zamietni(bigint) to authenticated;
