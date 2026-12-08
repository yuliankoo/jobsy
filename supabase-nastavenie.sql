-- ============================================================
-- Jobsy.sk — nastavenie databázy
-- Supabase → SQL Editor → vlož celý tento súbor → Run.
-- Dá sa spustiť aj opakovane, nič sa tým nepokazí.
-- Na konci sa zobrazí kontrola s počtami ponúk, uchádzačov a firiem.
-- ============================================================


-- ------------------------------------------------------------
-- 1) Verejné počty pre úvodnú stránku
--    Funkcia vráti LEN tri čísla — žiadne mená ani e-maily.
-- ------------------------------------------------------------
create or replace function public.jobsy_stats()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'jobs',  (select count(*) from public.jobs     where active = true),
    'users', (select count(*) from public.profiles where role = 'worker'),
    'firms', (select count(*) from public.profiles where role = 'company')
  );
$$;

revoke all on function public.jobsy_stats() from public;
grant execute on function public.jobsy_stats() to anon, authenticated;


-- ------------------------------------------------------------
-- 2) Jeden uchádzač = jedna prihláška na tú istú ponuku
--    Ak už niekto má na rovnakú ponuku dve prihlášky, ostane
--    tá rozhodnutá (prijatý/zamietnutý), inak tá prvá.
-- ------------------------------------------------------------
delete from public.applications a
using public.applications b
where a.job_id = b.job_id
  and a.worker_id = b.worker_id
  and a.id <> b.id
  and (case when a.status in ('ok','no') then 0 else 1 end,
       coalesce(a.created_at, now()), a.id::text)
    > (case when b.status in ('ok','no') then 0 else 1 end,
       coalesce(b.created_at, now()), b.id::text);

create unique index if not exists applications_job_worker_uniq
  on public.applications (job_id, worker_id);


-- ------------------------------------------------------------
-- 3) Predvolené hodnoty: nová prihláška čaká, nová ponuka je viditeľná
-- ------------------------------------------------------------
alter table public.applications alter column status set default 'wait';
alter table public.jobs         alter column active set default true;

update public.applications set status = 'wait' where status is null;
update public.jobs         set active = true   where active is null;


-- ------------------------------------------------------------
-- 4) Mzda: najviac 40 znakov (napr. „1 450 € / mes“, „7,50 € / h“)
--    Kontroluje sa len pri novej ponuke alebo pri zmene mzdy,
--    staré ponuky sa dajú ďalej pozastaviť či upraviť.
-- ------------------------------------------------------------
create or replace function public.jobsy_pay_check() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.pay is not distinct from old.pay then
      return new;
    end if;
  end if;
  if new.pay is null or btrim(new.pay) = '' then
    raise exception 'Mzda je povinná.';
  end if;
  if char_length(new.pay) > 40 then
    raise exception 'Mzda môže mať najviac 40 znakov, napr. „1 450 € / mes“ alebo „7,50 € / h“.';
  end if;
  return new;
end $$;

drop trigger if exists jobs_pay_check on public.jobs;
create trigger jobs_pay_check before insert or update on public.jobs
  for each row execute function public.jobsy_pay_check();


-- ------------------------------------------------------------
-- 5) Oprava kategórie, ktorú uložil automatický prekladač prehliadača
-- ------------------------------------------------------------
update public.jobs set cat = 'Doprava a logistika' where cat = 'Nəqliyyat və logistika';



-- ------------------------------------------------------------
-- 6) Garancia odpovede: firma má na prihlášku 7 dní
--    decided_at  = kedy firma rozhodla (na štatistiku rýchlosti)
--    auto_closed = prihlášku uzavrel Jobsy, lebo firma neodpovedala
-- ------------------------------------------------------------
alter table public.applications add column if not exists decided_at  timestamptz;
alter table public.applications add column if not exists auto_closed boolean not null default false;

create or replace function public.jobsy_app_decided() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if new.status in ('ok','no') then
      new.decided_at := now();
    elsif new.status = 'wait' then
      new.decided_at := null;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists applications_decided on public.applications;
create trigger applications_decided before update on public.applications
  for each row execute function public.jobsy_app_decided();

-- uzavretie prihlášok, na ktoré firma neodpovedala do 7 dní
-- (spúšťa ju aplikácia pri načítaní; robí len toto jedno pravidlo)
create or replace function public.jobsy_auto_close() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.applications
     set status = 'no', auto_closed = true
   where status = 'wait' and created_at < now() - interval '7 days';
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.jobsy_auto_close() from public;
revoke execute on function public.jobsy_auto_close() from anon;
grant execute on function public.jobsy_auto_close() to authenticated;

