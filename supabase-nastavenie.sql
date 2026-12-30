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
    select j.company_id, 'Nová prihláška',
           case when a.anonym and a.odhalene_at is null then 'Anonymný uchádzač'
                else coalesce(p.name, 'Uchádzač') end || ' · ' || j.title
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

-- ------------------------------------------------------------
-- 19) Profil uchádzača pri prihláške — firma vidí profil ľudí,
--     ktorí sa prihlásili na JEJ ponuky (tak to hovorí aj Ochrana súkromia, čl. 4).
--     Anonymné prihlášky bez „Mám záujem“ ide cez jobsy_anonymne (bez mena).
--     Kandidáti: filter „Iné mesto“ nájde aj ľudí s vlastným mestom (napr. Senec).
-- ------------------------------------------------------------
create or replace function public.jobsy_profily_prihlasok()
returns table(app_id bigint, bio text, zrucnosti text, jazyky text, vodicak text, dostupnost text,
              hladam text[], upravene timestamptz, clen_od timestamptz, prihlasok_u_nas int)
language sql stable security definer set search_path = public as $$
  select a.id, w.bio, w.zrucnosti, w.jazyky, w.vodicak, w.dostupnost, coalesce(w.hladam, '{}'), w.updated_at, p.created_at,
         (select count(*)::int from public.applications a2 join public.jobs j2 on j2.id = a2.job_id
           where a2.worker_id = a.worker_id and j2.company_id = auth.uid())
    from public.applications a
    join public.jobs j on j.id = a.job_id
    join public.profiles p on p.id = a.worker_id
    left join public.worker_profiles w on w.id = a.worker_id
   where j.company_id = auth.uid()
     and (not coalesce(a.anonym, false) or a.odhalene_at is not null)
   order by a.created_at desc
   limit 500;
$$;
revoke all on function public.jobsy_profily_prihlasok() from public, anon;
grant execute on function public.jobsy_profily_prihlasok() to authenticated;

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
     and (coalesce(p_city, '') = '' or p.city = p_city
          or (p_city = 'Iné mesto' and coalesce(p.city, '') not in
              ('', 'Bratislava', 'Trnava', 'Trenčín', 'Nitra', 'Žilina', 'B. Bystrica', 'Prešov', 'Košice', 'Remote')))
     and (coalesce(p_q, '') = '' or concat_ws(' ', p.name, p.city, w.bio, w.zrucnosti, w.jazyky, w.vodicak, w.dostupnost,
                                              array_to_string(w.hladam, ' ')) ilike '%' || p_q || '%')
   order by w.updated_at desc
   limit 100;
$$;
revoke all on function public.jobsy_kandidati(text, text, text) from public;
revoke execute on function public.jobsy_kandidati(text, text, text) from anon;
grant execute on function public.jobsy_kandidati(text, text, text) to authenticated;

-- ------------------------------------------------------------
-- 20) Pevná search_path pre pomocné (triggerové) funkcie — Security Advisor
--     „Function Search Path Mutable“. Správanie sa nemení.
-- ------------------------------------------------------------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure sig
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and p.proname in ('jobsy_wp_touch','jobsy_pen_limit','jobsy_skuska_kontrola','jobsy_termin',
                                'jobsy_app_anonym_guard','jobsy_pay_check','jobsy_app_decided','jobsy_flags_for')
              and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
  loop
    execute format('alter function %s set search_path = public', f.sig);
  end loop;
end $$;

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
           and c.relname in ('jobs', 'applications', 'profiles', 'messages', 'reports', 'signup_blocked_domains', 'worker_profiles', 'job_alerts', 'jobsy_tajne', 'push_subs', 'push_sent',
                             'penazenka', 'penazenka_ulava', 'skusky', 'skusky_rez', 'surne', 'surne_poslane', 'recenzie',
                             'upozornenia_nastavenia', 'email_odoslane', 'odbery', 'navrhy_ponuk', 'penazenka_dohody', 'praca_teraz', 'ulozene', 'ponuky_overenie',
                             'plan_zmien', 'penazenka_ciel', 'hodiny_potvrdenie', 'vlastne_odpovede', 'doverene_firmy', 'ponuky_kontrola')) as ochrana_tabuliek;

-- ------------------------------------------------------------
-- 21) Strážca ponúk bez registrácie (len e-mail) a návrhy ponúk od firiem bez účtu
--     Zápis a potvrdenie idú cez server (/api/odber, /api/navrh) s tajným tokenom
--     (jobsy_tajne, k = 'straz'). Prehliadač nikdy nevidí cudzie e-maily ani tokeny.
--     Každý e-mail sa musí potvrdiť odkazom (double opt-in), inak sa nič neposiela.
-- ------------------------------------------------------------
create table if not exists public.odbery (
  id           bigint generated always as identity primary key,
  email        text not null check (char_length(email) between 5 and 200),
  cat          text check (char_length(cat) <= 60),
  city         text check (char_length(city) <= 60),
  km           int  check (km between 0 and 200),
  typ          text check (char_length(typ) <= 40),
  q            text check (char_length(q) <= 60),
  jazyk        text not null default 'sk' check (jazyk in ('sk', 'en', 'uk')),
  token        uuid not null default gen_random_uuid() unique,
  potvrdene_at timestamptz,
  last_sent_at timestamptz not null default now(),
  created_at   timestamptz not null default now()
);
create index if not exists odbery_email on public.odbery (lower(email));
alter table public.odbery enable row level security;
revoke all on public.odbery from anon, authenticated;

-- nový odber (len server): vráti token na potvrdzovací e-mail, alebo dôvod, prečo e-mail neposlať
create or replace function public.jobsy_odber_novy(p_token text, p_email text, p_cat text, p_city text,
  p_km int, p_typ text, p_q text, p_jazyk text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p_email, ''))); x record; t uuid;
  c text := nullif(btrim(coalesce(p_cat, '')), ''); m text := nullif(btrim(coalesce(p_city, '')), '');
  ty text := nullif(btrim(coalesce(p_typ, '')), ''); qq text := nullif(left(btrim(coalesce(p_q, '')), 60), '');
  j text := case when p_jazyk in ('sk', 'en', 'uk') then p_jazyk else 'sk' end;
  k int := case when coalesce(p_km, 0) between 1 and 200 then p_km else null end;
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or char_length(e) > 200 then return jsonb_build_object('stav', 'zly_email'); end if;
  delete from public.odbery where potvrdene_at is null and created_at < now() - interval '7 days';
  -- rovnaký odber už existuje
  select * into x from public.odbery o
   where lower(o.email) = e and o.cat is not distinct from c and o.city is not distinct from m
     and o.typ is not distinct from ty and o.q is not distinct from qq and o.km is not distinct from k
   order by o.potvrdene_at nulls last limit 1;
  if found then
    if x.potvrdene_at is not null then return jsonb_build_object('stav', 'uz'); end if;
    if x.created_at > now() - interval '10 minutes' then return jsonb_build_object('stav', 'caka'); end if;
    update public.odbery set created_at = now(), jazyk = j where id = x.id;
    return jsonb_build_object('stav', 'novy', 'token', x.token, 'id', x.id);
  end if;
  if (select count(*) from public.odbery where lower(email) = e) >= 5 then return jsonb_build_object('stav', 'limit'); end if;
  if (select count(*) from public.odbery where potvrdene_at is null and created_at > now() - interval '1 hour') >= 300 then
    return jsonb_build_object('stav', 'limit');
  end if;
  insert into public.odbery (email, cat, city, km, typ, q, jazyk) values (e, c, m, k, ty, qq, j) returning token into t;
  return jsonb_build_object('stav', 'novy', 'token', t);
end $$;
revoke all on function public.jobsy_odber_novy(text, text, text, text, int, text, text, text) from public;
grant execute on function public.jobsy_odber_novy(text, text, text, text, int, text, text, text) to anon, authenticated;

-- potvrdenie odkazom z e-mailu (server); prvý e-mail s ponukami príde s tým, čo pribudne odteraz
create or replace function public.jobsy_odber_potvrd(p_token text, p_t uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x record;
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  update public.odbery set potvrdene_at = coalesce(potvrdene_at, now()),
         last_sent_at = case when potvrdene_at is null then now() else last_sent_at end
   where token = p_t returning * into x;
  if not found then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'cat', x.cat, 'city', x.city, 'km', x.km, 'typ', x.typ, 'q', x.q, 'jazyk', x.jazyk);
end $$;
revoke all on function public.jobsy_odber_potvrd(text, uuid) from public;
grant execute on function public.jobsy_odber_potvrd(text, uuid) to anon, authenticated;

