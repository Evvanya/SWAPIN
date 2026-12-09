-- Run after schema.sql in Supabase SQL Editor.
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'profiles',
    'clothing_items',
    'swap_requests',
    'drop_points',
    'donation_requests',
    'notifications'
  )
order by table_name;

-- Existing Supabase Auth users should each have a public profile row.
select
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.profiles) as profile_rows;
