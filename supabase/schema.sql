-- =====================================================================
-- IITK Placement Experiences — database setup (v1)
-- ---------------------------------------------------------------------
-- HOW TO USE: Supabase dashboard -> SQL Editor -> New query ->
-- paste this whole file -> Run. Then run supabase/seed.sql (after
-- putting the first admin's email in it).
--
-- Security model in one line:
--   * Only signed-in users whose email is in allowed_emails AND whose
--     domain is in settings.allowed_domains can read anything.
--   * Members change data ONLY through the functions at the bottom
--     (save_submission, add_company, report_submission, ...), which
--     check permissions themselves.
--   * Admins can also edit the admin tables directly (RLS allows it).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

-- Who may use the site
create table if not exists public.allowed_emails (
  email          text primary key
                 check (email = lower(email) and position('@' in email) > 1),
  role           text not null default 'member' check (role in ('admin', 'member')),
  note           text,
  added_by       text,
  created_at     timestamptz not null default now(),
  last_login_at  timestamptz
);

-- Simple key/value settings (require_approval, allowed_domains)
create table if not exists public.settings (
  key    text primary key,
  value  jsonb not null
);

-- Batch list shown in the form (Y20, Y21, ...)
create table if not exists public.batches (
  name        text primary key,
  sort_order  int  not null default 0,
  active      boolean not null default true
);

-- Company list (searchable dropdown)
create table if not exists public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 120),
  status      text not null default 'approved' check (status in ('approved', 'pending')),
  created_by  uuid,
  created_at  timestamptz not null default now()
);
create unique index if not exists companies_name_unique on public.companies (lower(name));

-- One student's whole story (= one Google Form response)
create table if not exists public.submissions (
  id                uuid primary key default gen_random_uuid(),
  author_id         uuid references auth.users (id) on delete set null,
  status            text not null default 'draft'
                    check (status in ('draft', 'pending', 'published', 'hidden')),
  -- ready for v2 (other IITs, internships)
  college           text not null default 'IIT Kanpur',
  kind              text not null default 'placement' check (kind in ('placement', 'internship')),
  source            text not null default 'website',   -- 'website' or 'google_form'

  -- 1. Basic info
  branch            text,
  degree            text,
  batch             text,
  anonymous         boolean not null default false,

  -- 2. Placement outcome
  final_company_id  uuid references public.companies (id) on delete set null,
  final_role        text,
  job_location      text,
  ctc_range         text,
  is_ppo            boolean,
  campus            text check (campus in ('on', 'off')),

  -- 3. PPO details
  ppo_work          text,
  ppo_extra         text,
  ppo_mentor        text,
  ppo_culture       text,
  ppo_advice        text,

  -- 4. Preparation
  prep_months       text,

  -- 6. Overall advice
  mistakes_to_avoid text,
  overall_advice    text,
  process_feedback  text,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  published_at      timestamptz
);

-- Author identity kept in its own table so anonymous names stay hidden
create table if not exists public.submission_authors (
  submission_id  uuid primary key references public.submissions (id) on delete cascade,
  user_id        uuid,
  name           text,
  email          text
);

-- 4. Preparation by role (one row per role prepared for)
create table if not exists public.role_preps (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references public.submissions (id) on delete cascade,
  role           text not null,
  topics         text,
  resources      text,
  sort_order     int not null default 0
);

-- 5. One block per company interviewed with
create table if not exists public.company_experiences (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references public.submissions (id) on delete cascade,
  company_id     uuid references public.companies (id) on delete set null,
  role           text,
  result         text not null default 'unknown'
                 check (result in ('selected', 'rejected', 'withdrew', 'unknown')),
  num_rounds     int check (num_rounds between 0 and 50),
  impressed      text,   -- what was special / what impressed them
  tips           text,
  mistakes       text,
  difficulty     int check (difficulty between 1 and 5),
  sort_order     int not null default 0,
  created_at     timestamptz not null default now()
);

-- Interview rounds inside a company block.
-- v1 = interview rounds only. Later: add 'oa' to the check below.
create table if not exists public.interview_rounds (
  id             uuid primary key default gen_random_uuid(),
  experience_id  uuid not null references public.company_experiences (id) on delete cascade,
  round_type     text not null default 'technical'
                 check (round_type in ('technical', 'hr', 'managerial', 'gd', 'other')),
  questions      text,
  difficulty     int check (difficulty between 1 and 5),
  sort_order     int not null default 0
);