-- odhlásenie jedným klikom (bez prihlásenia, len s tokenom z e-mailu) — odber sa zmaže celý
create or replace function public.jobsy_odber_zrus(p_t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.odbery where token = p_t;
  return found;
end $$;
revoke all on function public.jobsy_odber_zrus(uuid) from public;
grant execute on function public.jobsy_odber_zrus(uuid) to anon, authenticated;

-- dávka pre ranný e-mail (server): potvrdené odbery + nové ponuky
create or replace function public.jobsy_odber_davka(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare od timestamptz; a jsonb; j jsonb;
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'email', o.email, 'cat', o.cat, 'city', o.city, 'km', o.km,
           'typ', o.typ, 'q', o.q, 'jazyk', o.jazyk, 'token', o.token, 'od', o.last_sent_at)), '[]'::jsonb),
         min(o.last_sent_at)
    into a, od
    from public.odbery o where o.potvrdene_at is not null;
  od := greatest(coalesce(od, now()), now() - interval '7 days');
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'title', b.title, 'company', b.company_name, 'cat', b.cat,
           'city', b.city, 'type', b.type, 'pay', b.pay, 'descr', left(b.descr, 400), 'created_at', b.created_at)
           order by b.created_at desc), '[]'::jsonb)
    into j
    from (select * from public.jobs where active and created_at > od order by created_at desc limit 300) b;
  return jsonb_build_object('odbery', a, 'jobs', j, 'od', od);
end $$;
revoke all on function public.jobsy_odber_davka(text) from public;
grant execute on function public.jobsy_odber_davka(text) to anon, authenticated;

create or replace function public.jobsy_odber_hotovo(p_token text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  update public.odbery set last_sent_at = now() where id = any(p_ids) and potvrdene_at is not null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jobsy_odber_hotovo(text, bigint[]) from public;
grant execute on function public.jobsy_odber_hotovo(text, bigint[]) to anon, authenticated;

-- ---------- návrhy ponúk od firiem bez účtu ----------
create table if not exists public.navrhy_ponuk (
  id           bigint generated always as identity primary key,
  firma        text not null check (char_length(firma) between 2 and 80),
  ico          text check (ico ~ '^[0-9]{6,8}$'),
  kontakt      text check (char_length(kontakt) <= 80),
  email        text not null check (char_length(email) between 5 and 200),
  telefon      text check (char_length(telefon) <= 30),
  title        text not null check (char_length(title) between 3 and 100),
  cat          text check (char_length(cat) <= 60),
  city         text check (char_length(city) <= 60),
  type         text check (char_length(type) <= 40),
  pay          text not null check (char_length(pay) between 1 and 40),
  when_txt     text check (char_length(when_txt) <= 120),
  descr        text not null check (char_length(descr) between 20 and 4000),
  token        uuid not null default gen_random_uuid() unique,
  stav         text not null default 'novy' check (stav in ('novy', 'potvrdeny', 'zverejneny', 'zamietnuty')),
  potvrdene_at timestamptz,
  job_id       bigint references public.jobs(id) on delete set null,
  oznamene_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists navrhy_ponuk_stav on public.navrhy_ponuk (stav, created_at desc);
alter table public.navrhy_ponuk enable row level security;
revoke all on public.navrhy_ponuk from anon, authenticated;

-- nový návrh (len server)
create or replace function public.jobsy_navrh_novy(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p->>'email', ''))); t uuid; i bigint;
  ic text := nullif(regexp_replace(coalesce(p->>'ico', ''), '\s', '', 'g'), '');
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then return jsonb_build_object('stav', 'zly_email'); end if;
  delete from public.navrhy_ponuk where stav = 'novy' and created_at < now() - interval '14 days';
  delete from public.navrhy_ponuk where stav in ('zverejneny', 'zamietnuty') and created_at < now() - interval '12 months';
  if (select count(*) from public.navrhy_ponuk where lower(email) = e and stav = 'novy' and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.navrhy_ponuk where created_at > now() - interval '1 hour') >= 60 then
    return jsonb_build_object('stav', 'limit');
  end if;
  if ic is not null and ic !~ '^[0-9]{6,8}$' then ic := null; end if;
  insert into public.navrhy_ponuk (firma, ico, kontakt, email, telefon, title, cat, city, type, pay, when_txt, descr)
  values (btrim(p->>'firma'), ic, nullif(btrim(coalesce(p->>'kontakt', '')), ''), e, nullif(btrim(coalesce(p->>'telefon', '')), ''),
          btrim(p->>'title'), nullif(p->>'cat', ''), nullif(p->>'city', ''), nullif(p->>'type', ''), btrim(p->>'pay'),
          nullif(btrim(coalesce(p->>'when_txt', '')), ''), btrim(p->>'descr'))
  returning token, id into t, i;
  return jsonb_build_object('stav', 'novy', 'token', t, 'id', i);
end $$;
revoke all on function public.jobsy_navrh_novy(text, jsonb) from public;
grant execute on function public.jobsy_navrh_novy(text, jsonb) to anon, authenticated;

-- potvrdenie e-mailu firmy (server); 'nove' = true len pri prvom potvrdení (vtedy príde upozornenie adminovi)
create or replace function public.jobsy_navrh_potvrd(p_token text, p_t uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x record; nove boolean := false;
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  select * into x from public.navrhy_ponuk where token = p_t for update;
  if not found then return jsonb_build_object('ok', false); end if;
  if x.stav = 'novy' then
    update public.navrhy_ponuk set stav = 'potvrdeny', potvrdene_at = now() where id = x.id;
    nove := true;
  end if;
  return jsonb_build_object('ok', true, 'nove', nove, 'id', x.id, 'stav', case when nove then 'potvrdeny' else x.stav end,
    'firma', x.firma, 'ico', x.ico, 'kontakt', x.kontakt, 'email', x.email, 'telefon', x.telefon, 'title', x.title,
    'cat', x.cat, 'city', x.city, 'type', x.type, 'pay', x.pay, 'when_txt', x.when_txt, 'descr', x.descr);
end $$;
revoke all on function public.jobsy_navrh_potvrd(text, uuid) from public;
grant execute on function public.jobsy_navrh_potvrd(text, uuid) to anon, authenticated;

-- administrácia: zoznam návrhov
create or replace function public.jobsy_navrhy_admin() returns setof public.navrhy_ponuk
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.jobsy_is_admin(), false) then raise exception 'Len pre admina.' using errcode = '42501'; end if;
  return query select * from public.navrhy_ponuk order by (stav = 'potvrdeny') desc, created_at desc limit 200;
end $$;
revoke all on function public.jobsy_navrhy_admin() from public, anon;
grant execute on function public.jobsy_navrhy_admin() to authenticated;

-- administrácia: zverejnený (s id ponuky) alebo zamietnutý
create or replace function public.jobsy_navrh_stav(p_id bigint, p_stav text, p_job bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.jobsy_is_admin(), false) then raise exception 'Len pre admina.' using errcode = '42501'; end if;
  if p_stav not in ('zverejneny', 'zamietnuty') then raise exception 'Neznámy stav.'; end if;
  update public.navrhy_ponuk set stav = p_stav,
         job_id = case when p_stav = 'zverejneny' then coalesce(p_job, job_id) else job_id end
   where id = p_id and stav in ('potvrdeny', 'zverejneny', 'zamietnuty');
  return found;
end $$;
revoke all on function public.jobsy_navrh_stav(bigint, text, bigint) from public, anon;
grant execute on function public.jobsy_navrh_stav(bigint, text, bigint) to authenticated;

-- server: údaje na e-mail firme „ponuka je zverejnená“ — volá sa s prihlásením admina; vydá sa len raz
create or replace function public.jobsy_navrh_oznam(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x record; jb record;
begin
  if not coalesce(public.jobsy_is_admin(), false) then raise exception 'Len pre admina.' using errcode = '42501'; end if;
  select * into x from public.navrhy_ponuk where id = p_id and stav = 'zverejneny' and oznamene_at is null and job_id is not null for update;
  if not found then return jsonb_build_object('ok', false); end if;
  select id, title into jb from public.jobs where id = x.job_id;
  if not found then return jsonb_build_object('ok', false); end if;
  update public.navrhy_ponuk set oznamene_at = now() where id = x.id;
  return jsonb_build_object('ok', true, 'email', x.email, 'firma', x.firma, 'kontakt', x.kontakt, 'job_id', jb.id, 'title', jb.title);
end $$;
revoke all on function public.jobsy_navrh_oznam(bigint) from public, anon;
grant execute on function public.jobsy_navrh_oznam(bigint) to authenticated;

-- ============================================================
-- 22) Registrácia cez Google (a Apple)
--     Účet z Googlu vznikne automaticky ako uchádzač bez mesta. Pri prvom
--     prihlásení si človek v aplikácii vyberie, či hľadá prácu alebo je firma,
--     potvrdí meno a doplní mesto. Potom sa rola už meniť nedá (len admin).
-- ============================================================

-- je to nový účet z Googlu / Apple, ktorý si ešte nič nevybral a nič nespravil?
create or replace function public.jobsy_ucet_novy(p_uid uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.profiles p join auth.users u on u.id = p.id
     where p.id = p_uid and p.role = 'worker' and nullif(btrim(p.city), '') is null
       and p.ico is null and not coalesce(p.blocked, false)
       and coalesce(u.raw_app_meta_data->>'provider', 'email') <> 'email'
       and not exists (select 1 from public.applications a where a.worker_id = p_uid)
       and not exists (select 1 from public.messages m where m.sender_id = p_uid));
