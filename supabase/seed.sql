-- =====================================================================
-- First-time data. Run AFTER schema.sql.
-- 1) Put the real admin emails below (must be @iitk.ac.in).
-- 2) Run the whole file once in the Supabase SQL Editor.
-- =====================================================================

-- >>> CHANGE THESE TWO LINES <<<
insert into public.allowed_emails (email, role, added_by) values
  ('nirajkp24@iitk.ac.in',  'admin', 'seed')
on conflict (email) do update set role = 'admin';

-- Settings
insert into public.settings (key, value) values
  ('require_approval', 'false'::jsonb),
  ('allowed_domains',  '["iitk.ac.in"]'::jsonb)
on conflict (key) do nothing;

-- Batches: Y15 ... current year (admins can add/remove more later)
insert into public.batches (name, sort_order, active)
select 'Y' || lpad((y % 100)::text, 2, '0'), y, true
from generate_series(2015, extract(year from now())::int) as y
on conflict (name) do nothing;

-- A few starter companies (use Admin -> Companies -> Bulk import for the full list)
insert into public.companies (name, status) values
  ('Google', 'approved'), ('Microsoft', 'approved'), ('Amazon', 'approved'),
  ('Goldman Sachs', 'approved'), ('Uber', 'approved'), ('Adobe', 'approved'),
  ('Oracle', 'approved'), ('Qualcomm', 'approved'), ('Texas Instruments', 'approved'),
  ('Tower Research Capital', 'approved'), ('Graviton Research Capital', 'approved'),
  ('Quadeye', 'approved'), ('Optiver', 'approved'), ('Jane Street', 'approved'),
  ('American Express', 'approved'), ('JP Morgan Chase', 'approved'),
  ('Boston Consulting Group', 'approved'), ('McKinsey & Company', 'approved'),
  ('Bain & Company', 'approved'), ('Flipkart', 'approved'), ('Rubrik', 'approved'),
  ('Databricks', 'approved'), ('Samsung R&D', 'approved'), ('Intel', 'approved'),
  ('Nvidia', 'approved'), ('ITC', 'approved'), ('Hindustan Unilever', 'approved')
on conflict ((lower(name))) do nothing;
