-- Add safe ownership for Creator pickup tasks. This migration only adds a column,
-- index, policies and RPC functions; existing pickup records remain intact.

alter table public.pickup_requests
  add column if not exists assigned_partner_id uuid references public.profiles(id) on delete set null;

create index if not exists pickup_requests_partner_status_created_idx
  on public.pickup_requests (assigned_partner_id, status, created_at);

-- Partners see new unclaimed tasks and tasks assigned to themselves. Admins
-- retain access to the full queue; donors only see their own requests.
drop policy if exists pickup_requests_select on public.pickup_requests;
create policy pickup_requests_select on public.pickup_requests for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      public.is_partner_or_admin()
      and (
        public.is_admin()
        or status = 'pending'
        or (status = 'processing' and assigned_partner_id is null)
        or assigned_partner_id = (select auth.uid())
      )
    )
  );

create or replace function public.claim_pickup_request(p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  actor_role text;
begin
  select p.role into actor_role from public.profiles p where p.id = actor_id;
  if actor_id is null or actor_role is distinct from 'partner' then return false; end if;

  update public.pickup_requests
    set status = 'processing', assigned_partner_id = actor_id, updated_at = now()
    where id = p_request_id and status = 'pending';
  if found then return true; end if;

  -- Also let a partner safely adopt an older in-progress request created
  -- before this migration. Only the first claimant can take ownership.
  update public.pickup_requests
    set assigned_partner_id = actor_id, updated_at = now()
    where id = p_request_id and status = 'processing'
      and (assigned_partner_id is null or assigned_partner_id = actor_id);
  return found;
end;
$$;

create or replace function public.complete_pickup_request(p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  actor_role text;
begin
  select p.role into actor_role from public.profiles p where p.id = actor_id;
  if actor_id is null or actor_role is distinct from 'partner' then return false; end if;

  update public.pickup_requests
    set status = 'completed', updated_at = now()
    where id = p_request_id and status = 'processing' and assigned_partner_id = actor_id;
  if found then return true; end if;

  return exists (
    select 1 from public.pickup_requests
    where id = p_request_id and status = 'completed' and assigned_partner_id = actor_id
  );
end;
$$;

revoke all on function public.claim_pickup_request(uuid) from public, anon;
revoke all on function public.complete_pickup_request(uuid) from public, anon;
grant execute on function public.claim_pickup_request(uuid) to authenticated;
grant execute on function public.complete_pickup_request(uuid) to authenticated;