$$;
revoke all on function public.jobsy_ucet_novy(uuid) from public, anon, authenticated;

-- ochrana rolí (ako v časti 5) + jediná výnimka: nedokončený účet z Googlu / Apple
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
     and not public.jobsy_is_admin()
     and not (new.role = 'company' and old.role = 'worker'
              and new.blocked is not distinct from old.blocked
              and auth.uid() = old.id and public.jobsy_ucet_novy(old.id)) then
    raise exception 'Rolu a blokovanie môže meniť len admin.';
  end if;
  if old.role = 'admin' and auth.uid() = old.id
     and (new.role is distinct from 'admin' or coalesce(new.blocked, false)) then
    raise exception 'Sám sebe rolu admina neodoberieš ani sa nezablokuješ.';
  end if;
  return new;
end $$;

-- dokončenie účtu: typ, meno / názov firmy a mesto
create or replace function public.jobsy_dokonci_ucet(p_role text, p_name text, p_city text) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare
  ja uuid := auth.uid();
  n  text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  c  text := regexp_replace(btrim(coalesce(p_city, '')), '\s+', ' ', 'g');
  k  jsonb;
begin
  if ja is null then raise exception 'Najprv sa prihlás.' using errcode = '42501'; end if;
  if not public.jobsy_ucet_novy(ja) then raise exception 'Účet už je nastavený.'; end if;
  if p_role is null or p_role not in ('worker', 'company') then raise exception 'Vyber typ účtu.'; end if;
  if char_length(n) not between 2 and 80 then raise exception 'Doplň meno alebo názov firmy.'; end if;
  if p_role = 'worker' and position(' ' in n) = 0 then raise exception 'Napíš meno aj priezvisko.'; end if;
  if char_length(c) not between 2 and 40 then raise exception 'Vyber mesto.'; end if;
  -- rovnaká kontrola vymyslených mien ako pri registrácii e-mailom
  k := public.jobsy_hook_signup(jsonb_build_object('user', jsonb_build_object(
         'email', (select email from auth.users where id = ja),
         'user_metadata', jsonb_build_object('role', p_role, 'name', n))));
  if k ? 'error' then raise exception '%', k->'error'->>'message'; end if;
  update public.profiles set role = p_role, name = n, city = c where id = ja;
  return jsonb_build_object('ok', true, 'role', p_role);
end $$;
revoke all on function public.jobsy_dokonci_ucet(text, text, text) from public, anon;
grant execute on function public.jobsy_dokonci_ucet(text, text, text) to authenticated;

-- ============================================================
-- 23) Peňaženka brigádnika: hodiny podľa zákonných limitov
--     druh = 'zmena'   → odpracované hodiny v konkrétny deň (bez sumy)
--     druh = 'vyplata' → zárobok; za_mesiac hovorí, za ktorý mesiac sú hodiny
--     penazenka_dohody → odkedy dokedy platí dohoda (priemer 20 h týždenne sa ráta za celú dohodu)
-- ============================================================
alter table public.penazenka alter column suma drop not null;
alter table public.penazenka add column if not exists druh text not null default 'vyplata';
alter table public.penazenka add column if not exists za_mesiac date;
alter table public.penazenka drop constraint if exists penazenka_dohoda_check;
alter table public.penazenka add constraint penazenka_dohoda_check
  check (dohoda in ('dobps', 'dopc', 'dovp', 'sezon', 'pp', 'zivnost', 'ine'));
alter table public.penazenka drop constraint if exists penazenka_druh_check;
alter table public.penazenka add constraint penazenka_druh_check check (
  (druh = 'vyplata' and suma is not null) or
  (druh = 'zmena' and suma is null and hodiny is not null and hodiny <= 24));
alter table public.penazenka drop constraint if exists penazenka_za_mesiac_check;
alter table public.penazenka add constraint penazenka_za_mesiac_check
  check (za_mesiac is null or extract(day from za_mesiac) = 1);

create table if not exists public.penazenka_dohody (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  firma   text not null check (char_length(btrim(firma)) between 1 and 80),
  od      date not null check (od >= date '2020-01-01'),
  do_dna  date not null,
  primary key (user_id, firma),
  constraint penazenka_dohody_trvanie check (do_dna >= od and do_dna <= (od + interval '12 months')::date)
);
alter table public.penazenka_dohody enable row level security;
drop policy if exists penazenka_dohody_own on public.penazenka_dohody;
create policy penazenka_dohody_own on public.penazenka_dohody for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.penazenka_dohody from anon, authenticated;
grant select, insert, update, delete on public.penazenka_dohody to authenticated;

create or replace function public.jobsy_dohody_limit() returns trigger
language plpgsql set search_path = public as $$
begin
  if (select count(*) from public.penazenka_dohody where user_id = new.user_id) >= 100 then
    raise exception 'Dohôd je priveľa (najviac 100).';
  end if;
  return new;
end $$;
drop trigger if exists penazenka_dohody_limit on public.penazenka_dohody;
create trigger penazenka_dohody_limit before insert on public.penazenka_dohody
  for each row execute function public.jobsy_dohody_limit();

-- ============================================================
-- 24) Peňaženka brigádnika: hodinovka a výplata v čistom
--     sadzba       → hodinovka v hrubom pri zapísanej zmene
--     cista        → koľko pri výplate naozaj prišlo na účet
--     hruba_odhad  → hrubú sumu dopočítala aplikácia (zo zmien alebo z čistej)
--     vyhlasenie   → u ktorej firmy má podpísané vyhlásenie na nezdaniteľnú časť
--                    (null = neurčené, prázdny text = nikde)
-- ============================================================
alter table public.penazenka add column if not exists sadzba numeric(6,2);
alter table public.penazenka add column if not exists cista numeric(9,2);
alter table public.penazenka add column if not exists hruba_odhad boolean not null default false;
alter table public.penazenka drop constraint if exists penazenka_sadzba_check;
alter table public.penazenka add constraint penazenka_sadzba_check check (sadzba is null or (sadzba > 0 and sadzba <= 500));
alter table public.penazenka drop constraint if exists penazenka_cista_check;
alter table public.penazenka add constraint penazenka_cista_check
  check (cista is null or (druh = 'vyplata' and cista > 0 and cista <= 50000));
alter table public.penazenka_ulava alter column firma drop not null;
alter table public.penazenka_ulava add column if not exists vyhlasenie text;
alter table public.penazenka_ulava drop constraint if exists penazenka_ulava_vyhl_check;
alter table public.penazenka_ulava add constraint penazenka_ulava_vyhl_check check (vyhlasenie is null or char_length(vyhlasenie) <= 80);


-- ============================================================
-- 25) Drobnosti, ktoré šetria čas
--     a) hodiny v peňaženke na stotiny (7 h 15 min = 7,25)
--     b) praca_teraz → „Pracujem“ / „Končím“ (jedna bežiaca zmena na človeka)
--     c) stiahnutie prihlášky, kým na ňu firma neodpovedala
--     d) uložené ponuky (srdiečko)
--     e) „Je ponuka ešte aktuálna?“ — jobs.potvrdene_at, ponuky_overenie, e-mail raz za 30 dní
--     f) zmazanie vlastného účtu
-- ============================================================

-- a) hodiny na stotiny
do $$ begin
  if (select numeric_scale from information_schema.columns
       where table_schema = 'public' and table_name = 'penazenka' and column_name = 'hodiny') < 2 then
    alter table public.penazenka alter column hodiny type numeric(6,2);
  end if;
end $$;

-- b) bežiaca zmena
create table if not exists public.praca_teraz (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  firma   text not null check (char_length(btrim(firma)) between 1 and 80),
  dohoda  text not null default 'dobps' check (dohoda in ('dobps', 'dopc', 'dovp', 'sezon', 'pp', 'zivnost', 'ine')),
  sadzba  numeric(6,2) check (sadzba is null or (sadzba > 0 and sadzba <= 500)),
  od      timestamptz not null default now()
);
alter table public.praca_teraz enable row level security;
drop policy if exists praca_teraz_own on public.praca_teraz;
create policy praca_teraz_own on public.praca_teraz for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.praca_teraz from anon, authenticated;
grant select, insert, delete on public.praca_teraz to authenticated;

-- koniec zmeny: bežiaca zmena sa zmení na záznam v peňaženke (naraz, aby sa nič nezapísalo dvakrát)
create or replace function public.jobsy_praca_koniec(p_datum date, p_hodiny numeric, p_pozn text default null) returns bigint
language plpgsql security invoker set search_path = public as $$
declare r public.praca_teraz; i bigint;
begin
  delete from public.praca_teraz where user_id = auth.uid() returning * into r;
  if not found then raise exception 'Žiadna zmena práve nebeží.'; end if;
  insert into public.penazenka(user_id, druh, datum, firma, hodiny, dohoda, sadzba, pozn)
  values (r.user_id, 'zmena', p_datum, r.firma, p_hodiny, r.dohoda, r.sadzba, nullif(left(btrim(coalesce(p_pozn, '')), 120), ''))
  returning id into i;
  return i;
