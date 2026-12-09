-- SWAPIN donation workflow upgrade.
-- Run once in the Supabase SQL Editor after schema.sql.

-- Keep existing accounts working while adding safe self-selected donor/partner roles.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('user', 'donor', 'partner', 'admin'));

alter table public.donation_requests
  add column if not exists weight_kg numeric(8,2) not null default 0,
  add column if not exists condition_assessment text,
  add column if not exists recipient_name text;

alter table public.drop_points
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists point_type text not null default 'donation';

create table if not exists public.pickup_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  address text not null,
  city text not null default '',
  fabric_type text not null default 'Mixed fabric',
  weight_kg numeric(8,2) not null check (weight_kg > 0),
  preferred_date date,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','processing','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pickup_requests_status_created_idx
  on public.pickup_requests (status, created_at desc);
create index if not exists pickup_requests_user_created_idx
  on public.pickup_requests (user_id, created_at desc);
create index if not exists donation_requests_user_created_idx
  on public.donation_requests (user_id, created_at desc);

create or replace function public.is_partner_or_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('partner', 'admin')
  );
$$;

-- A signup may select donor or partner; admin assignment remains a trusted admin action.
create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    case when new.raw_user_meta_data ->> 'role' in ('donor', 'partner')
      then new.raw_user_meta_data ->> 'role' else 'user' end
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert or update of email on auth.users
for each row execute procedure public.create_profile_for_new_user();

alter table public.pickup_requests enable row level security;

-- RLS controls which rows each signed-in user can read or change.
-- These grants are needed before the policies can take effect through the API.
grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.pickup_requests to authenticated;
grant select on table public.clothing_items, public.drop_points to anon, authenticated;
grant insert, update, delete on table public.clothing_items to authenticated;
grant insert, update, delete on table public.drop_points to authenticated;
grant select, insert, update on table public.donation_requests to authenticated;
grant select, insert on table public.swap_requests to authenticated;
grant select, update on table public.notifications to authenticated;

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role in ('user','donor','partner'));

drop policy if exists pickup_requests_select on public.pickup_requests;
create policy pickup_requests_select on public.pickup_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.is_partner_or_admin());
drop policy if exists pickup_requests_insert on public.pickup_requests;
create policy pickup_requests_insert on public.pickup_requests for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists pickup_requests_update on public.pickup_requests;
create policy pickup_requests_update on public.pickup_requests for update to authenticated
  using (public.is_partner_or_admin() or (user_id = (select auth.uid()) and status = 'pending'))
  with check (public.is_partner_or_admin() or (user_id = (select auth.uid()) and status in ('pending','cancelled')));
drop policy if exists pickup_requests_delete on public.pickup_requests;
create policy pickup_requests_delete on public.pickup_requests for delete to authenticated
  using (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists donations_update on public.donation_requests;
create policy donations_update on public.donation_requests for update to authenticated
  using ((user_id = (select auth.uid()) and status = 'pending') or public.is_admin())
  with check ((user_id = (select auth.uid()) and status in ('pending','cancelled')) or public.is_admin());

drop policy if exists swaps_update on public.swap_requests;
create policy swaps_update on public.swap_requests for update to authenticated
  using (false) with check (false);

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

-- Return aggregate impact without exposing who donated which items.
create or replace function public.donation_weight_by_city()
returns table (city text, total_weight_kg numeric, donation_count bigint)
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(dp.city, ''), 'Lokasi belum ditentukan') as city,
         coalesce(sum(dr.weight_kg), 0)::numeric as total_weight_kg,
         count(dr.id) as donation_count
  from public.donation_requests dr
  left join public.drop_points dp on dp.id = dr.drop_point_id
  where dr.status <> 'cancelled'
  group by coalesce(nullif(dp.city, ''), 'Lokasi belum ditentukan')
  order by total_weight_kg desc;
$$;
grant execute on function public.donation_weight_by_city() to authenticated;
