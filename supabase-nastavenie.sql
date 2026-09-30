-- ============================================================
-- Jobsy.sk — verejné počty pre úvodnú stránku
-- Spusti raz v Supabase → SQL Editor.
--
-- Funkcia beží s právami vlastníka (security definer), takže
-- obchádza RLS, ale von vráti LEN tri čísla — žiadne mená,
-- e-maily ani iné údaje z tabuľky profiles.
-- ============================================================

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

-- nikto nesmie funkciu meniť, všetci ju môžu len zavolať
revoke all on function public.jobsy_stats() from public;
grant execute on function public.jobsy_stats() to anon, authenticated;

-- test:
-- select public.jobsy_stats();

-- ============================================================
-- Ochrana proti dvojitej prihláške na tú istú ponuku
-- a rozumné predvolené hodnoty stĺpcov.
-- Spusti raz; ak už niečo existuje, príkaz sa len preskočí.
-- ============================================================

-- jeden uchádzač = jedna prihláška na ponuku
create unique index if not exists applications_job_worker_uniq
  on public.applications (job_id, worker_id);

-- nová prihláška čaká, nová ponuka je viditeľná
alter table public.applications alter column status set default 'wait';
alter table public.jobs         alter column active set default true;

-- doplnenie chýbajúcich hodnôt v existujúcich riadkoch
update public.applications set status = 'wait' where status is null;
update public.jobs set active = true where active is null;