end $$;
revoke all on function public.jobsy_praca_koniec(date, numeric, text) from public, anon;
grant execute on function public.jobsy_praca_koniec(date, numeric, text) to authenticated;

-- c) stiahnutie prihlášky — vráti id správy pre firmu (pri anonymnej prihláške null, aby sa neprezradilo meno)
create or replace function public.jobsy_prihlaska_stiahni(p_app bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare t record; m bigint; rez boolean;
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  select a.id, a.status, a.anonym, a.odhalene_at, j.title, j.company_id into t
    from public.applications a join public.jobs j on j.id = a.job_id
   where a.id = p_app and a.worker_id = auth.uid()
   for update of a;
  if not found then raise exception 'Prihláška neexistuje.'; end if;
  if t.status <> 'wait' then raise exception 'Na túto prihlášku už firma odpovedala. Napíš jej v Správach.'; end if;
  rez := exists (select 1 from public.skusky_rez z join public.skusky s on s.id = z.skuska_id
                  where z.app_id = t.id and not s.zrusena and s.zaciatok > now());
  delete from public.applications where id = t.id;
  if t.company_id is not null and t.company_id <> auth.uid() and (not coalesce(t.anonym, false) or t.odhalene_at is not null) then
    insert into public.messages(sender_id, receiver_id, body)
    values (auth.uid(), t.company_id, 'Sťahujem svoju prihlášku na „' || t.title || '“.' ||
            case when rez then ' Rezerváciu skúšobnej zmeny tým tiež ruším.' else '' end || ' Ďakujem za váš čas.')
    returning id into m;
  end if;
  return m;
end $$;
revoke all on function public.jobsy_prihlaska_stiahni(bigint) from public, anon;
grant execute on function public.jobsy_prihlaska_stiahni(bigint) to authenticated;

-- d) uložené ponuky — čítanie aj zápis len cez funkciu
create table if not exists public.ulozene (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  job_id     bigint not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
create index if not exists ulozene_job on public.ulozene(job_id);
alter table public.ulozene enable row level security;
revoke all on public.ulozene from anon, authenticated;

create or replace function public.jobsy_ulozene(p_pridaj bigint[] default '{}', p_zrus bigint[] default '{}') returns bigint[]
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Prihlás sa.';
  end if;
  delete from public.ulozene where user_id = auth.uid() and job_id = any (coalesce(p_zrus, '{}'));
  insert into public.ulozene(user_id, job_id)
  select auth.uid(), j.id from public.jobs j where j.id = any ((coalesce(p_pridaj, '{}'))[1:200])
  on conflict do nothing;
  delete from public.ulozene where user_id = auth.uid() and job_id not in
    (select job_id from public.ulozene where user_id = auth.uid() order by created_at desc, job_id desc limit 200);
  return coalesce((select array_agg(job_id order by created_at desc, job_id desc) from public.ulozene where user_id = auth.uid()), '{}');
end $$;
revoke all on function public.jobsy_ulozene(bigint[], bigint[]) from public, anon;
grant execute on function public.jobsy_ulozene(bigint[], bigint[]) to authenticated;

-- e) kedy firma naposledy potvrdila, že ponuka platí (úprava alebo zapnutie ponuky je tiež potvrdenie)
alter table public.jobs add column if not exists potvrdene_at timestamptz;
create or replace function public.jobsy_ponuka_potvrdena() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.potvrdene_at := null;
  elsif auth.uid() is not null and auth.uid() = new.company_id then
    new.potvrdene_at := case when new.active then now() else old.potvrdene_at end;
  end if;
  return new;
end $$;
drop trigger if exists jobs_potvrdena on public.jobs;
create trigger jobs_potvrdena before insert or update on public.jobs
  for each row execute function public.jobsy_ponuka_potvrdena();

create table if not exists public.ponuky_overenie (
  job_id     bigint primary key references public.jobs(id) on delete cascade,
  tok        uuid not null default gen_random_uuid() unique,
  poslane_at timestamptz,
  pocet      int not null default 0
);
alter table public.ponuky_overenie enable row level security;
revoke all on public.ponuky_overenie from anon, authenticated;

-- pre server (/api/straz, ráno): aktívne ponuky, ktoré firma 30 dní nepotvrdila.
-- Jeden e-mail na firmu so všetkými ponukami; bez odpovede ešte raz po 7 dňoch, potom už nie.
create or replace function public.jobsy_aktualne_davka(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare f record; prij jsonb; vysl jsonb := '[]'::jsonb;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  insert into public.ponuky_overenie(job_id) select id from public.jobs where active on conflict do nothing;
  for f in
    select x.company_id, x.role, x.nemail, max(x.nfirma) as nfirma,
           jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'city', x.city, 'pay', x.pay,
                                        'od', x.od, 'tok', x.tok) order by x.od) as ponuky
      from (select j.id, j.title, j.city, j.pay, j.company_id, p.role, o.tok, coalesce(j.potvrdene_at, j.created_at) as od,
                   case when p.role = 'admin' then n.email end as nemail, n.firma as nfirma
              from public.jobs j
              join public.profiles p on p.id = j.company_id
              join public.ponuky_overenie o on o.job_id = j.id
              left join lateral (select email, firma from public.navrhy_ponuk
                                  where job_id = j.id and stav = 'zverejneny' order by id desc limit 1) n on p.role = 'admin'
             where j.active
               and coalesce(j.potvrdene_at, j.created_at) < now() - interval '30 days'
               and (o.poslane_at is null or o.poslane_at < coalesce(j.potvrdene_at, j.created_at)
                    or (o.pocet < 2 and o.poslane_at < now() - interval '7 days'))
               and (p.role = 'company' or n.email is not null)) x
     group by x.company_id, x.role, x.nemail
  loop
    if f.role = 'admin' then
      prij := jsonb_build_object('email', f.nemail, 'meno', f.nfirma, 'tok', null);
    else
      prij := public.jobsy_email_prijemca(f.company_id);
      if prij is null then continue; end if;
    end if;
    vysl := vysl || jsonb_build_array(prij || jsonb_build_object('ponuky', f.ponuky));
  end loop;
  return vysl;
end $$;
revoke all on function public.jobsy_aktualne_davka(text) from public;
grant execute on function public.jobsy_aktualne_davka(text) to anon, authenticated;

create or replace function public.jobsy_aktualne_hotovo(p_token text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  update public.ponuky_overenie o
     set pocet = case when o.poslane_at is null or o.poslane_at < coalesce(j.potvrdene_at, j.created_at) then 1 else o.pocet + 1 end,
         poslane_at = now()
    from public.jobs j
   where j.id = o.job_id and o.job_id = any (coalesce(p_ids, '{}'));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jobsy_aktualne_hotovo(text, bigint[]) from public;
grant execute on function public.jobsy_aktualne_hotovo(text, bigint[]) to anon, authenticated;

-- odpoveď z e-mailu (/api/aktualna): p_ano null = len ukáž stav, true = platí, false = stiahnuť z webu
create or replace function public.jobsy_aktualna(p_t uuid, p_ano boolean default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare j record;
begin
  select x.id, x.title, x.city, x.company_name, x.active into j
    from public.ponuky_overenie o join public.jobs x on x.id = o.job_id where o.tok = p_t for update of x;
  if not found then return null; end if;
  if p_ano and j.active then
    update public.jobs set potvrdene_at = now() where id = j.id;
  elsif p_ano = false and j.active then
    update public.jobs set active = false where id = j.id;
  end if;
  return jsonb_build_object('id', j.id, 'title', j.title, 'city', j.city, 'firma', j.company_name, 'bola', j.active,
    'active', case when p_ano = false then false else j.active end,
    'cakaju', (select count(*) from public.applications a where a.job_id = j.id and a.status = 'wait'));
end $$;
revoke all on function public.jobsy_aktualna(uuid, boolean) from public;
grant execute on function public.jobsy_aktualna(uuid, boolean) to anon, authenticated;

-- f) zmazanie vlastného účtu: to isté, čo pri zmazaní administrátorom, ale len pre seba
create or replace function public.jobsy_zmaz_moj_ucet() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid(); r text; e text;
begin
  if uid is null then raise exception 'Prihlás sa.'; end if;
  select role into r from public.profiles where id = uid;
  if r = 'admin' then raise exception 'Účet administrátora sa takto zmazať nedá.'; end if;
  if exists (select 1 from public.skusky_rez z join public.skusky s on s.id = z.skuska_id
              where s.company_id = uid and not s.zrusena and s.koniec > now()) then
    raise exception 'Máte rezervované skúšobné zmeny. Najprv ich v Moje ponuky zrušte, aby ľudia neprišli zbytočne.';
  end if;
  if exists (select 1 from public.skusky_rez z join public.skusky s on s.id = z.skuska_id
              where z.worker_id = uid and not s.zrusena and s.koniec > now()) then
    raise exception 'Máš rezervovanú skúšobnú zmenu. Najprv ju zruš, aby na teba firma nečakala.';
  end if;
  select lower(email) into e from auth.users where id = uid;
  if e is not null then delete from public.odbery where lower(email) = e; end if;
  delete from public.messages where sender_id = uid or receiver_id = uid;
  delete from public.applications
   where worker_id = uid or job_id in (select id from public.jobs where company_id = uid);
  delete from public.jobs where company_id = uid;
  delete from public.profiles where id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.jobsy_zmaz_moj_ucet() from public, anon;
grant execute on function public.jobsy_zmaz_moj_ucet() to authenticated;


-- ============================================================
-- 26) Otázku „Je ponuka ešte aktuálna?“ si firma zapína sama (štandardne vypnutá)
--     upozornenia_nastavenia.aktualne_dni: null = nepýtať sa, 14 / 30 / 60 = ako často
--     navrhy_ponuk.pytat: to isté pri ponuke poslanej formulárom bez účtu (raz za 30 dní)
-- ============================================================
alter table public.upozornenia_nastavenia add column if not exists aktualne_dni int;
alter table public.upozornenia_nastavenia drop constraint if exists upozornenia_aktualne_dni;
alter table public.upozornenia_nastavenia add constraint upozornenia_aktualne_dni check (aktualne_dni is null or aktualne_dni in (14, 30, 60));
alter table public.navrhy_ponuk add column if not exists pytat boolean not null default false;