-- verejná štatistika odpovedí firiem — len percento a medián v hodinách,
-- žiadne mená ani počty; firma sa ukáže až po 3 uzavretých prihláškach
create or replace function public.jobsy_firm_stats() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
           'c', s.company_id,
           'p', round(s.pct::numeric, 2),
           'h', round(s.hod::numeric, 1))), '[]'::json)
  from (
    select j.company_id,
           count(*) filter (where a.status in ('ok','no') and not a.auto_closed)::float
             / nullif(count(*) filter (where a.status in ('ok','no')), 0) as pct,
           percentile_cont(0.5) within group (
             order by extract(epoch from (a.decided_at - a.created_at)) / 3600)
             filter (where a.decided_at is not null and not a.auto_closed
                       and a.status in ('ok','no')) as hod,
           count(*) filter (where a.status in ('ok','no')) as n
      from public.applications a
      join public.jobs j on j.id = a.job_id
     group by j.company_id
  ) s
  where s.n >= 3;
$$;

revoke all on function public.jobsy_firm_stats() from public;
grant execute on function public.jobsy_firm_stats() to anon, authenticated;


-- ------------------------------------------------------------
-- 7) Administrácia
--    Admin = profil s rolou 'admin', ktorý nie je zablokovaný.
--    Pravidlá nižšie pridávajú adminovi práva navyše; práva
--    ostatných používateľov sa tým nemenia.
-- ------------------------------------------------------------
create or replace function public.jobsy_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.profiles
     where id = auth.uid() and role = 'admin' and not coalesce(blocked, false));
$$;
revoke all on function public.jobsy_is_admin() from public;
grant execute on function public.jobsy_is_admin() to anon, authenticated;

-- admin smie čítať a upravovať ponuky, prihlášky a profily všetkých
drop policy if exists jobsy_admin_all on public.jobs;
create policy jobsy_admin_all on public.jobs for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
drop policy if exists jobsy_admin_all on public.applications;
create policy jobsy_admin_all on public.applications for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
drop policy if exists jobsy_admin_all on public.profiles;
create policy jobsy_admin_all on public.profiles for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
-- správy: admin môže posielať (aj hromadne) a mazať; čítať cudzie konverzácie nie
drop policy if exists jobsy_admin_msg_insert on public.messages;
create policy jobsy_admin_msg_insert on public.messages for insert to authenticated
  with check ((select public.jobsy_is_admin()) and sender_id = auth.uid());
drop policy if exists jobsy_admin_msg_delete on public.messages;
create policy jobsy_admin_msg_delete on public.messages for delete to authenticated
  using ((select public.jobsy_is_admin()));

-- ochrana rolí: admina nevytvorí registrácia a rolu/blokovanie mení len admin
create or replace function public.jobsy_profile_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.role = 'admin' then
      new.role := 'worker';
    end if;
    return new;
  end if;
  if (new.role is distinct from old.role or new.blocked is distinct from old.blocked)
     and coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.jobsy_is_admin() then
    raise exception 'Rolu a blokovanie môže meniť len admin.';
  end if;
  if old.role = 'admin' and auth.uid() = old.id
     and (new.role is distinct from 'admin' or coalesce(new.blocked, false)) then
    raise exception 'Sám sebe rolu admina neodoberieš ani sa nezablokuješ.';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.jobsy_profile_guard();

-- e-maily a posledné prihlásenie (len pre admina)
create or replace function public.jobsy_admin_users() returns json
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.jobsy_is_admin() then
    raise exception 'Len pre admina.';
  end if;
  return (select coalesce(json_agg(json_build_object(
            'id', u.id, 'email', u.email, 'created', u.created_at,
            'last', u.last_sign_in_at, 'confirmed', u.email_confirmed_at is not null)), '[]'::json)
            from auth.users u);
end $$;
revoke all on function public.jobsy_admin_users() from public;
revoke execute on function public.jobsy_admin_users() from anon;
grant execute on function public.jobsy_admin_users() to authenticated;

-- úplné zmazanie účtu: správy, prihlášky, ponuky, profil aj prihlasovací účet
create or replace function public.jobsy_admin_delete_user(uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.jobsy_is_admin() then
    raise exception 'Len pre admina.';
  end if;
  if uid = auth.uid() then
    raise exception 'Sám seba zmazať nemôžeš.';
  end if;
  if exists (select 1 from public.profiles where id = uid and role = 'admin') then
    raise exception 'Admina zmazať nemôžeš — najprv mu zmeň rolu.';
  end if;
  delete from public.messages where sender_id = uid or receiver_id = uid;
  delete from public.applications
   where worker_id = uid or job_id in (select id from public.jobs where company_id = uid);
  delete from public.jobs where company_id = uid;
  delete from public.profiles where id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.jobsy_admin_delete_user(uuid) from public;
revoke execute on function public.jobsy_admin_delete_user(uuid) from anon;
grant execute on function public.jobsy_admin_delete_user(uuid) to authenticated;

-- nastavenia webu (napr. oznam): čítať môže každý, meniť len admin
create table if not exists public.site_settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists site_settings_read on public.site_settings;
create policy site_settings_read on public.site_settings for select
  to anon, authenticated using (true);
drop policy if exists site_settings_admin on public.site_settings;
create policy site_settings_admin on public.site_settings for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

-- záznam zmien, ktoré urobil admin
create table if not exists public.admin_log (
  id       bigserial primary key,
  at       timestamptz not null default now(),
  admin_id uuid default auth.uid(),
  action   text not null,
  target   text,
  detail   jsonb
);
alter table public.admin_log enable row level security;
drop policy if exists admin_log_read on public.admin_log;
create policy admin_log_read on public.admin_log for select to authenticated
  using ((select public.jobsy_is_admin()));
drop policy if exists admin_log_write on public.admin_log;
create policy admin_log_write on public.admin_log for insert to authenticated
  with check ((select public.jobsy_is_admin()) and admin_id = auth.uid());
grant select, insert on public.admin_log to authenticated;
grant usage on sequence public.admin_log_id_seq to authenticated;

-- ------------------------------------------------------------
-- 8) Overenie firiem a ochrana pred podvodnými ponukami
--    IČO zadá firma, Jobsy ho skontroluje v registri právnických
--    osôb (RPO) a admin potvrdí, že za firmu naozaj koná ona.
--    Odznak „Overená firma“ nastaví len admin.
-- ------------------------------------------------------------
alter table public.profiles add column if not exists ico      text;
alter table public.profiles add column if not exists ico_ok   boolean not null default false;
alter table public.profiles add column if not exists ico_name text;
alter table public.profiles add column if not exists ico_at   timestamptz;
alter table public.profiles add column if not exists ico_req  timestamptz;