-- Reports from members ("this post shares confidential questions", ...)
create table if not exists public.reports (
  id              uuid primary key default gen_random_uuid(),
  submission_id   uuid not null references public.submissions (id) on delete cascade,
  reporter_id     uuid,
  reporter_email  text,
  reason          text not null,
  resolved        boolean not null default false,
  created_at      timestamptz not null default now()
);

create index if not exists role_preps_submission_idx on public.role_preps (submission_id);
create index if not exists experiences_submission_idx on public.company_experiences (submission_id);
create index if not exists experiences_company_idx on public.company_experiences (company_id);
create index if not exists rounds_experience_idx on public.interview_rounds (experience_id);
create index if not exists submissions_status_idx on public.submissions (status);

-- Each person can have ONE placement post and ONE internship post.
-- (Older versions allowed only one post per person; this upgrades them.)
alter table public.submissions drop constraint if exists submissions_author_id_key;
create unique index if not exists submissions_author_kind_key on public.submissions (author_id, kind);
create index if not exists submissions_kind_idx on public.submissions (kind);

-- ---------------------------------------------------------------------
-- 2. HELPER FUNCTIONS (permission checks)
-- ---------------------------------------------------------------------

-- Only trust the email when the person signed in with Google (Google has
-- proved they own it). Blocks someone signing up with email+password using
-- another person's address. Add more providers here only if you turn them on.
create or replace function public.current_email()
returns text language sql stable as $$
  select case
    when coalesce(auth.jwt() -> 'app_metadata' ->> 'provider', '') = 'google'
      then lower(coalesce(auth.jwt() ->> 'email', ''))
    else ''
  end;
$$;

create or replace function public.allowed_domains()
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(
    (select array(select lower(jsonb_array_elements_text(value)))
       from settings where key = 'allowed_domains'),
    array['iitk.ac.in']
  );
$$;

create or replace function public.require_approval()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::boolean from settings where key = 'require_approval'), false);
$$;

create or replace function public.is_allowed()
returns boolean language sql stable security definer set search_path = public as $$
  select current_email() <> ''
     and split_part(current_email(), '@', 2) = any (allowed_domains())
     and exists (select 1 from allowed_emails a where a.email = current_email());
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select is_allowed()
     and exists (select 1 from allowed_emails a
                 where a.email = current_email() and a.role = 'admin');
$$;

create or replace function public.can_view_submission(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from submissions s
    where s.id = p_id
      and (is_admin()
           or (is_allowed() and (s.status = 'published' or s.author_id = auth.uid())))
  );
$$;

create or replace function public.can_view_experience(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from company_experiences e
    where e.id = p_id and can_view_submission(e.submission_id)
  );
$$;

create or replace function public.can_see_author(p_submission uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from submissions s
    where s.id = p_submission
      and is_allowed()
      and (s.author_id = auth.uid() or (s.status = 'published' and not s.anonymous))
  );
$$;

-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------

alter table public.allowed_emails      enable row level security;
alter table public.settings            enable row level security;
alter table public.batches             enable row level security;
alter table public.companies           enable row level security;
alter table public.submissions         enable row level security;
alter table public.submission_authors  enable row level security;
alter table public.role_preps          enable row level security;
alter table public.company_experiences enable row level security;
alter table public.interview_rounds    enable row level security;
alter table public.reports             enable row level security;

-- allowed_emails: you can see your own row; admins see and edit all
drop policy if exists allowed_emails_select on public.allowed_emails;
create policy allowed_emails_select on public.allowed_emails
  for select using (email = current_email() or is_admin());
drop policy if exists allowed_emails_admin on public.allowed_emails;
create policy allowed_emails_admin on public.allowed_emails
  for all using (is_admin()) with check (is_admin());

-- settings / batches / companies: members read, admins write
drop policy if exists settings_select on public.settings;
create policy settings_select on public.settings for select using (is_allowed());
drop policy if exists settings_admin on public.settings;
create policy settings_admin on public.settings for all using (is_admin()) with check (is_admin());

drop policy if exists batches_select on public.batches;
create policy batches_select on public.batches for select using (is_allowed());
drop policy if exists batches_admin on public.batches;
create policy batches_admin on public.batches for all using (is_admin()) with check (is_admin());

drop policy if exists companies_select on public.companies;
create policy companies_select on public.companies for select using (is_allowed());
drop policy if exists companies_admin on public.companies;
create policy companies_admin on public.companies for all using (is_admin()) with check (is_admin());