create or replace function public.jobsy_aktualne_stav() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('dni', (select aktualne_dni from public.upozornenia_nastavenia where user_id = auth.uid()),
    'email', coalesce((select email_on from public.upozornenia_nastavenia where user_id = auth.uid()), true));
$$;
revoke all on function public.jobsy_aktualne_stav() from public, anon;
grant execute on function public.jobsy_aktualne_stav() to authenticated;

create or replace function public.jobsy_aktualne_nastav(p_dni int) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  insert into public.upozornenia_nastavenia(user_id, aktualne_dni) values (auth.uid(), p_dni)
  on conflict (user_id) do update set aktualne_dni = excluded.aktualne_dni, updated_at = now();
  return public.jobsy_aktualne_stav();
end $$;
revoke all on function public.jobsy_aktualne_nastav(int) from public, anon;
grant execute on function public.jobsy_aktualne_nastav(int) to authenticated;

-- vypnutie z e-mailu (/api/aktualna?…&o=vypnut)
create or replace function public.jobsy_aktualna_vypni(p_t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare c uuid; j bigint; r text;
begin
  select x.company_id, x.id, p.role into c, j, r
    from public.ponuky_overenie o join public.jobs x on x.id = o.job_id join public.profiles p on p.id = x.company_id where o.tok = p_t;
  if not found then return false; end if;
  if r = 'admin' then update public.navrhy_ponuk set pytat = false where job_id = j;
  else update public.upozornenia_nastavenia set aktualne_dni = null, updated_at = now() where user_id = c; end if;
  return true;
end $$;
revoke all on function public.jobsy_aktualna_vypni(uuid) from public;
grant execute on function public.jobsy_aktualna_vypni(uuid) to anon, authenticated;

-- dávka z časti 25, ale len pre tých, ktorí si otázku zapli
create or replace function public.jobsy_aktualne_davka(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare f record; prij jsonb; vysl jsonb := '[]'::jsonb;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  insert into public.ponuky_overenie(job_id) select id from public.jobs where active on conflict do nothing;
  for f in
    select x.company_id, x.role, x.nemail, max(x.nfirma) as nfirma, max(x.dni) as dni,
           jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'city', x.city, 'pay', x.pay,
                                        'od', x.od, 'tok', x.tok) order by x.od) as ponuky
      from (select j.id, j.title, j.city, j.pay, j.company_id, p.role, o.tok, coalesce(j.potvrdene_at, j.created_at) as od,
                   case when p.role = 'admin' then n.email end as nemail, n.firma as nfirma,
                   case when p.role = 'admin' then 30 else s.aktualne_dni end as dni
              from public.jobs j
              join public.profiles p on p.id = j.company_id
              join public.ponuky_overenie o on o.job_id = j.id
              left join public.upozornenia_nastavenia s on s.user_id = j.company_id
              left join lateral (select email, firma from public.navrhy_ponuk
                                  where job_id = j.id and stav = 'zverejneny' and pytat order by id desc limit 1) n on p.role = 'admin'
             where j.active
               and ((p.role = 'company' and s.aktualne_dni is not null) or (p.role = 'admin' and n.email is not null))
               and coalesce(j.potvrdene_at, j.created_at) < now() - make_interval(days => case when p.role = 'admin' then 30 else s.aktualne_dni end)
               and (o.poslane_at is null or o.poslane_at < coalesce(j.potvrdene_at, j.created_at)
                    or (o.pocet < 2 and o.poslane_at < now() - interval '7 days'))) x
     group by x.company_id, x.role, x.nemail
  loop
    if f.role = 'admin' then
      prij := jsonb_build_object('email', f.nemail, 'meno', f.nfirma, 'tok', null);
    else
      prij := public.jobsy_email_prijemca(f.company_id);
      if prij is null then continue; end if;
    end if;
    vysl := vysl || jsonb_build_array(prij || jsonb_build_object('dni', f.dni, 'ponuky', f.ponuky));
  end loop;
  return vysl;
end $$;
revoke all on function public.jobsy_aktualne_davka(text) from public;
grant execute on function public.jobsy_aktualne_davka(text) to anon, authenticated;

-- návrh od firmy bez účtu: ukladá aj voľbu „pýtať sa“
create or replace function public.jobsy_navrh_novy(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(btrim(coalesce(p->>'email', ''))); t uuid; i bigint;
  ic text := nullif(regexp_replace(coalesce(p->>'ico', ''), '\s', '', 'g'), '');
begin
  if not public.jobsy_straz_ok(p_token) then raise exception 'Zakázané.' using errcode = '42501'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then return jsonb_build_object('stav', 'zly_email'); end if;
  delete from public.navrhy_ponuk where stav = 'novy' and created_at < now() - interval '14 days';
  delete from public.navrhy_ponuk where stav in ('zverejneny', 'zamietnuty') and created_at < now() - interval '12 months';
  if (select count(*) from public.navrhy_ponuk where lower(email) = e and stav = 'novy' and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.navrhy_ponuk where created_at > now() - interval '1 hour') >= 60 then
    return jsonb_build_object('stav', 'limit');
  end if;
  if ic is not null and ic !~ '^[0-9]{6,8}$' then ic := null; end if;
  insert into public.navrhy_ponuk (firma, ico, kontakt, email, telefon, title, cat, city, type, pay, when_txt, descr, pytat)
  values (btrim(p->>'firma'), ic, nullif(btrim(coalesce(p->>'kontakt', '')), ''), e, nullif(btrim(coalesce(p->>'telefon', '')), ''),
          btrim(p->>'title'), nullif(p->>'cat', ''), nullif(p->>'city', ''), nullif(p->>'type', ''), btrim(p->>'pay'),
          nullif(btrim(coalesce(p->>'when_txt', '')), ''), btrim(p->>'descr'), coalesce(p->>'pytat', '') = 'true')
  returning token, id into t, i;
  return jsonb_build_object('stav', 'novy', 'token', t, 'id', i);
end $$;
revoke all on function public.jobsy_navrh_novy(text, jsonb) from public;
grant execute on function public.jobsy_navrh_novy(text, jsonb) to anon, authenticated;

-- ============================================================
-- 27) Plán zmien, príplatky, cieľ, potvrdenie hodín firmou, vek pri ponuke
--     a) penazenka.priplatok → zákonné príplatky za víkend, noc a sviatok (v eurách za celú zmenu)
--     b) plan_zmien → zmeny dopredu; pripomienka deň vopred len keď si ju človek zapne
--     c) penazenka_ciel → na čo a koľko si šetrí
--     d) hodiny_potvrdenie → brigádnik pošle hodiny, firma ich potvrdí alebo vráti
--     e) jobs.od_veku → od koľkých rokov (15 / 16 / 18, null = neuvedené)
-- ============================================================

-- a) príplatky
alter table public.penazenka add column if not exists priplatok numeric(8,2);
alter table public.penazenka drop constraint if exists penazenka_priplatok_check;
alter table public.penazenka add constraint penazenka_priplatok_check check (priplatok is null or (priplatok >= 0 and priplatok <= 5000));
drop function if exists public.jobsy_praca_koniec(date, numeric, text);
create or replace function public.jobsy_praca_koniec(p_datum date, p_hodiny numeric, p_pozn text default null, p_priplatok numeric default null) returns bigint
language plpgsql security invoker set search_path = public as $$
declare r public.praca_teraz; i bigint;
begin
  delete from public.praca_teraz where user_id = auth.uid() returning * into r;
  if not found then raise exception 'Žiadna zmena práve nebeží.'; end if;
  insert into public.penazenka(user_id, druh, datum, firma, hodiny, dohoda, sadzba, pozn, priplatok)
  values (r.user_id, 'zmena', p_datum, r.firma, p_hodiny, r.dohoda, r.sadzba, nullif(left(btrim(coalesce(p_pozn, '')), 120), ''), p_priplatok)
  returning id into i;
  return i;