-- údaje o overení môže priamo meniť len admin; firma len cez jobsy_set_ico
-- (funkcia schválne nie je security definer — current_user je ten, kto mení)
create or replace function public.jobsy_ico_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and not public.jobsy_is_admin() then
    if tg_op = 'INSERT' then
      new.ico := null; new.ico_ok := false; new.ico_name := null;
      new.ico_at := null; new.ico_req := null;
    elsif (new.ico, new.ico_ok, new.ico_name, new.ico_at, new.ico_req)
          is distinct from (old.ico, old.ico_ok, old.ico_name, old.ico_at, old.ico_req) then
      raise exception 'Overenie firmy potvrdzuje len Jobsy.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_ico_guard on public.profiles;
create trigger profiles_ico_guard before insert or update on public.profiles
  for each row execute function public.jobsy_ico_guard();

-- firma zadá (alebo zmení) IČO → overenie sa zruší a čaká na admina
create or replace function public.jobsy_set_ico(p_ico text) returns json
language plpgsql security definer set search_path = public as $$
declare
  v text := upper(regexp_replace(coalesce(p_ico, ''), '\s', '', 'g'));
  r public.profiles;
begin
  select * into r from public.profiles where id = auth.uid();
  if r.id is null or r.role <> 'company' then
    raise exception 'IČO môže zadať len firma.';
  end if;
  if v = '' then
    v := null;
  elsif v ~ '^[0-9]{6,8}$' then
    v := lpad(v, 8, '0');
  elsif v !~ '^[A-Z0-9./-]{4,20}$' then
    raise exception 'Skontroluj IČO — slovenské má 8 číslic.';
  end if;
  if v is not distinct from r.ico then
    return json_build_object('ico', r.ico, 'ok', r.ico_ok, 'req', r.ico_req);
  end if;
  if r.ico_req is not null and r.ico_req > now() - interval '30 seconds' then
    raise exception 'Skús to znova o chvíľu.';
  end if;
  update public.profiles
     set ico = v, ico_ok = false, ico_name = null, ico_at = null,
         ico_req = case when v is null then null else now() end
   where id = r.id;
  return json_build_object('ico', v, 'ok', false,
                           'req', case when v is null then null else now() end);
end $$;
revoke all on function public.jobsy_set_ico(text) from public;
revoke execute on function public.jobsy_set_ico(text) from anon;
grant execute on function public.jobsy_set_ico(text) to authenticated;

-- verejný zoznam overených firiem (len id, názov z registra, IČO a dátum)
-- + účty adminov ('j'): inzeráty, ktoré pridal a spravuje priamo Jobsy
create or replace function public.jobsy_verified_firms() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x), '[]'::json) from (
    select json_build_object('c', id, 'n', ico_name, 'i', ico, 'd', ico_at::date) as x
      from public.profiles
     where role = 'company' and ico_ok and not coalesce(blocked, false)
    union all
    select json_build_object('c', id, 'j', true)
      from public.profiles
     where role = 'admin' and not coalesce(blocked, false)
  ) s;
$$;
revoke all on function public.jobsy_verified_firms() from public;
grant execute on function public.jobsy_verified_firms() to anon, authenticated;

-- nahlásenie ponuky (môže aj neprihlásený návštevník), vidí len admin
create table if not exists public.reports (
  id       bigserial primary key,
  at       timestamptz not null default now(),
  job_id   bigint references public.jobs(id) on delete cascade,
  reporter uuid default auth.uid(),
  reason   text not null check (reason in ('platba', 'firma', 'udaje', 'diskriminacia', 'ine')),
  note     text check (char_length(note) <= 600),
  done     boolean not null default false
);
alter table public.reports enable row level security;
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to anon, authenticated
  with check (not done and (reporter is null or reporter = auth.uid()));
