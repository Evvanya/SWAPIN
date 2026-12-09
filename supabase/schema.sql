-- SWAPIN Supabase schema. Run once from the Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  phone text,
  bio text,
  location text,
  role text not null default 'user' check (role in ('user','admin')),
  statistics jsonb not null default '{"itemsOwned":0,"itemsSwapped":0,"itemsDonated":0,"totalSwapPoints":0}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  category text not null,
  size text,
  color text,
  condition text,
  image_url text,
  availability boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.swap_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  requested_id uuid not null references public.profiles(id) on delete cascade,
  clothing_item_id uuid references public.clothing_items(id) on delete set null,
  message text not null default '',
  status text not null default 'pending' check (status in ('pending','accepted','declined','completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.drop_points (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  city text not null default '',
  opening_hours text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.donation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  clothing_ids uuid[] not null,
  drop_point_id uuid not null references public.drop_points(id),
  status text not null default 'pending' check (status in ('pending','received','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Bring databases created from the earlier draft schema up to this version.
alter table public.profiles add column if not exists email text not null default '';
alter table public.profiles add column if not exists display_name text not null default '';
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists location text;
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists statistics jsonb not null default '{"itemsOwned":0,"itemsSwapped":0,"itemsDonated":0,"totalSwapPoints":0}'::jsonb;
alter table public.clothing_items add column if not exists name text;
alter table public.clothing_items add column if not exists color text;
alter table public.clothing_items add column if not exists image_url text;
alter table public.clothing_items add column if not exists availability boolean not null default true;
alter table public.clothing_items add column if not exists created_at timestamptz not null default now();
alter table public.clothing_items add column if not exists title text;
update public.clothing_items set name = coalesce(nullif(name, ''), nullif(title, ''), 'Clothing item') where name is null or name = '';
alter table public.clothing_items alter column name set not null;
alter table public.swap_requests add column if not exists requested_id uuid references public.profiles(id) on delete cascade;
alter table public.swap_requests add column if not exists clothing_item_id uuid references public.clothing_items(id) on delete set null;
alter table public.swap_requests add column if not exists message text not null default '';
alter table public.swap_requests add column if not exists status text not null default 'pending';
alter table public.swap_requests add column if not exists created_at timestamptz not null default now();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin');
$$;

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert or update of email on auth.users
for each row execute procedure public.create_profile_for_new_user();

-- Existing Auth users predate this schema in some projects. Create their
-- application profiles too; keep existing profile names/roles/statistics.
insert into public.profiles (id, email, display_name)
select u.id, coalesce(u.email, ''), coalesce(u.raw_user_meta_data ->> 'name', '')
from auth.users u
on conflict (id) do update
set email = excluded.email,
    display_name = case
      when public.profiles.display_name = '' then excluded.display_name
      else public.profiles.display_name
    end;

alter table public.profiles enable row level security;
alter table public.clothing_items enable row level security;
alter table public.swap_requests enable row level security;
alter table public.drop_points enable row level security;
alter table public.donation_requests enable row level security;
alter table public.notifications enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()) and role = 'user');
drop policy if exists profiles_admin on public.profiles;
create policy profiles_admin on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists clothing_select on public.clothing_items;
create policy clothing_select on public.clothing_items for select using (availability or user_id = (select auth.uid()) or public.is_admin());
drop policy if exists clothing_insert on public.clothing_items;
create policy clothing_insert on public.clothing_items for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists clothing_update on public.clothing_items;
create policy clothing_update on public.clothing_items for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists clothing_delete on public.clothing_items;
create policy clothing_delete on public.clothing_items for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists swaps_select on public.swap_requests;
create policy swaps_select on public.swap_requests for select to authenticated using (requester_id = (select auth.uid()) or requested_id = (select auth.uid()) or public.is_admin());
drop policy if exists swaps_insert on public.swap_requests;
create policy swaps_insert on public.swap_requests for insert to authenticated with check (requester_id = (select auth.uid()));
drop policy if exists swaps_update on public.swap_requests;
create policy swaps_update on public.swap_requests for update to authenticated using (false) with check (false);

drop policy if exists drop_points_select on public.drop_points;
create policy drop_points_select on public.drop_points for select using (active or public.is_admin());
drop policy if exists drop_points_admin on public.drop_points;
create policy drop_points_admin on public.drop_points for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists donations_select on public.donation_requests;
create policy donations_select on public.donation_requests for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists donations_insert on public.donation_requests;
create policy donations_insert on public.donation_requests for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists donations_update on public.donation_requests;
create policy donations_update on public.donation_requests for update to authenticated
  using ((user_id = (select auth.uid()) and status = 'pending') or public.is_admin())
  with check ((user_id = (select auth.uid()) and status in ('pending','cancelled')) or public.is_admin());

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clothing-images', 'clothing-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists clothing_images_read on storage.objects;
create policy clothing_images_read on storage.objects for select using (bucket_id = 'clothing-images');
drop policy if exists clothing_images_insert on storage.objects;
create policy clothing_images_insert on storage.objects for insert to authenticated with check (bucket_id = 'clothing-images' and (storage.foldername(name))[1] = 'clothes' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists clothing_images_update on storage.objects;
create policy clothing_images_update on storage.objects for update to authenticated using (bucket_id = 'clothing-images' and (storage.foldername(name))[2] = (select auth.uid())::text) with check (bucket_id = 'clothing-images' and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists clothing_images_delete on storage.objects;
create policy clothing_images_delete on storage.objects for delete to authenticated using (bucket_id = 'clothing-images' and (storage.foldername(name))[2] = (select auth.uid())::text);

-- RLS policies above scope these permissions to each signed-in user's rows.
grant select, update on table public.profiles to authenticated;
grant select on table public.clothing_items, public.drop_points to anon, authenticated;
grant insert, update, delete on table public.clothing_items to authenticated;
grant insert, update, delete on table public.drop_points to authenticated;
grant select, insert, update on table public.donation_requests to authenticated;
grant select, insert on table public.swap_requests to authenticated;
grant select, update on table public.notifications to authenticated;

-- Respond atomically so an accepted item cannot be accepted twice.
create or replace function public.respond_to_swap(p_request_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_item uuid;
  v_current_status text;
begin
  if p_status not in ('accepted', 'declined') then raise exception 'Invalid swap response'; end if;
  select s.requested_id, s.clothing_item_id, s.status
    into v_owner, v_item, v_current_status
    from public.swap_requests s where s.id = p_request_id for update;
  if not found then raise exception 'Swap request not found'; end if;
  if v_owner <> (select auth.uid()) and not public.is_admin() then
    raise exception 'Not allowed to respond to this request';
  end if;
  if v_current_status <> 'pending' then raise exception 'Swap request is no longer pending'; end if;
  if p_status = 'accepted' and v_item is not null then
    update public.clothing_items set availability = false
      where id = v_item and user_id = v_owner and availability = true;
    if not found then raise exception 'This item is no longer available'; end if;
  end if;
  update public.swap_requests set status = p_status where id = p_request_id;
end;
$$;
revoke all on function public.respond_to_swap(uuid, text) from public, anon;
grant execute on function public.respond_to_swap(uuid, text) to authenticated;