-- submissions: published ones for all members, your own always, admins everything
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions
  for select using (
    is_admin() or (is_allowed() and (status = 'published' or author_id = auth.uid()))
  );
drop policy if exists submissions_admin_update on public.submissions;
create policy submissions_admin_update on public.submissions
  for update using (is_admin()) with check (is_admin());
drop policy if exists submissions_admin_delete on public.submissions;
create policy submissions_admin_delete on public.submissions
  for delete using (is_admin());

-- author names: hidden when anonymous (except for the author and admins)
drop policy if exists authors_select on public.submission_authors;
create policy authors_select on public.submission_authors
  for select using (can_see_author(submission_id));

-- child tables: readable when the parent submission is readable
drop policy if exists role_preps_select on public.role_preps;
create policy role_preps_select on public.role_preps
  for select using (can_view_submission(submission_id));

drop policy if exists experiences_select on public.company_experiences;
create policy experiences_select on public.company_experiences
  for select using (can_view_submission(submission_id));

drop policy if exists rounds_select on public.interview_rounds;
create policy rounds_select on public.interview_rounds
  for select using (can_view_experience(experience_id));

-- reports: only admins read and resolve
drop policy if exists reports_admin on public.reports;
create policy reports_admin on public.reports
  for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------
-- 4. SAFETY TRIGGERS
-- ---------------------------------------------------------------------

-- Never let the last admin be removed or demoted
create or replace function public.keep_one_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'DELETE' and old.role = 'admin')
     or (tg_op = 'UPDATE' and old.role = 'admin' and new.role <> 'admin') then
    if (select count(*) from allowed_emails where role = 'admin' and email <> old.email) = 0 then
      raise exception 'At least one admin must remain.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists keep_one_admin_trg on public.allowed_emails;
create trigger keep_one_admin_trg
  before update or delete on public.allowed_emails
  for each row execute function public.keep_one_admin();

-- Keep updated_at / published_at correct
create or replace function public.submissions_timestamps()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists submissions_timestamps_trg on public.submissions;
create trigger submissions_timestamps_trg
  before insert or update on public.submissions
  for each row execute function public.submissions_timestamps();

-- ---------------------------------------------------------------------
-- 5. VIEWS used by the browse pages (they respect the RLS above)
-- ---------------------------------------------------------------------

drop view if exists public.company_stats;
drop view if exists public.experience_feed;
drop view if exists public.prep_feed;

create view public.experience_feed with (security_invoker = true) as
select
  e.id,
  e.submission_id,
  e.company_id,
  c.name                                   as company_name,
  e.role,
  e.result,
  e.difficulty,
  e.num_rounds,
  e.impressed,
  e.tips,
  e.mistakes,
  s.branch,
  s.batch,
  s.degree,
  s.is_ppo,
  s.campus,
  s.anonymous,
  s.college,
  s.kind,
  s.published_at,
  case when s.anonymous then null else a.name end as author_name,
  (select count(*) from public.interview_rounds r where r.experience_id = e.id) as round_count,
  coalesce((select string_agg(coalesce(r.questions, ''), ' ')
            from public.interview_rounds r where r.experience_id = e.id), '') as rounds_text
from public.company_experiences e
join public.submissions s on s.id = e.submission_id and s.status = 'published'
left join public.companies c on c.id = e.company_id
left join public.submission_authors a on a.submission_id = s.id;

create view public.company_stats with (security_invoker = true) as
select
  c.id,
  c.name,
  count(f.id)                                         as experience_count,
  count(f.id) filter (where f.result = 'selected')    as selected_count
from public.companies c
left join public.experience_feed f on f.company_id = c.id
where c.status = 'approved'
group by c.id, c.name;

create view public.prep_feed with (security_invoker = true) as
select
  p.id,
  p.submission_id,
  p.role,
  p.topics,
  p.resources,
  s.branch,
  s.batch,
  s.prep_months,
  s.published_at,
  s.kind,
  c.name                                            as final_company_name,
  case when s.anonymous then null else a.name end   as author_name
from public.role_preps p
join public.submissions s on s.id = p.submission_id and s.status = 'published'
left join public.companies c on c.id = s.final_company_id
left join public.submission_authors a on a.submission_id = s.id;

-- ---------------------------------------------------------------------
-- 6. FUNCTIONS MEMBERS CALL (all permission checks happen inside)
-- ---------------------------------------------------------------------