drop policy if exists reports_admin on public.reports;
create policy reports_admin on public.reports for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
grant insert on public.reports to anon, authenticated;
grant select, update, delete on public.reports to authenticated;
grant usage on sequence public.reports_id_seq to anon, authenticated;

-- ochrana pred zahltením: najviac 10 nahlásení jednej ponuky za hodinu
create or replace function public.jobsy_report_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reports
       where job_id = new.job_id and at > now() - interval '1 hour') >= 10 then
    raise exception 'Túto ponuku už nahlásilo viac ľudí — pozrieme sa na ňu.';
  end if;
  new.at := now();
  new.done := false;
  return new;
end $$;
drop trigger if exists reports_limit on public.reports;
create trigger reports_limit before insert on public.reports
  for each row execute function public.jobsy_report_limit();

-- podozrivé formulácie v inzeráte → značka pre admina (ponuku neblokuje)
alter table public.jobs add column if not exists flags text[] not null default '{}';

create or replace function public.jobsy_flags_for(t text) returns text[]
language plpgsql immutable as $$
declare f text[] := '{}';
begin
  -- „bez poplatkov“, „žiadne poplatky“ a pod. nie sú podozrivé
  t := regexp_replace(coalesce(t, ''), '(bez|žiadn[a-zéýáí]*|nijak[a-zéýáí]*)\s+([a-zá-ž]+\s+)?poplat[a-zá-ž]*', ' ', 'gi');
  if t ~* '(poplat|kauci|platb[aeuy] vopred|vopred (za)?plat|zaplatíš|zaplatíte|uhradíš|uhradíte|vratn[áú] zálo|školenie za \d|za školenie)' then
    f := f || 'platba'::text;
  end if;
  if t ~* '(whats ?app|telegram|\ysignal\y|viber|wa\.me/|t\.me/)' then
    f := f || 'chat'::text;
  end if;
  if t ~* '(kryptomen|krypto ?men|\ycrypto|bitcoin|forex|binárn[a-zé]* opci)' then
    f := f || 'investicie'::text;
  end if;
  if t ~* '(rodné číslo|číslo (bankového |tvojho |vášho )?účtu|kópi[ua] (občian|pasu|dokladu)|fotk[ua] (občian|dokladu)|číslo karty)' then
    f := f || 'udaje'::text;
  end if;
  if t ~* '(ľahk[éý] peniaze|rýchl[eyý] (zárobok|peniaze)|bez námahy|pasívn[yý] príjem)' then
    f := f || 'sluby'::text;
  end if;
  return f;
end $$;

create or replace function public.jobsy_job_flags() returns trigger
language plpgsql set search_path = public as $$
begin
  new.flags := public.jobsy_flags_for(concat_ws(' ', new.title, new.descr, new.tasks, new.req,
                                                new.perks, new.pay, new.when_txt, new.start_txt));
  return new;
end $$;
drop trigger if exists jobs_flags on public.jobs;
create trigger jobs_flags before insert or update on public.jobs
  for each row execute function public.jobsy_job_flags();

-- značky aj pre už existujúce ponuky
update public.jobs set flags = public.jobsy_flags_for(concat_ws(' ', title, descr, tasks, req,
                                                      perks, pay, when_txt, start_txt));