end $$;
revoke all on function public.jobsy_praca_koniec(date, numeric, text, numeric) from public, anon;
grant execute on function public.jobsy_praca_koniec(date, numeric, text, numeric) to authenticated;

-- b) plán zmien
create table if not exists public.plan_zmien (
  id       bigint generated always as identity primary key,
  user_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  firma    text not null check (char_length(btrim(firma)) between 1 and 80),
  dohoda   text not null default 'dobps' check (dohoda in ('dobps', 'dopc', 'dovp', 'sezon', 'pp', 'zivnost', 'ine')),
  sadzba   numeric(6,2) check (sadzba is null or (sadzba > 0 and sadzba <= 500)),
  zaciatok timestamptz not null,
  koniec   timestamptz not null,
  upoz_at  timestamptz,
  created_at timestamptz not null default now(),
  constraint plan_zmien_cas check (koniec > zaciatok and koniec <= zaciatok + interval '24 hours')
);
create index if not exists plan_zmien_user on public.plan_zmien(user_id, zaciatok);
create index if not exists plan_zmien_kedy on public.plan_zmien(zaciatok) where upoz_at is null;
alter table public.plan_zmien enable row level security;
drop policy if exists plan_zmien_own on public.plan_zmien;
create policy plan_zmien_own on public.plan_zmien for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.plan_zmien from anon, authenticated;
grant select, insert, delete on public.plan_zmien to authenticated;
create or replace function public.jobsy_plan_limit() returns trigger
language plpgsql set search_path = public as $$
begin
  new.upoz_at := null;
  if new.zaciatok > now() + interval '400 days' then raise exception 'Zmenu si naplánuj najviac rok dopredu.'; end if;
  if (select count(*) from public.plan_zmien where user_id = new.user_id) >= 300 then raise exception 'V pláne je už 300 zmien. Staré najprv zmaž.'; end if;
  return new;
end $$;
drop trigger if exists plan_zmien_limit on public.plan_zmien;
create trigger plan_zmien_limit before insert on public.plan_zmien for each row execute function public.jobsy_plan_limit();