-- What can the current user do? Used by the website on every page.
create or replace function public.my_access()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('allowed', is_allowed(), 'admin', is_admin(), 'email', current_email());
$$;

-- Called right after login: records the login time, says if access is allowed
create or replace function public.touch_login()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not is_allowed() then return false; end if;
  update allowed_emails set last_login_at = now() where email = current_email();
  return true;
end;
$$;

-- Find a company by name, or create it as 'pending' (admins: 'approved')
create or replace function public.add_company(p_name text)
returns public.companies language plpgsql security definer set search_path = public as $$
declare
  v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_row  companies;
begin
  if not is_allowed() then raise exception 'Not allowed'; end if;
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Company name must be 2 to 120 characters.';
  end if;
  select * into v_row from companies where lower(name) = lower(v_name);
  if found then return v_row; end if;
  insert into companies (name, status, created_by)
  values (v_name, case when is_admin() then 'approved' else 'pending' end, auth.uid())
  returning * into v_row;
  return v_row;
end;
$$;

-- Small helper: '' -> null
create or replace function public.clean(p text)
returns text language sql immutable as $$
  select nullif(trim(coalesce(p, '')), '');
$$;

create or replace function public.clean_int(p text)
returns int language sql immutable as $$
  select case when trim(coalesce(p, '')) ~ '^\d+$' then trim(p)::int else null end;
$$;