-- ------------------------------------------------------------
-- 9) Registrácia: falošné e-maily a nepotvrdené účty
--    a) zoznam zakázaných domén (jednorazové schránky + vlastné),
--    b) kontrola pri registrácii (Auth Hook „Before User Created“) —
--       zapína sa v Authentication → Auth Hooks, viď NASADENIE.md,
--    c) do čísel na webe sa rátajú len účty s potvrdeným e-mailom,
--    d) bez potvrdeného e-mailu sa nedá prihlásiť na ponuku,
--       pridať ponuku ani písať správy (poistka v databáze).
-- ------------------------------------------------------------
create table if not exists public.signup_blocked_domains (
  domain text primary key check (domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  reason text,
  at     timestamptz not null default now()
);
alter table public.signup_blocked_domains enable row level security;
drop policy if exists blocked_domains_admin on public.signup_blocked_domains;
create policy blocked_domains_admin on public.signup_blocked_domains for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
grant select, insert, update, delete on public.signup_blocked_domains to authenticated;
-- kontrolu pri registrácii spúšťa Supabase Auth pod rolou supabase_auth_admin
grant usage on schema public to supabase_auth_admin;
grant select on public.signup_blocked_domains to supabase_auth_admin;
drop policy if exists blocked_domains_auth on public.signup_blocked_domains;
create policy blocked_domains_auth on public.signup_blocked_domains for select to supabase_auth_admin
  using (true);

insert into public.signup_blocked_domains (domain, reason)
select d, 'jednorazová schránka' from unnest(array[
  'mailinator.com','mailinator.net','mailinator2.com','guerrillamail.com','guerrillamail.net',
  'guerrillamail.org','guerrillamail.biz','guerrillamailblock.com','sharklasers.com','grr.la',
  'spam4.me','10minutemail.com','10minutemail.net','temp-mail.org','temp-mail.io','tempmail.com',
  'tempmail.net','tempmail.dev','tempmailo.com','tmpmail.org','tmpmail.net','tempinbox.com',
  'yopmail.com','yopmail.fr','yopmail.net','trashmail.com','trashmail.de','trash-mail.com',
  'getnada.com','nada.email','dispostable.com','maildrop.cc','mailnesia.com','mintemail.com',
  'mohmal.com','emailondeck.com','fakeinbox.com','throwawaymail.com','burnermail.io',
  'spamgourmet.com','mailcatch.com','mytemp.email','tempr.email','discard.email','moakt.com',
  'emailfake.com','fakemail.net','inboxkitten.com','mail.tm','mail.gw','minuteinbox.com',
  '1secmail.com','1secmail.org','1secmail.net','harakirimail.com','spambox.us','mailpoof.com',
  'jetable.org','crazymailing.com','dropmail.me','emltmp.com','tmail.ws','mailsac.com',
  'wegwerfmail.de','einrot.com','cuvox.de','armyspy.com','dayrep.com','fleckens.hu','gustr.com',
  'jourrapide.com','rhyta.com','superrito.com','teleworm.us','anonbox.net','byom.de',
  'tempail.com','tempmailaddress.com','email-temp.com','luxusmail.org','inboxbear.com'
]) d
on conflict (domain) do nothing;

-- kontrola pri registrácii (Auth Hook). Nekontroluje heslo ani doklady —
-- len či adresa a meno nie sú zjavne vymyslené. Pri chybe registráciu nezablokuje.
create or replace function public.jobsy_hook_signup(event jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  em   text := lower(btrim(coalesce(event->'user'->>'email', '')));
  meta jsonb := coalesce(event->'user'->'user_metadata', '{}'::jsonb);
  rola text := coalesce(meta->>'role', 'worker');
  meno text := translate(lower(btrim(coalesce(meta->>'name', ''))),
                         'áäčďéěíĺľňóôöŕřšťúůüýž', 'aacdeeillnooorrstuuuyz');
  lokal text; dom text; znacka text; casti text[];
  zle constant text[] := array['kokot','kokoti','kokotko','pica','pici','picus','picovina','picovinu',
    'kurva','kurvy','kurvo','jebat','jebem','jebnuty','jebko','chuj','chuju','debil','debilko','kreten',
    'hovno','sracka','buzerant','buzna','curak','zmrd','fuck','fucker','fuckyou','shit','asshole',
    'bitch','penis','vagina','test','testik','tester','asdf','asdfgh','qwerty','qwertz','xxx',
    'fake','spam','nobody','noreply','neexistuje','nikto','blabla','aaa','abc','abcd'];
  chyba constant text := 'Použi prosím svoj skutočný e-mail a meno — na falošnú adresu ti nepríde potvrdenie a účet nebude fungovať.';
begin
  if em = '' then
    return '{}'::jsonb;
  end if;
  if em !~ '^[a-z0-9._%+''-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400,
      'message', 'Skontroluj e-mailovú adresu.'));
  end if;
  lokal := split_part(em, '@', 1);
  dom   := split_part(em, '@', 2);
  casti := string_to_array(dom, '.');
  znacka := casti[greatest(array_length(casti, 1) - 1, 1)];
  if dom ~ '(^|\.)(example\.(com|org|net)|test|invalid|localhost|local)$'
     or exists (select 1 from public.signup_blocked_domains b
                 where dom = b.domain or dom like '%.' || b.domain) then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400,
      'message', 'Na túto e-mailovú adresu sa registrovať nedá. Použi svoju bežnú schránku (napr. Gmail, Azet, Outlook).'));
  end if;
  -- celá adresa alebo celé meno z nezmyselných slov (jan.kokot@… prejde, kokot@kokot.com nie)
  if (select bool_and(x = any(zle)) from unnest(regexp_split_to_array(lokal, '[^a-z0-9]+')) x where x <> '')
     or znacka = any(zle)
     or lokal ~ '^(.)\1+$' or znacka ~ '^(.)\1+$'
     or (meno <> '' and (select bool_and(x = any(zle)) from unnest(regexp_split_to_array(meno, '[^a-z0-9]+')) x where x <> ''))
  then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400, 'message', chyba));
  end if;
  if rola not in ('worker', 'company') then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400,
      'message', 'Neplatný typ účtu.'));
  end if;
  return '{}'::jsonb;
exception when others then
  return '{}'::jsonb;
end $$;
revoke all on function public.jobsy_hook_signup(jsonb) from public;
revoke execute on function public.jobsy_hook_signup(jsonb) from anon, authenticated;
grant execute on function public.jobsy_hook_signup(jsonb) to supabase_auth_admin;

-- čísla na úvodnej stránke: len účty s potvrdeným e-mailom
create or replace function public.jobsy_stats()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'jobs',  (select count(*) from public.jobs where active = true),
    'users', (select count(*) from public.profiles p join auth.users u on u.id = p.id
               where p.role = 'worker' and u.email_confirmed_at is not null),
    'firms', (select count(*) from public.profiles p join auth.users u on u.id = p.id
               where p.role = 'company' and u.email_confirmed_at is not null)
  );