alter table public.upozornenia_nastavenia add column if not exists plan_on boolean not null default false;
-- p_on null = len zisti stav; vráti, či je pripomienka zapnutá a či má kam prísť
create or replace function public.jobsy_plan_pripomienka(p_on boolean default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  if p_on is not null then
    insert into public.upozornenia_nastavenia(user_id, plan_on) values (auth.uid(), p_on)
    on conflict (user_id) do update set plan_on = excluded.plan_on, updated_at = now();
  end if;
  return jsonb_build_object('on', coalesce((select plan_on from public.upozornenia_nastavenia where user_id = auth.uid()), false),
    'email', coalesce((select email_on from public.upozornenia_nastavenia where user_id = auth.uid()), true),
    'push', exists (select 1 from public.push_subs where user_id = auth.uid()));
end $$;
revoke all on function public.jobsy_plan_pripomienka(boolean) from public, anon;
grant execute on function public.jobsy_plan_pripomienka(boolean) to authenticated;

-- pre server (/api/straz ráno): zajtrajšie zmeny ľudí, ktorí si pripomienku zapli
create or replace function public.jobsy_plan_davka(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare f record; prij jsonb; vysl jsonb := '[]'::jsonb; zajtra date := (now() at time zone 'Europe/Bratislava')::date + 1;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  for f in
    select z.user_id, p.name, jsonb_agg(jsonb_build_object('id', z.id, 'firma', z.firma, 'od', z.zaciatok, 'do', z.koniec) order by z.zaciatok) as zmeny
      from public.plan_zmien z
      join public.upozornenia_nastavenia s on s.user_id = z.user_id and s.plan_on
      join public.profiles p on p.id = z.user_id and not coalesce(p.blocked, false)
     where z.upoz_at is null and (z.zaciatok at time zone 'Europe/Bratislava')::date = zajtra
     group by z.user_id, p.name limit 500
  loop
    prij := coalesce(public.jobsy_email_prijemca(f.user_id), jsonb_build_object('email', null));
    vysl := vysl || jsonb_build_array(prij || jsonb_build_object('meno', f.name, 'zmeny', f.zmeny,
      'planTok', (select tok from public.upozornenia_nastavenia where user_id = f.user_id),
      'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                          from public.push_subs s where s.user_id = f.user_id), '[]'::jsonb)));
  end loop;
  return vysl;
end $$;
revoke all on function public.jobsy_plan_davka(text) from public;
grant execute on function public.jobsy_plan_davka(text) to anon, authenticated;

create or replace function public.jobsy_plan_hotovo(p_token text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.jobsy_straz_ok(p_token) then
    raise exception 'Zakázané.' using errcode = '42501';
  end if;
  update public.plan_zmien set upoz_at = now() where id = any (coalesce(p_ids, '{}'));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.jobsy_plan_hotovo(text, bigint[]) from public;
grant execute on function public.jobsy_plan_hotovo(text, bigint[]) to anon, authenticated;

-- vypnutie pripomienok odkazom z e-mailu (/api/odhlasit?p=token)
create or replace function public.jobsy_plan_vypni(p_t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.upozornenia_nastavenia set plan_on = false, updated_at = now() where tok = p_t;
  return found;
end $$;
revoke all on function public.jobsy_plan_vypni(uuid) from public;
grant execute on function public.jobsy_plan_vypni(uuid) to anon, authenticated;

-- c) cieľ
create table if not exists public.penazenka_ciel (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  nazov   text not null check (char_length(btrim(nazov)) between 1 and 40),
  suma    numeric(9,2) not null check (suma > 0 and suma <= 100000),
  od      date not null default current_date,
  do_dna  date check (do_dna is null or do_dna >= od)
);
alter table public.penazenka_ciel enable row level security;
drop policy if exists penazenka_ciel_own on public.penazenka_ciel;
create policy penazenka_ciel_own on public.penazenka_ciel for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.penazenka_ciel from anon, authenticated;
grant select, insert, update, delete on public.penazenka_ciel to authenticated;

-- d) potvrdenie hodín
create table if not exists public.hodiny_potvrdenie (
  id         bigint generated always as identity primary key,
  pen_id     bigint unique references public.penazenka(id) on delete set null,
  app_id     bigint references public.applications(id) on delete set null,
  worker_id  uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.profiles(id) on delete cascade,
  datum      date not null,
  hodiny     numeric(6,2) not null,
  cas        text,
  stav       text not null default 'caka' check (stav in ('caka', 'ano', 'nie')),
  pozn       text check (pozn is null or char_length(pozn) <= 200),
  poslane_at timestamptz not null default now(),
  rozhodnute_at timestamptz
);
create index if not exists hodiny_potvrdenie_firma on public.hodiny_potvrdenie(company_id, datum);
create index if not exists hodiny_potvrdenie_worker on public.hodiny_potvrdenie(worker_id);
alter table public.hodiny_potvrdenie enable row level security;
drop policy if exists hodiny_potvrdenie_vidim on public.hodiny_potvrdenie;
create policy hodiny_potvrdenie_vidim on public.hodiny_potvrdenie for select to authenticated
  using (worker_id = auth.uid() or company_id = auth.uid());
revoke all on public.hodiny_potvrdenie from anon, authenticated;
grant select on public.hodiny_potvrdenie to authenticated;

-- potvrdenú zmenu už nemožno prepísať; nepotvrdená sa pri úprave alebo zmazaní stiahne a pošle sa znova
create or replace function public.jobsy_hodiny_zmena() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    delete from public.hodiny_potvrdenie where pen_id = old.id and stav <> 'ano';
    return old;
  end if;
  if new.datum is distinct from old.datum or new.hodiny is distinct from old.hodiny or new.firma is distinct from old.firma or new.druh is distinct from old.druh then
    if exists (select 1 from public.hodiny_potvrdenie where pen_id = old.id and stav = 'ano') then
      raise exception 'Túto zmenu už firma potvrdila. Deň, hodiny ani firmu preto nemožno zmeniť.';
    end if;
    delete from public.hodiny_potvrdenie where pen_id = old.id;
  end if;
  return new;
end $$;
revoke all on function public.jobsy_hodiny_zmena() from public, anon, authenticated;
drop trigger if exists penazenka_hodiny_zmena on public.penazenka;
create trigger penazenka_hodiny_zmena before update or delete on public.penazenka for each row execute function public.jobsy_hodiny_zmena();

-- brigádnik pošle svoje zmeny firme, ktorá ho prijala; vráti počet a id správy (na upozornenie)
create or replace function public.jobsy_hodiny_posli(p_app bigint, p_ids bigint[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c uuid; n int; h numeric; od date; doo date; m bigint;
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  select j.company_id into c from public.applications a join public.jobs j on j.id = a.job_id join public.profiles p on p.id = j.company_id
   where a.id = p_app and a.worker_id = auth.uid() and a.status = 'ok' and p.role = 'company';
  if c is null then raise exception 'Hodiny sa dajú poslať len firme, ktorá ťa prijala cez Jobsy.'; end if;
  if coalesce(array_length(p_ids, 1), 0) not between 1 and 100 then raise exception 'Vyber zmeny, ktoré chceš poslať.'; end if;
  with nove as (
    insert into public.hodiny_potvrdenie(pen_id, app_id, worker_id, company_id, datum, hodiny, cas)
    select r.id, p_app, auth.uid(), c, r.datum, r.hodiny, r.pozn from public.penazenka r
     where r.id = any (p_ids) and r.user_id = auth.uid() and r.druh = 'zmena' and r.hodiny > 0
    on conflict (pen_id) do update set stav = 'caka', pozn = null, poslane_at = now(), rozhodnute_at = null,
      app_id = excluded.app_id, company_id = excluded.company_id, datum = excluded.datum, hodiny = excluded.hodiny, cas = excluded.cas
      where hodiny_potvrdenie.stav = 'nie'
    returning hodiny, datum)
  select count(*), sum(hodiny), min(datum), max(datum) into n, h, od, doo from nove;
  if n = 0 then raise exception 'Tieto zmeny už firma má.'; end if;
  insert into public.messages(sender_id, receiver_id, body) values (auth.uid(), c,
    'Posielam hodiny na potvrdenie: ' || n || case when n = 1 then ' zmena' when n < 5 then ' zmeny' else ' zmien' end || ', spolu ' ||
    replace(trim(trailing '.' from trim(trailing '0' from h::text)), '.', ',') || ' h (' ||
    case when od = doo then to_char(od, 'FMDD. FMMM. YYYY') else to_char(od, 'FMDD. FMMM.') || ' – ' || to_char(doo, 'FMDD. FMMM. YYYY') end ||
    '). Potvrdíte ich v Prehľade v časti Hodiny brigádnikov.') returning id into m;
  return jsonb_build_object('pocet', n, 'sprava', m);
end $$;
revoke all on function public.jobsy_hodiny_posli(bigint, bigint[]) from public, anon;
grant execute on function public.jobsy_hodiny_posli(bigint, bigint[]) to authenticated;

-- firma potvrdí alebo vráti zmeny jedného človeka
create or replace function public.jobsy_hodiny_rozhodni(p_ids bigint[], p_ano boolean, p_pozn text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int; h numeric; w uuid; l int; od date; doo date; m bigint; t text := nullif(left(btrim(coalesce(p_pozn, '')), 200), '');
begin
  if auth.uid() is null then raise exception 'Prihlás sa.'; end if;
  if not coalesce(p_ano, false) and t is null then raise exception 'Napíš, čo nesedí.'; end if;
  select count(distinct worker_id) into l from public.hodiny_potvrdenie where id = any (coalesce(p_ids, '{}')) and company_id = auth.uid();
  if l <> 1 then raise exception 'Vyber zmeny jedného človeka.'; end if;
  with zm as (
    update public.hodiny_potvrdenie set stav = case when p_ano then 'ano' else 'nie' end, pozn = case when p_ano then null else t end, rozhodnute_at = now()
     where id = any (p_ids) and company_id = auth.uid() and stav <> case when p_ano then 'ano' else 'nie' end
    returning worker_id, hodiny, datum)
  select count(*), sum(hodiny), min(datum), max(datum), (array_agg(worker_id))[1] into n, h, od, doo, w from zm;
  if n = 0 then return jsonb_build_object('pocet', 0, 'sprava', null); end if;
  insert into public.messages(sender_id, receiver_id, body) values (auth.uid(), w,
    case when p_ano then 'Hodiny sú potvrdené: ' else 'Tieto hodiny nesedia: ' end || n || case when n = 1 then ' zmena' when n < 5 then ' zmeny' else ' zmien' end || ', spolu ' ||
    replace(trim(trailing '.' from trim(trailing '0' from h::text)), '.', ',') || ' h (' ||
    case when od = doo then to_char(od, 'FMDD. FMMM. YYYY') else to_char(od, 'FMDD. FMMM.') || ' – ' || to_char(doo, 'FMDD. FMMM. YYYY') end || ').' ||
    case when p_ano then '' else ' ' || t end) returning id into m;
  return jsonb_build_object('pocet', n, 'sprava', m);
end $$;
revoke all on function public.jobsy_hodiny_rozhodni(bigint[], boolean, text) from public, anon;
grant execute on function public.jobsy_hodiny_rozhodni(bigint[], boolean, text) to authenticated;

-- e) od koľkých rokov
alter table public.jobs add column if not exists od_veku int;
alter table public.jobs drop constraint if exists jobs_od_veku_check;
alter table public.jobs add constraint jobs_od_veku_check check (od_veku is null or od_veku in (15, 16, 18));

-- ------------------------------------------------------------
-- 28) Vlastné odpovede v Správach
-- ------------------------------------------------------------
-- Každý si uloží svoje často písané správy. Vidí a mení ich len on, s účtom sa zmažú.
create table if not exists public.vlastne_odpovede (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  nazov      text not null check (char_length(btrim(nazov)) between 1 and 30),
  text       text not null check (char_length(btrim(text)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists vlastne_odpovede_user on public.vlastne_odpovede(user_id);
alter table public.vlastne_odpovede enable row level security;
drop policy if exists vlastne_odpovede_own on public.vlastne_odpovede;
create policy vlastne_odpovede_own on public.vlastne_odpovede for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.vlastne_odpovede from anon, authenticated;
grant select, insert, delete on public.vlastne_odpovede to authenticated;
grant update (nazov, text) on public.vlastne_odpovede to authenticated;

create or replace function public.jobsy_odpovede_limit() returns trigger
language plpgsql set search_path = public as $$
begin
  if (select count(*) from public.vlastne_odpovede where user_id = new.user_id) >= 20 then
    raise exception 'Vlastných odpovedí môžeš mať najviac 20. Niektorú najprv zmaž.';
  end if;
  return new;
end $$;
drop trigger if exists vlastne_odpovede_limit on public.vlastne_odpovede;
create trigger vlastne_odpovede_limit before insert on public.vlastne_odpovede for each row execute function public.jobsy_odpovede_limit();

-- ------------------------------------------------------------
-- 29) Fajka „spravuje Jobsy tím“ pri ponuke
-- ------------------------------------------------------------
-- Dáva a berie ju len správca. Ponuka ostáva firme aj s prihláškami.
-- Keď firma sama zmení obsah ponuky, fajka zmizne, aby neostala pri texte, ktorý Jobsy nevidel.
alter table public.jobs add column if not exists jobsy_tim boolean not null default false;

create or replace function public.jobsy_tim_ochrana() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.jobsy_is_admin() then
    if tg_op = 'INSERT' then
      new.jobsy_tim := false;
    else
      new.jobsy_tim := old.jobsy_tim and
        row(new.company_id, new.company_name, new.title, new.pay, new.city, new.type, new.descr, new.tasks, new.req, new.perks, new.when_txt, new.start_txt)
        is not distinct from
        row(old.company_id, old.company_name, old.title, old.pay, old.city, old.type, old.descr, old.tasks, old.req, old.perks, old.when_txt, old.start_txt);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists jobs_tim_ochrana on public.jobs;
create trigger jobs_tim_ochrana before insert or update on public.jobs
  for each row execute function public.jobsy_tim_ochrana();

-- ------------------------------------------------------------
-- 30) Kontrola prvej ponuky neoverenej firmy
-- ------------------------------------------------------------
-- Overená firma (IČO) zverejňuje hneď. Neoverenej skontroluje správca prvú ponuku, ďalšie idú hneď.
-- Podozrivý text (jobs.flags) neoverenej firmy čaká vždy. Ponuky správcu nečakajú.
-- jobs.schvalenie: ok = smie byť na webe, caka = čaká na správcu, nie = vrátená firme.
alter table public.jobs add column if not exists schvalenie text not null default 'ok';
alter table public.jobs drop constraint if exists jobs_schvalenie_check;
alter table public.jobs add constraint jobs_schvalenie_check check (schvalenie in ('ok', 'caka', 'nie'));
alter table public.jobs add column if not exists schvalene_at timestamptz;

create table if not exists public.doverene_firmy (
  company_id uuid primary key references public.profiles(id) on delete cascade,
  od timestamptz not null default now()
);
alter table public.doverene_firmy enable row level security;
drop policy if exists doverene_firmy_admin on public.doverene_firmy;
create policy doverene_firmy_admin on public.doverene_firmy for select to authenticated using ((select public.jobsy_is_admin()));
revoke all on public.doverene_firmy from anon, authenticated;
grant select on public.doverene_firmy to authenticated;
-- firmy, ktoré už ponuku na webe majú, čakať nebudú
insert into public.doverene_firmy(company_id)
select distinct p.id from public.jobs j join public.profiles p on p.id = j.company_id
 where p.role = 'company' and not coalesce(p.blocked, false) and j.schvalenie = 'ok'
on conflict do nothing;

-- dôvod vrátenia a to, či sme už poslali e-mail (vidí firma a správca)
create table if not exists public.ponuky_kontrola (
  job_id bigint primary key references public.jobs(id) on delete cascade,
  dovod text check (dovod is null or char_length(dovod) <= 400),
  rozhodnute_at timestamptz,
  admin_oznam_at timestamptz,
  firma_oznam_at timestamptz
);
alter table public.ponuky_kontrola enable row level security;
drop policy if exists ponuky_kontrola_vidim on public.ponuky_kontrola;
create policy ponuky_kontrola_vidim on public.ponuky_kontrola for select to authenticated
  using ((select public.jobsy_is_admin()) or exists (select 1 from public.jobs j where j.id = job_id and j.company_id = auth.uid()));
revoke all on public.ponuky_kontrola from anon, authenticated;
grant select on public.ponuky_kontrola to authenticated;

-- ponuku, ktorá neprešla kontrolou, vidí len jej firma a správca
drop policy if exists jobs_len_schvalene on public.jobs;
create policy jobs_len_schvalene on public.jobs as restrictive for select
  using (schvalenie = 'ok' or company_id = (select auth.uid()) or (select public.jobsy_is_admin()));

create or replace function public.jobsy_schvalenie() returns trigger
language plpgsql security definer set search_path = public as $$
declare ja uuid := auth.uid(); overena boolean; doverena boolean; podozrive boolean; zmena boolean;
begin
  if ja is null or public.jobsy_is_admin() then
    if tg_op = 'INSERT' then
      new.schvalenie := 'ok';
      new.schvalene_at := now();
      return new;
    end if;
    -- správca zverejní ponuku = schváli ju a firme už veríme
    if ja is not null and new.active and not old.active and old.schvalenie <> 'ok' then
      new.schvalenie := 'ok';
    end if;
    if new.schvalenie = 'ok' and old.schvalenie <> 'ok' then
      if old.schvalene_at is null then new.created_at := now(); end if;
      new.schvalene_at := now();
      insert into public.doverene_firmy(company_id) select id from public.profiles where id = new.company_id and role = 'company' on conflict do nothing;
      insert into public.ponuky_kontrola(job_id, rozhodnute_at) values (new.id, now())
      on conflict (job_id) do update set rozhodnute_at = now(), dovod = null, firma_oznam_at = null;
    end if;
    if new.schvalenie <> 'ok' then new.active := false; end if;
    return new;
  end if;

  overena := exists (select 1 from public.profiles where id = ja and ico_ok and not coalesce(blocked, false));
  doverena := overena or exists (select 1 from public.doverene_firmy where company_id = ja);
  podozrive := coalesce(cardinality(new.flags), 0) > 0;
  if tg_op = 'INSERT' then
    new.schvalenie := case when overena or (doverena and not podozrive) then 'ok' else 'caka' end;
    new.schvalene_at := case when new.schvalenie = 'ok' then now() end;
  else
    zmena := row(new.title, new.descr, new.tasks, new.req, new.perks, new.pay, new.company_name, new.when_txt, new.start_txt)
             is distinct from row(old.title, old.descr, old.tasks, old.req, old.perks, old.pay, old.company_name, old.when_txt, old.start_txt);
    new.schvalenie := old.schvalenie;
    new.schvalene_at := old.schvalene_at;
    if old.schvalenie = 'nie' and zmena then
      new.schvalenie := 'caka';
    elsif old.schvalenie = 'caka' and (overena or (doverena and not podozrive)) then
      new.schvalenie := 'ok';
      new.active := true;
      if old.schvalene_at is null then new.created_at := now(); end if;
      new.schvalene_at := now();
    elsif old.schvalenie = 'ok' and not overena and zmena and podozrive and not (new.flags <@ coalesce(old.flags, '{}')) then
      new.schvalenie := 'caka';
      new.schvalene_at := coalesce(old.schvalene_at, old.created_at);
    end if;
    if new.schvalenie = 'caka' and old.schvalenie <> 'caka' then
      update public.ponuky_kontrola set dovod = null, rozhodnute_at = null, admin_oznam_at = null, firma_oznam_at = null where job_id = new.id;
    end if;
  end if;
  if new.schvalenie <> 'ok' then new.active := false; end if;
  return new;
end $$;
revoke all on function public.jobsy_schvalenie() from public, anon, authenticated;
-- názov začína na „jobs_s“, aby bežal až po jobs_flags (podozrivý text)
drop trigger if exists jobs_schvalenie on public.jobs;
create trigger jobs_schvalenie before insert or update on public.jobs
  for each row execute function public.jobsy_schvalenie();

-- pôjde nová ponuka prihlásenej firmy na web hneď?
create or replace function public.jobsy_moja_dovera() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'overena', exists (select 1 from public.profiles where id = auth.uid() and ico_ok and not coalesce(blocked, false)),
    'hned', exists (select 1 from public.profiles where id = auth.uid() and ico_ok and not coalesce(blocked, false))
         or exists (select 1 from public.doverene_firmy where company_id = auth.uid()));
$$;
revoke all on function public.jobsy_moja_dovera() from public, anon;
grant execute on function public.jobsy_moja_dovera() to authenticated;

-- správca: zverejniť alebo vrátiť s dôvodom
create or replace function public.jobsy_ponuka_rozhodni(p_id bigint, p_ano boolean, p_dovod text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare d text := nullif(left(btrim(coalesce(p_dovod, '')), 400), ''); n int;
begin
  if not public.jobsy_is_admin() then raise exception 'Zakázané.' using errcode = '42501'; end if;
  if p_ano then
    update public.jobs set active = true where id = p_id and schvalenie <> 'ok';
    get diagnostics n = row_count;
    return n > 0;
  end if;
  if d is null then raise exception 'Napíš firme, čo má upraviť.'; end if;
  update public.jobs set schvalenie = 'nie', active = false where id = p_id and schvalenie = 'caka';
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.ponuky_kontrola(job_id, dovod, rozhodnute_at) values (p_id, d, now())
    on conflict (job_id) do update set dovod = excluded.dovod, rozhodnute_at = now(), firma_oznam_at = null;
  end if;
  return n > 0;
end $$;
revoke all on function public.jobsy_ponuka_rozhodni(bigint, boolean, text) from public, anon;
grant execute on function public.jobsy_ponuka_rozhodni(bigint, boolean, text) to authenticated;

-- e-mail správcovi o novej ponuke: volá firma, ku každej ponuke raz, najviac 10 za deň
create or replace function public.jobsy_ponuka_nova(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j public.jobs; p public.profiles; em text;
begin
  select * into j from public.jobs where id = p_id and company_id = auth.uid();
  if not found then return jsonb_build_object('ok', false); end if;
  if (select count(*) from public.ponuky_kontrola k join public.jobs x on x.id = k.job_id
       where x.company_id = auth.uid() and k.admin_oznam_at > now() - interval '24 hours') >= 10 then
    return jsonb_build_object('ok', false);
  end if;
  insert into public.ponuky_kontrola(job_id, admin_oznam_at) values (p_id, now())
  on conflict (job_id) do update set admin_oznam_at = now() where ponuky_kontrola.admin_oznam_at is null;
  if not found then return jsonb_build_object('ok', false); end if;
  select * into p from public.profiles where id = auth.uid();
  select email into em from auth.users where id = auth.uid();
  return jsonb_build_object('ok', true, 'id', j.id, 'stav', j.schvalenie, 'title', j.title, 'firma', coalesce(j.company_name, p.name), 'city', j.city,
    'type', j.type, 'cat', j.cat, 'pay', j.pay, 'descr', j.descr, 'flags', j.flags, 'email', em, 'ico', p.ico, 'overena', coalesce(p.ico_ok, false));
end $$;
revoke all on function public.jobsy_ponuka_nova(bigint) from public, anon;
grant execute on function public.jobsy_ponuka_nova(bigint) to authenticated;

-- e-mail firme o rozhodnutí: volá správca, ku každému rozhodnutiu raz
create or replace function public.jobsy_ponuka_firme(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j public.jobs; d text; em text;
begin
  if not public.jobsy_is_admin() then raise exception 'Zakázané.' using errcode = '42501'; end if;
  select * into j from public.jobs where id = p_id;
  if not found then return jsonb_build_object('ok', false); end if;
  select u.email into em from auth.users u join public.profiles p on p.id = u.id where u.id = j.company_id and p.role = 'company';
  if em is null then return jsonb_build_object('ok', false); end if;
  update public.ponuky_kontrola set firma_oznam_at = now()
   where job_id = p_id and rozhodnute_at is not null and firma_oznam_at is null returning dovod into d;
  if not found then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'id', j.id, 'stav', j.schvalenie, 'title', j.title, 'firma', j.company_name, 'email', em, 'dovod', d);
end $$;
revoke all on function public.jobsy_ponuka_firme(bigint) from public, anon;
grant execute on function public.jobsy_ponuka_firme(bigint) to authenticated;