-- Save the logged-in user's whole story in one go.
--   p_publish = false -> save as draft (a published post stays published)
--   p_publish = true  -> check required fields and publish
--                        (goes to 'pending' if admins turned on approval)
create or replace function public.save_submission(p_payload jsonb, p_publish boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid       uuid := auth.uid();
  v_id        uuid;
  v_old       text;
  v_status    text;
  v_exp       jsonb;
  v_round     jsonb;
  v_prep      jsonb;
  v_exp_id    uuid;
  i           int := 0;
  j           int;
  v_missing   text[] := '{}';
  v_kind      text := case when p_payload ->> 'kind' = 'internship' then 'internship' else 'placement' end;
begin
  if v_uid is null or not is_allowed() then
    raise exception 'You do not have access.';
  end if;

  if p_publish then
    if clean(p_payload ->> 'display_name') is null then v_missing := array_append(v_missing, 'Your name'::text); end if;
    if clean(p_payload ->> 'branch') is null then v_missing := array_append(v_missing, 'Branch'::text); end if;
    if clean(p_payload ->> 'batch') is null then v_missing := array_append(v_missing, 'Batch'::text); end if;
    if clean(p_payload ->> 'final_company_id') is null then
      v_missing := array_append(v_missing,
        case when v_kind = 'internship' then 'Company you interned at' else 'Company you got placed in' end);
    end if;
    -- PPO yes/no is required for placements only (for interns it may not be known yet)
    if v_kind = 'placement'
       and (p_payload -> 'is_ppo' is null or jsonb_typeof(p_payload -> 'is_ppo') <> 'boolean') then
      v_missing := array_append(v_missing, 'PPO (yes/no)'::text);
    end if;
    if coalesce(p_payload ->> 'campus', '') not in ('on', 'off') then
      v_missing := array_append(v_missing, 'On-campus / Off-campus'::text);
    end if;
    if jsonb_array_length(coalesce(p_payload -> 'experiences', '[]'::jsonb)) = 0 then
      v_missing := array_append(v_missing, 'At least one company interview'::text);
    end if;
    if exists (select 1 from jsonb_array_elements(coalesce(p_payload -> 'experiences', '[]'::jsonb)) x
               where clean(x ->> 'company_id') is null) then
      v_missing := array_append(v_missing, 'Company name in every interview block'::text);
    end if;
    if array_length(v_missing, 1) > 0 then
      raise exception 'Please fill: %', array_to_string(v_missing, ', ');
    end if;
  end if;

  select id, status into v_id, v_old from submissions where author_id = v_uid and kind = v_kind;

  if v_old = 'hidden' then
    v_status := 'hidden';                      -- only admins can un-hide
  elsif p_publish then
    v_status := case when require_approval() and v_old is distinct from 'published'
                     then 'pending' else 'published' end;
  else
    v_status := coalesce(v_old, 'draft');      -- draft save keeps current state
  end if;

  if v_id is null then
    insert into submissions (author_id, status, kind) values (v_uid, v_status, v_kind) returning id into v_id;
  end if;

  update submissions set
    status            = v_status,
    branch            = clean(p_payload ->> 'branch'),
    degree            = clean(p_payload ->> 'degree'),
    batch             = clean(p_payload ->> 'batch'),
    anonymous         = coalesce((p_payload ->> 'anonymous')::boolean, false),
    final_company_id  = clean(p_payload ->> 'final_company_id')::uuid,
    final_role        = clean(p_payload ->> 'final_role'),
    job_location      = clean(p_payload ->> 'job_location'),
    ctc_range         = clean(p_payload ->> 'ctc_range'),
    is_ppo            = case when jsonb_typeof(p_payload -> 'is_ppo') = 'boolean'
                             then (p_payload ->> 'is_ppo')::boolean end,
    campus            = case when p_payload ->> 'campus' in ('on', 'off') then p_payload ->> 'campus' end,
    ppo_work          = clean(p_payload ->> 'ppo_work'),
    ppo_extra         = clean(p_payload ->> 'ppo_extra'),
    ppo_mentor        = clean(p_payload ->> 'ppo_mentor'),
    ppo_culture       = clean(p_payload ->> 'ppo_culture'),
    ppo_advice        = clean(p_payload ->> 'ppo_advice'),
    prep_months       = clean(p_payload ->> 'prep_months'),
    mistakes_to_avoid = clean(p_payload ->> 'mistakes_to_avoid'),
    overall_advice    = clean(p_payload ->> 'overall_advice'),
    process_feedback  = clean(p_payload ->> 'process_feedback')
  where id = v_id;

  insert into submission_authors (submission_id, user_id, name, email)
  values (v_id, v_uid, clean(p_payload ->> 'display_name'), current_email())
  on conflict (submission_id) do update
    set name = excluded.name, email = excluded.email, user_id = excluded.user_id;

  -- replace role preps
  delete from role_preps where submission_id = v_id;
  for v_prep in select * from jsonb_array_elements(coalesce(p_payload -> 'role_preps', '[]'::jsonb)) loop
    if clean(v_prep ->> 'role') is not null then
      insert into role_preps (submission_id, role, topics, resources, sort_order)
      values (v_id, clean(v_prep ->> 'role'), clean(v_prep ->> 'topics'),
              clean(v_prep ->> 'resources'), i);
      i := i + 1;
    end if;
  end loop;

  -- replace company experiences (+ their rounds)
  delete from company_experiences where submission_id = v_id;
  i := 0;
  for v_exp in select * from jsonb_array_elements(coalesce(p_payload -> 'experiences', '[]'::jsonb)) loop
    insert into company_experiences
      (submission_id, company_id, role, result, num_rounds, impressed, tips, mistakes, difficulty, sort_order)
    values (
      v_id,
      clean(v_exp ->> 'company_id')::uuid,
      clean(v_exp ->> 'role'),
      case when v_exp ->> 'result' in ('selected', 'rejected', 'withdrew') then v_exp ->> 'result' else 'unknown' end,
      (select count(*) from jsonb_array_elements(coalesce(v_exp -> 'rounds', '[]'::jsonb)))::int,
      clean(v_exp ->> 'impressed'),
      clean(v_exp ->> 'tips'),
      clean(v_exp ->> 'mistakes'),
      case when clean_int(v_exp ->> 'difficulty') between 1 and 5 then clean_int(v_exp ->> 'difficulty') end,
      i
    ) returning id into v_exp_id;
    i := i + 1;

    j := 0;
    for v_round in select * from jsonb_array_elements(coalesce(v_exp -> 'rounds', '[]'::jsonb)) loop
      insert into interview_rounds (experience_id, round_type, questions, difficulty, sort_order)
      values (
        v_exp_id,
        case when v_round ->> 'round_type' in ('technical', 'hr', 'managerial', 'gd', 'other')
             then v_round ->> 'round_type' else 'other' end,
        clean(v_round ->> 'questions'),
        case when clean_int(v_round ->> 'difficulty') between 1 and 5 then clean_int(v_round ->> 'difficulty') end,
        j
      );
      j := j + 1;
    end loop;
  end loop;

  return v_id;
end;
$$;

drop function if exists public.delete_my_submission();
create or replace function public.delete_my_submission(p_kind text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not is_allowed() then raise exception 'You do not have access.'; end if;
  delete from submissions where author_id = auth.uid() and (p_kind is null or kind = p_kind);
end;
$$;

create or replace function public.report_submission(p_submission uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_allowed() then raise exception 'You do not have access.'; end if;
  if not can_view_submission(p_submission) then raise exception 'Post not found.'; end if;
  if clean(p_reason) is null then raise exception 'Please write a reason.'; end if;
  insert into reports (submission_id, reporter_id, reporter_email, reason)
  values (p_submission, auth.uid(), current_email(), left(clean(p_reason), 1000));
end;
$$;

-- ---------------------------------------------------------------------
-- 7. ADMIN FUNCTIONS
-- ---------------------------------------------------------------------

-- Add many emails at once. Returns how many were new.
create or replace function public.admin_add_emails(p_emails text[], p_role text default 'member')
returns int language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  if p_role not in ('admin', 'member') then raise exception 'Bad role.'; end if;
  with cleaned as (
    select distinct lower(trim(e)) as email from unnest(p_emails) e
    where trim(e) ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ), ins as (
    insert into allowed_emails (email, role, added_by)
    select email, p_role, current_email() from cleaned
    on conflict (email) do nothing
    returning 1
  )
  select count(*) into v_count from ins;
  return v_count;
end;
$$;

-- Add many companies at once (approved). Returns how many were new.
create or replace function public.admin_import_companies(p_names text[])
returns int language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  with cleaned as (
    select distinct on (lower(n)) n
    from (select regexp_replace(trim(x), '\s+', ' ', 'g') as n from unnest(p_names) x) t
    where length(n) between 2 and 120
  ), ins as (
    insert into companies (name, status, created_by)
    select n, 'approved', auth.uid() from cleaned
    on conflict ((lower(name))) do nothing
    returning 1
  )
  select count(*) into v_count from ins;
  return v_count;
end;
$$;

-- Move everything from one company to another, then delete the first one.
-- Example: merge "Goldman Sach" (typo) into "Goldman Sachs".
create or replace function public.admin_merge_companies(p_from uuid, p_into uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  if p_from = p_into then raise exception 'Pick two different companies.'; end if;
  if not exists (select 1 from companies where id = p_into) then raise exception 'Target company not found.'; end if;
  update company_experiences set company_id = p_into where company_id = p_from;
  update submissions set final_company_id = p_into where final_company_id = p_from;
  update companies set status = 'approved' where id = p_into;
  delete from companies where id = p_from;
end;
$$;

-- Admins see real names (even for anonymous posts)
drop function if exists public.admin_list_submissions();
create or replace function public.admin_list_submissions()
returns table (
  id uuid, kind text, status text, author_name text, author_email text, anonymous boolean,
  branch text, batch text, company_name text, source text,
  open_reports bigint, updated_at timestamptz
) language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  return query
    select s.id, s.kind, s.status, a.name, a.email, s.anonymous, s.branch, s.batch, c.name, s.source,
           (select count(*) from reports r where r.submission_id = s.id and not r.resolved),
           s.updated_at
    from submissions s
    left join submission_authors a on a.submission_id = s.id
    left join companies c on c.id = s.final_company_id
    order by s.updated_at desc;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. GRANTS (functions callable by signed-in users only)
-- ---------------------------------------------------------------------
revoke execute on function public.save_submission(jsonb, boolean) from public, anon;
revoke execute on function public.delete_my_submission(text) from public, anon;
revoke execute on function public.report_submission(uuid, text) from public, anon;
revoke execute on function public.add_company(text) from public, anon;
revoke execute on function public.touch_login() from public, anon;
revoke execute on function public.my_access() from public, anon;
revoke execute on function public.admin_add_emails(text[], text) from public, anon;
revoke execute on function public.admin_import_companies(text[]) from public, anon;
revoke execute on function public.admin_merge_companies(uuid, uuid) from public, anon;
revoke execute on function public.admin_list_submissions() from public, anon;

grant execute on function public.save_submission(jsonb, boolean) to authenticated;
grant execute on function public.delete_my_submission(text) to authenticated;
grant execute on function public.report_submission(uuid, text) to authenticated;
grant execute on function public.add_company(text) to authenticated;
grant execute on function public.touch_login() to authenticated;
grant execute on function public.my_access() to authenticated;
grant execute on function public.admin_add_emails(text[], text) to authenticated;
grant execute on function public.admin_import_companies(text[]) to authenticated;
grant execute on function public.admin_merge_companies(uuid, uuid) to authenticated;
grant execute on function public.admin_list_submissions() to authenticated;