$$;
revoke all on function public.jobsy_stats() from public;
grant execute on function public.jobsy_stats() to anon, authenticated;

-- poistka: bez potvrdeného e-mailu nič nevloží (ani keby sa potvrdzovanie vypol)
create or replace function public.jobsy_email_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null);
$$;
revoke all on function public.jobsy_email_ok() from public;
revoke execute on function public.jobsy_email_ok() from anon;
grant execute on function public.jobsy_email_ok() to authenticated;

drop policy if exists jobsy_need_email on public.applications;
create policy jobsy_need_email on public.applications as restrictive for insert to authenticated
  with check ((select public.jobsy_email_ok()));
drop policy if exists jobsy_need_email on public.jobs;
create policy jobsy_need_email on public.jobs as restrictive for insert to authenticated
  with check ((select public.jobsy_email_ok()));
drop policy if exists jobsy_need_email on public.messages;
create policy jobsy_need_email on public.messages as restrictive for insert to authenticated
  with check ((select public.jobsy_email_ok()));

-- ------------------------------------------------------------
-- 10) Profil uchádzača a „Firmy ma môžu osloviť“
--     Údaje sú v samostatnej tabuľke: vidí ich len uchádzač sám a admin.
--     Firmy ich dostanú len cez jobsy_kandidati — a to iba od ľudí,
--     ktorí si oslovenie zapli a majú potvrdený e-mail. E-mail nikdy.
-- ------------------------------------------------------------
create table if not exists public.worker_profiles (
  id         uuid primary key references public.profiles(id) on delete cascade,
  otvoreny   boolean not null default false,
  bio        text check (char_length(bio) <= 600),
  zrucnosti  text check (char_length(zrucnosti) <= 300),
  jazyky     text check (char_length(jazyky) <= 120),
  vodicak    text check (char_length(vodicak) <= 40),
  dostupnost text check (char_length(dostupnost) <= 120),
  hladam     text[] not null default '{}' check (cardinality(hladam) <= 6),
  updated_at timestamptz not null default now()
);
alter table public.worker_profiles enable row level security;
drop policy if exists worker_profiles_own on public.worker_profiles;
create policy worker_profiles_own on public.worker_profiles for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid()
              and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'worker'));
drop policy if exists worker_profiles_admin on public.worker_profiles;
create policy worker_profiles_admin on public.worker_profiles for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
grant select, insert, update, delete on public.worker_profiles to authenticated;

create or replace function public.jobsy_wp_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists worker_profiles_touch on public.worker_profiles;
create trigger worker_profiles_touch before insert or update on public.worker_profiles
  for each row execute function public.jobsy_wp_touch();

-- vyhľadávanie kandidátov pre firmy (a admina)
create or replace function public.jobsy_kandidati(p_cat text default null, p_city text default null, p_q text default null)
returns table(id uuid, name text, city text, bio text, zrucnosti text, jazyky text, vodicak text,
              dostupnost text, hladam text[], updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.city, w.bio, w.zrucnosti, w.jazyky, w.vodicak, w.dostupnost, w.hladam, w.updated_at
    from public.worker_profiles w
    join public.profiles p on p.id = w.id
    join auth.users u on u.id = p.id
   where w.otvoreny
     and p.role = 'worker' and not coalesce(p.blocked, false)
     and u.email_confirmed_at is not null
     and exists (select 1 from public.profiles ja
                  where ja.id = auth.uid() and ja.role in ('company', 'admin') and not coalesce(ja.blocked, false))
     and (coalesce(p_cat, '') = '' or p_cat = any(w.hladam))
     and (coalesce(p_city, '') = '' or p.city = p_city)
     and (coalesce(p_q, '') = '' or concat_ws(' ', p.name, w.bio, w.zrucnosti, w.jazyky, w.vodicak, w.dostupnost,
                                              array_to_string(w.hladam, ' ')) ilike '%' || p_q || '%')
   order by w.updated_at desc
   limit 100;
$$;
revoke all on function public.jobsy_kandidati(text, text, text) from public;
revoke execute on function public.jobsy_kandidati(text, text, text) from anon;
grant execute on function public.jobsy_kandidati(text, text, text) to authenticated;

-- ------------------------------------------------------------
-- 11) Strážca ponúk — e-mail raz denne, keď pribudne ponuka podľa filtra
--     Uchádzač si uloží najviac 5 strážcov. E-maily posiela /api/straz (Vercel cron)
--     cez funkciu jobsy_straz_davka, ktorá pustí len volajúceho s tajným kľúčom.
--     Kľúč NIE JE v tomto súbore — vloží sa raz zvlášť (pozri NASADENIE.md).
-- ------------------------------------------------------------
create table if not exists public.job_alerts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  cat          text check (char_length(cat) <= 60),
  city         text check (char_length(city) <= 40),
  km           int  not null default 0 check (km in (0, 30, 50, 100)),
  typ          text check (char_length(typ) <= 40),
  q            text check (char_length(q) <= 60),
  active       boolean not null default true,
  token        uuid not null default gen_random_uuid() unique,
  created_at   timestamptz not null default now(),
  last_sent_at timestamptz not null default now()
);
create index if not exists job_alerts_user on public.job_alerts(user_id);
alter table public.job_alerts enable row level security;
drop policy if exists job_alerts_own on public.job_alerts;
create policy job_alerts_own on public.job_alerts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists job_alerts_admin on public.job_alerts;
create policy job_alerts_admin on public.job_alerts for all to authenticated
  using ((select public.jobsy_is_admin())) with check ((select public.jobsy_is_admin()));
