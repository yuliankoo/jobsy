-- ------------------------------------------------------------
-- 18) E-mailové upozornenia — nová prihláška (firme), nová správa (komukoľvek),
--     ranná pripomienka firme, keď jej prihlášky čakajú na odpoveď.
--     Posiela /api/push (hneď po udalosti) a /api/straz (raz denne ráno).
--     Proti spamu: prihláška najviac 1 e-mail za hodinu na firmu, správa najviac
--     1 e-mail za 2 hodiny od toho istého človeka, nič, keď si práve píšete,
--     pripomienka najviac raz za deň. Vypnúť sa to dá v aplikácii (Správy) aj z e-mailu.
-- ------------------------------------------------------------
create table if not exists public.upozornenia_nastavenia (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  email_on   boolean not null default true,
  tok        uuid not null default gen_random_uuid() unique,
  updated_at timestamptz not null default now()
);
alter table public.upozornenia_nastavenia enable row level security;
revoke all on public.upozornenia_nastavenia from anon, authenticated;

create table if not exists public.email_odoslane (
  typ  text not null,
  id   bigint not null,
  komu uuid not null references public.profiles(id) on delete cascade,
  od   uuid,
  at   timestamptz not null default now(),
  primary key (typ, id, komu)
);
create index if not exists email_odoslane_komu on public.email_odoslane(komu, typ, at);
alter table public.email_odoslane enable row level security;
revoke all on public.email_odoslane from anon, authenticated;

-- stav a prepínač pre prihláseného (aplikácia → Správy)
create or replace function public.jobsy_email_stav() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select email_on from public.upozornenia_nastavenia where user_id = auth.uid()), true);
$$;
revoke all on function public.jobsy_email_stav() from public, anon;
grant execute on function public.jobsy_email_stav() to authenticated;

create or replace function public.jobsy_email_nastav(p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  insert into public.upozornenia_nastavenia(user_id, email_on) values (auth.uid(), coalesce(p_on, true))
  on conflict (user_id) do update set email_on = excluded.email_on, updated_at = now();
  return coalesce(p_on, true);
end $$;
revoke all on function public.jobsy_email_nastav(boolean) from public, anon;
grant execute on function public.jobsy_email_nastav(boolean) to authenticated;

-- odhlásenie z e-mailu (odkaz v každom upozornení)
create or replace function public.jobsy_email_odhlas(p_t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.upozornenia_nastavenia set email_on = false, updated_at = now() where tok = p_t and email_on;
  return found;
end $$;
revoke all on function public.jobsy_email_odhlas(uuid) from public;
grant execute on function public.jobsy_email_odhlas(uuid) to anon, authenticated;

-- pomocník: komu sa smie poslať e-mail (potvrdený, nezablokovaný, nemá vypnuté) → e-mail, meno, token
create or replace function public.jobsy_email_prijemca(p_user uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare r record; t uuid;
begin
  select p.name, p.role, u.email into r
    from public.profiles p join auth.users u on u.id = p.id
   where p.id = p_user and not coalesce(p.blocked, false) and u.email_confirmed_at is not null;
  if not found or r.email is null then return null; end if;
  if exists (select 1 from public.upozornenia_nastavenia where user_id = p_user and not email_on) then return null; end if;
  insert into public.upozornenia_nastavenia(user_id) values (p_user) on conflict (user_id) do nothing;
  select tok into t from public.upozornenia_nastavenia where user_id = p_user;
  return jsonb_build_object('email', r.email, 'meno', r.name, 'rola', r.role, 'tok', t);
end $$;
revoke all on function public.jobsy_email_prijemca(uuid) from public, anon, authenticated;

-- pre server (/api/push): čo a komu poslať e-mailom po udalosti; každá udalosť najviac raz
create or replace function public.jobsy_email_ciel(p_token text, p_od uuid, p_typ text, p_id bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_komu uuid; od_meno text; telo text; nazov text; prij jsonb;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  delete from public.email_odoslane where at < now() - interval '30 days';
  if p_typ = 'msg' then
    select m.receiver_id, coalesce(p.name, 'Jobsy'), left(m.body, 600)
      into v_komu, od_meno, telo
      from public.messages m join public.profiles p on p.id = m.sender_id
     where m.id = p_id and m.sender_id = p_od and m.created_at > now() - interval '10 minutes';
    if v_komu is null or v_komu = p_od then return null; end if;
    -- práve si píšete → bez e-mailu
    if exists (select 1 from public.messages where sender_id = v_komu and receiver_id = p_od and created_at > now() - interval '15 minutes') then
      return null;
    end if;
    -- od toho istého človeka najviac 1 e-mail za 2 hodiny
    if exists (select 1 from public.email_odoslane eo where eo.komu = v_komu and eo.od = p_od and eo.typ = 'msg' and eo.at > now() - interval '2 hours') then
      return null;
    end if;
  elsif p_typ = 'prihlaska' then
    select j.company_id,
           case when a.anonym and a.odhalene_at is null then 'Anonymný uchádzač' else coalesce(p.name, 'Uchádzač') end,
           j.title
      into v_komu, od_meno, nazov
      from public.applications a
      join public.jobs j on j.id = a.job_id
      join public.profiles p on p.id = a.worker_id
     where a.id = p_id and a.worker_id = p_od and a.created_at > now() - interval '10 minutes';
    if v_komu is null or v_komu = p_od then return null; end if;
    -- firme najviac 1 e-mail o prihláške za hodinu (ostatné uvidí v aplikácii)
    if exists (select 1 from public.email_odoslane eo where eo.komu = v_komu and eo.typ = 'prihlaska' and eo.at > now() - interval '1 hour') then
      return null;
    end if;
  else
    return null;
  end if;
  prij := public.jobsy_email_prijemca(v_komu);
  if prij is null then return null; end if;
  insert into public.email_odoslane(typ, id, komu, od) values (p_typ, p_id, v_komu, p_od) on conflict do nothing;
  if not found then return null; end if;
  return prij || jsonb_build_object('typ', p_typ, 'od_meno', od_meno, 'text', telo, 'nazov', nazov,
    'cakaju', case when p_typ = 'prihlaska' then
      (select count(*) from public.applications a join public.jobs j on j.id = a.job_id
        where j.company_id = v_komu and a.status = 'wait' and not a.auto_closed and a.created_at > now() - interval '7 days') end);
end $$;
revoke all on function public.jobsy_email_ciel(text, uuid, text, bigint) from public;
grant execute on function public.jobsy_email_ciel(text, uuid, text, bigint) to anon, authenticated;

-- pre server (/api/straz, ráno): firmy, ktorým prihlášky čakajú 3 a viac dní a lehota (7 dní) ešte neuplynula
create or replace function public.jobsy_email_pripomienky(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare vysl jsonb := '[]'::jsonb; f record; prij jsonb;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  for f in
    select j.company_id,
           count(*) as pocet,
           min(a.created_at) + interval '7 days' as lehota,
           jsonb_agg(jsonb_build_object(
             'pozicia', j.title,
             'kto', case when a.anonym and a.odhalene_at is null then 'Anonymný uchádzač' else coalesce(p.name, 'Uchádzač') end,
             'lehota', a.created_at + interval '7 days') order by a.created_at) as zoznam
      from public.applications a
      join public.jobs j on j.id = a.job_id
      join public.profiles p on p.id = a.worker_id
     where a.status = 'wait' and not a.auto_closed
       and a.created_at < now() - interval '3 days' and a.created_at > now() - interval '7 days'
     group by j.company_id
  loop
    if exists (select 1 from public.email_odoslane eo where eo.komu = f.company_id and eo.typ = 'pripomienka' and eo.at > now() - interval '20 hours') then
      continue;
    end if;
    prij := public.jobsy_email_prijemca(f.company_id);
    if prij is null or prij->>'rola' <> 'company' then continue; end if;
    vysl := vysl || jsonb_build_array(prij || jsonb_build_object('id', f.company_id, 'pocet', f.pocet, 'lehota', f.lehota,
                                                               'zoznam', (select jsonb_agg(x) from (select x from jsonb_array_elements(f.zoznam) x limit 8) z)));
  end loop;
  return vysl;
end $$;
revoke all on function public.jobsy_email_pripomienky(text) from public;
grant execute on function public.jobsy_email_pripomienky(text) to anon, authenticated;

create or replace function public.jobsy_email_pripomienky_hotovo(p_token text, p_komu uuid[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int; den bigint := to_char(now() at time zone 'Europe/Bratislava', 'YYYYMMDD')::bigint;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  insert into public.email_odoslane(typ, id, komu) select 'pripomienka', den, x from unnest(coalesce(p_komu, '{}')) x
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jobsy_email_pripomienky_hotovo(text, uuid[]) from public;
grant execute on function public.jobsy_email_pripomienky_hotovo(text, uuid[]) to anon, authenticated;