grant select, insert, update, delete on public.job_alerts to authenticated;

-- token, dátumy a vlastník sa nedajú nastaviť z prehliadača; najviac 5 strážcov
create or replace function public.jobsy_alert_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.token := gen_random_uuid();
      new.created_at := now();
      new.last_sent_at := now();
      if (select count(*) from public.job_alerts where user_id = new.user_id) >= 5 then
        raise exception 'Najviac 5 strážcov ponúk.';
      end if;
    else
      new.token := old.token;
      new.user_id := old.user_id;
      new.created_at := old.created_at;
      new.last_sent_at := case when new.active and not old.active then now() else old.last_sent_at end;
    end if;
  end if;
  new.q := nullif(btrim(new.q), '');
  return new;
end $$;
drop trigger if exists job_alerts_guard on public.job_alerts;
create trigger job_alerts_guard before insert or update on public.job_alerts
  for each row execute function public.jobsy_alert_guard();

-- tajné hodnoty (len pre funkcie security definer; prehliadač ich nevidí)
create table if not exists public.jobsy_tajne (k text primary key, v text not null);
alter table public.jobsy_tajne enable row level security;
revoke all on public.jobsy_tajne from anon, authenticated;

create or replace function public.jobsy_straz_ok(p_token text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(char_length(p_token) >= 32
         and exists (select 1 from public.jobsy_tajne where k = 'straz' and v = p_token), false);
$$;
revoke all on function public.jobsy_straz_ok(text) from public, anon, authenticated;

-- dávka pre odoslanie: aktívni strážcovia potvrdených uchádzačov + nové ponuky
create or replace function public.jobsy_straz_davka(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  od timestamptz;
  a jsonb;
  j jsonb;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', x.id, 'cat', x.cat, 'city', x.city, 'km', x.km, 'typ', x.typ, 'q', x.q,
           'token', x.token, 'od', x.last_sent_at, 'email', u.email, 'meno', p.name)), '[]'::jsonb),
         min(x.last_sent_at)
    into a, od
    from public.job_alerts x
    join public.profiles p on p.id = x.user_id
    join auth.users u on u.id = x.user_id
   where x.active and u.email_confirmed_at is not null and not coalesce(p.blocked, false);
  od := greatest(coalesce(od, now()), now() - interval '7 days');
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', b.id, 'title', b.title, 'company', b.company_name, 'cat', b.cat, 'city', b.city,
           'type', b.type, 'pay', b.pay, 'descr', left(b.descr, 400), 'created_at', b.created_at)
           order by b.created_at desc), '[]'::jsonb)
    into j
    from (select * from public.jobs where active and created_at > od order by created_at desc limit 300) b;
  return jsonb_build_object('alerts', a, 'jobs', j, 'od', od);
end $$;
revoke all on function public.jobsy_straz_davka(text) from public;
grant execute on function public.jobsy_straz_davka(text) to anon, authenticated;

create or replace function public.jobsy_straz_hotovo(p_token text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  update public.job_alerts set last_sent_at = now() where id = any(p_ids);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jobsy_straz_hotovo(text, bigint[]) from public;
grant execute on function public.jobsy_straz_hotovo(text, bigint[]) to anon, authenticated;

-- odhlásenie jedným klikom z e-mailu (bez prihlásenia, len s tokenom z e-mailu)
create or replace function public.jobsy_straz_odhlas(p_t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.job_alerts set active = false where token = p_t;
  return found;
end $$;
revoke all on function public.jobsy_straz_odhlas(uuid) from public;
grant execute on function public.jobsy_straz_odhlas(uuid) to anon, authenticated;

-- ------------------------------------------------------------
-- 12) Upozornenia v telefóne (web push)
--     Prehliadač uloží odber cez jobsy_push_uloz. Komu a čo poslať, zistí len server
--     (/api/push) s tajným kľúčom — odbery ostatných ľudí nikdy nejdú do prehliadača.
-- ------------------------------------------------------------
create table if not exists public.push_subs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  endpoint   text not null unique check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
  p256dh     text not null check (char_length(p256dh) <= 200),
  auth       text not null check (char_length(auth) <= 100),
  ua         text check (char_length(ua) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user on public.push_subs(user_id);
alter table public.push_subs enable row level security;
drop policy if exists push_subs_own on public.push_subs;
create policy push_subs_own on public.push_subs for select to authenticated using (user_id = auth.uid());
drop policy if exists push_subs_admin on public.push_subs;
create policy push_subs_admin on public.push_subs for select to authenticated using ((select public.jobsy_is_admin()));
revoke insert, update, delete on public.push_subs from anon, authenticated;
grant select on public.push_subs to authenticated;

-- uloženie odberu (zariadenie mohol predtým používať iný účet → odber prejde na teraz prihláseného)
create or replace function public.jobsy_push_uloz(p_endpoint text, p_p256dh text, p_auth text, p_ua text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  if p_endpoint is null or p_endpoint not like 'https://%' then raise exception 'Neplatný odber.'; end if;
  delete from public.push_subs where endpoint = p_endpoint;
  if (select count(*) from public.push_subs where user_id = auth.uid()) >= 10 then
    delete from public.push_subs where id = (select min(id) from public.push_subs where user_id = auth.uid());
  end if;
  insert into public.push_subs(user_id, endpoint, p256dh, auth, ua)
  values (auth.uid(), p_endpoint, left(p_p256dh, 200), left(p_auth, 100), left(p_ua, 200));
  return true;
end $$;
revoke all on function public.jobsy_push_uloz(text, text, text, text) from public, anon;
grant execute on function public.jobsy_push_uloz(text, text, text, text) to authenticated;

create or replace function public.jobsy_push_zrus(p_endpoint text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid();
  return found;
end $$;
revoke all on function public.jobsy_push_zrus(text) from public, anon;
grant execute on function public.jobsy_push_zrus(text) to authenticated;

-- každá udalosť sa oznámi najviac raz (ochrana proti opakovanému volaniu)
create table if not exists public.push_sent (typ text not null, id bigint not null, at timestamptz not null default now(), primary key (typ, id));
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;

-- pre server: komu poslať upozornenie (overí, že udalosť naozaj spravil p_od)
create or replace function public.jobsy_push_ciel(p_token text, p_od uuid, p_typ text, p_id bigint)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  komu uuid; nadpis text; text_ text; url text; tag text;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  if p_typ = 'msg' then
    select m.receiver_id, coalesce(p.name, 'Jobsy'), left(m.body, 140)
      into komu, nadpis, text_
      from public.messages m join public.profiles p on p.id = m.sender_id
     where m.id = p_id and m.sender_id = p_od and m.created_at > now() - interval '10 minutes';
    url := '/app.html?tab=chat'; tag := 'chat-' || p_od;
  elsif p_typ = 'prihlaska' then
    select j.company_id, 'Nová prihláška', coalesce(p.name, 'Uchádzač') || ' · ' || j.title
      into komu, nadpis, text_
      from public.applications a
      join public.jobs j on j.id = a.job_id
      join public.profiles p on p.id = a.worker_id
     where a.id = p_id and a.worker_id = p_od and a.created_at > now() - interval '10 minutes';
    url := '/app.html?tab=jobs'; tag := 'prihlasky';
  end if;
  if komu is null or komu = p_od or exists (select 1 from public.profiles where id = komu and coalesce(blocked, false)) then
    return jsonb_build_object('subs', '[]'::jsonb);
  end if;
  delete from public.push_sent where at < now() - interval '1 day';
  insert into public.push_sent(typ, id) values (p_typ, p_id) on conflict do nothing;
  if not found then
    return jsonb_build_object('subs', '[]'::jsonb, 'uz', true);
  end if;
  return jsonb_build_object(
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                        from public.push_subs s where s.user_id = komu), '[]'::jsonb),
    'title', nadpis, 'body', text_, 'url', url, 'tag', tag);
end $$;
revoke all on function public.jobsy_push_ciel(text, uuid, text, bigint) from public;
grant execute on function public.jobsy_push_ciel(text, uuid, text, bigint) to anon, authenticated;

create or replace function public.jobsy_push_mrtve(p_token text, p_endpoints text[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  delete from public.push_subs where endpoint = any(p_endpoints);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jobsy_push_mrtve(text, text[]) from public;
grant execute on function public.jobsy_push_mrtve(text, text[]) to anon, authenticated;

-- ------------------------------------------------------------
-- Kontrola — tu uvidíš skutočné počty z databázy
-- ------------------------------------------------------------
select public.jobsy_stats() as kontrola,
       public.jobsy_auto_close() as uzavrete_po_7_dnoch,
       (select count(*) from public.profiles where ico_ok) as overene_firmy,
       (select count(*) from auth.users where email_confirmed_at is null) as nepotvrdene_ucty,
       (select string_agg(c.relname || case when c.relrowsecurity then ' ✓' else ' ✗' end, ', ' order by c.relname)
          from pg_class c
         where c.relnamespace = 'public'::regnamespace
           and c.relname in ('jobs', 'applications', 'profiles', 'messages', 'reports', 'signup_blocked_domains', 'worker_profiles', 'job_alerts', 'jobsy_tajne', 'push_subs', 'push_sent')) as ochrana_tabuliek;
