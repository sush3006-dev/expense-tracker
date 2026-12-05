-- =============================================================================
-- FlatPool: Multi-Community Schema & RLS
-- Admin-Verified (for Members) + 24-Hour Optimistic Review (for Admin)
-- Run this entire idempotent script in the Supabase SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'MEMBER' check (role in ('ADMIN', 'MEMBER')),
  created_at timestamptz not null default now()
);

-- Normalize legacy SUPER_ADMIN rows & update role check constraint if migrating
update public.profiles
set role = 'MEMBER'
where role not in ('ADMIN', 'MEMBER');

do $$
declare
  v_con record;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%SUPER_ADMIN%'
  loop
    execute format('alter table public.profiles drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('ADMIN', 'MEMBER'));

create or replace function public.get_my_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Flatmate'
  );

  insert into public.profiles (id, full_name, email, role)
  values (new.id, v_name, coalesce(new.email, ''), 'MEMBER')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role then
    raise exception 'Role changes must be performed by an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_role_change on public.profiles;
create trigger trg_profiles_prevent_role_change
  before update on public.profiles
  for each row
  execute function public.prevent_self_role_change();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own_member" on public.profiles;
create policy "profiles_insert_own_member"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'MEMBER');

drop policy if exists "profiles_update_own_name_only" on public.profiles;
create policy "profiles_update_own_name_only"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.get_my_profile_role()
  );

-- -----------------------------------------------------------------------------
-- 2. COMMUNITIES & COMMUNITY MEMBERS
-- -----------------------------------------------------------------------------

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  invite_code text unique not null check (invite_code ~ '^[A-Z0-9]{6}$'),
  monthly_contri_amount numeric not null default 0 check (monthly_contri_amount >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.communities
  add column if not exists monthly_contri_amount numeric not null default 0;

alter table public.communities
  drop constraint if exists communities_monthly_contri_amount_check;
alter table public.communities
  add constraint communities_monthly_contri_amount_check check (monthly_contri_amount >= 0);

create table if not exists public.community_members (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'MEMBER' check (role in ('ADMIN', 'MEMBER')),
  status text not null default 'PENDING' check (status in ('PENDING', 'ACTIVE', 'REJECTED')),
  created_at timestamptz not null default now(),
  unique (community_id, user_id)
);

create index if not exists idx_community_members_user_status
  on public.community_members (user_id, status);
create index if not exists idx_community_members_community_status
  on public.community_members (community_id, status);
create index if not exists idx_community_members_lookup
  on public.community_members (community_id, user_id, status);

create or replace function public.is_active_community_member(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.community_members
    where community_id = p_community_id
      and user_id = auth.uid()
      and status = 'ACTIVE'
  );
$$;

create or replace function public.is_community_admin(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.community_members
    where community_id = p_community_id
      and user_id = auth.uid()
      and role = 'ADMIN'
      and status = 'ACTIVE'
  );
$$;

create or replace function public.get_my_community_role(p_community_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.community_members
  where community_id = p_community_id
    and user_id = auth.uid()
    and status = 'ACTIVE'
  limit 1;
$$;

create or replace function public.get_member_community_role(p_community_id uuid, p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.community_members
  where community_id = p_community_id
    and user_id = p_user_id
    and status = 'ACTIVE'
  limit 1;
$$;

-- Safe invite-code lookup without exposing all communities to SELECT *
create or replace function public.find_community_by_invite_code(p_code text)
returns table (
  id uuid,
  name text,
  invite_code text
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.name, c.invite_code
  from public.communities c
  where c.invite_code = upper(trim(coalesce(p_code, '')))
  limit 1;
$$;

alter table public.communities enable row level security;
alter table public.community_members enable row level security;

drop policy if exists "communities_select_member_or_creator" on public.communities;
create policy "communities_select_member_or_creator"
  on public.communities for select
  to authenticated
  using (
    created_by = auth.uid()
    or exists (
      select 1
      from public.community_members cm
      where cm.community_id = communities.id
        and cm.user_id = auth.uid()
    )
  );

drop policy if exists "communities_insert_authenticated" on public.communities;
create policy "communities_insert_authenticated"
  on public.communities for insert
  to authenticated
  with check (created_by = auth.uid());

drop policy if exists "communities_update_admin_only" on public.communities;
create policy "communities_update_admin_only"
  on public.communities for update
  to authenticated
  using (public.is_community_admin(id))
  with check (public.is_community_admin(id));

drop policy if exists "community_members_select_scoped" on public.community_members;
create policy "community_members_select_scoped"
  on public.community_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_active_community_member(community_id)
  );

drop policy if exists "community_members_insert_creator_or_join" on public.community_members;
create policy "community_members_insert_creator_or_join"
  on public.community_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      (
        role = 'ADMIN'
        and status = 'ACTIVE'
        and exists (
          select 1
          from public.communities c
          where c.id = community_id
            and c.created_by = auth.uid()
        )
      )
      or (
        role = 'MEMBER'
        and status = 'PENDING'
      )
    )
  );

drop policy if exists "community_members_update_admin_approve" on public.community_members;
create policy "community_members_update_admin_approve"
  on public.community_members for update
  to authenticated
  using (
    status = 'PENDING'
    and public.get_my_community_role(community_id) = 'ADMIN'
  )
  with check (
    status in ('ACTIVE', 'REJECTED')
    and role = 'MEMBER'
    and public.get_my_community_role(community_id) = 'ADMIN'
  );

drop policy if exists "community_members_delete_own_pending_or_rejected" on public.community_members;
create policy "community_members_delete_own_pending_or_rejected"
  on public.community_members for delete
  to authenticated
  using (
    user_id = auth.uid()
    and status in ('PENDING', 'REJECTED')
  );

-- -----------------------------------------------------------------------------
-- 2B. BILLING CYCLES & MEMBER CYCLE DUES
-- -----------------------------------------------------------------------------

create table if not exists public.billing_cycles (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  label text not null check (length(trim(label)) > 0),
  cycle_month date not null default date_trunc('month', now())::date,
  base_contri_amount numeric not null default 0 check (base_contri_amount >= 0),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'CLOSED')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

alter table public.billing_cycles
  add column if not exists cycle_month date;

-- Backfill cycle_month for existing rows (e.g. 'Dec 2026' -> '2026-12-01')
update public.billing_cycles
set cycle_month = case
  when trim(label) ~ '^[A-Za-z]{3}\s+\d{4}$'
    then date_trunc('month', to_date(trim(label), 'Mon YYYY'))::date
  else date_trunc('month', created_at)::date
end
where cycle_month is null;

alter table public.billing_cycles
  alter column cycle_month set default date_trunc('month', now())::date;
alter table public.billing_cycles
  alter column cycle_month set not null;

-- Real-time calendar guard: block creating any cycle for a future month
create or replace function public.enforce_billing_cycle_calendar_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_month date;
begin
  v_current_month := date_trunc('month', now())::date;
  new.cycle_month := date_trunc('month', coalesce(new.cycle_month, v_current_month))::date;

  if new.cycle_month > v_current_month then
    raise exception 'Cannot start a future billing month before it begins.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_billing_cycles_calendar_guard on public.billing_cycles;
create trigger trg_billing_cycles_calendar_guard
  before insert on public.billing_cycles
  for each row
  execute function public.enforce_billing_cycle_calendar_guard();

create unique index if not exists idx_billing_cycles_one_active_per_community
  on public.billing_cycles (community_id)
  where status = 'ACTIVE';

create index if not exists idx_billing_cycles_community_created
  on public.billing_cycles (community_id, created_at desc);
create index if not exists idx_billing_cycles_community_status
  on public.billing_cycles (community_id, status);

create table if not exists public.member_cycle_dues (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.billing_cycles(id) on delete cascade,
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  base_contri numeric not null default 0 check (base_contri >= 0),
  previous_own_spent numeric not null default 0 check (previous_own_spent >= 0),
  due_amount numeric not null default 0 check (due_amount >= 0),
  notified_at timestamptz not null default now(),
  is_dismissed boolean not null default false,
  unique (cycle_id, user_id)
);

create index if not exists idx_member_cycle_dues_cycle_user
  on public.member_cycle_dues (cycle_id, user_id);
create index if not exists idx_member_cycle_dues_lookup
  on public.member_cycle_dues (cycle_id, user_id);

-- Auto-create an initial ACTIVE cycle when a new community is created
create or replace function public.create_initial_billing_cycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_month date;
begin
  v_current_month := date_trunc('month', now())::date;
  insert into public.billing_cycles (
    community_id,
    label,
    cycle_month,
    base_contri_amount,
    status
  )
  values (
    new.id,
    to_char(v_current_month, 'Mon YYYY'),
    v_current_month,
    coalesce(new.monthly_contri_amount, 0),
    'ACTIVE'
  );
  return new;
end;
$$;

drop trigger if exists trg_communities_create_initial_cycle on public.communities;
create trigger trg_communities_create_initial_cycle
  after insert on public.communities
  for each row
  execute function public.create_initial_billing_cycle();

-- Prevent members from altering due amounts when dismissing notifications
create or replace function public.enforce_member_cycle_due_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id <> old.id
     or new.cycle_id <> old.cycle_id
     or new.community_id <> old.community_id
     or new.user_id <> old.user_id
     or new.base_contri <> old.base_contri
     or new.previous_own_spent <> old.previous_own_spent
     or new.due_amount <> old.due_amount
     or new.notified_at <> old.notified_at then
    raise exception 'Only is_dismissed can be updated on member_cycle_dues';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_member_cycle_dues_enforce_update on public.member_cycle_dues;
create trigger trg_member_cycle_dues_enforce_update
  before update on public.member_cycle_dues
  for each row
  execute function public.enforce_member_cycle_due_update();

alter table public.billing_cycles enable row level security;
alter table public.member_cycle_dues enable row level security;

drop policy if exists "billing_cycles_select_active_member" on public.billing_cycles;
create policy "billing_cycles_select_active_member"
  on public.billing_cycles for select
  to authenticated
  using (public.is_active_community_member(community_id));

drop policy if exists "billing_cycles_insert_admin_only" on public.billing_cycles;
create policy "billing_cycles_insert_admin_only"
  on public.billing_cycles for insert
  to authenticated
  with check (public.is_community_admin(community_id));

drop policy if exists "billing_cycles_update_admin_only" on public.billing_cycles;
create policy "billing_cycles_update_admin_only"
  on public.billing_cycles for update
  to authenticated
  using (public.is_community_admin(community_id))
  with check (public.is_community_admin(community_id));

drop policy if exists "member_cycle_dues_select_active_member" on public.member_cycle_dues;
create policy "member_cycle_dues_select_active_member"
  on public.member_cycle_dues for select
  to authenticated
  using (public.is_active_community_member(community_id));

drop policy if exists "member_cycle_dues_insert_admin_only" on public.member_cycle_dues;
create policy "member_cycle_dues_insert_admin_only"
  on public.member_cycle_dues for insert
  to authenticated
  with check (public.is_community_admin(community_id));

drop policy if exists "member_cycle_dues_update_own_dismiss" on public.member_cycle_dues;
create policy "member_cycle_dues_update_own_dismiss"
  on public.member_cycle_dues for update
  to authenticated
  using (
    user_id = auth.uid()
    and public.is_active_community_member(community_id)
  )
  with check (
    user_id = auth.uid()
    and public.is_active_community_member(community_id)
  );

-- Atomic Month Rollover RPC (Admin Only)
create or replace function public.rollover_billing_cycle(
  p_community_id uuid,
  p_next_label text,
  p_base_contri numeric
)
returns public.billing_cycles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_label text;
  v_prev_cycle_id uuid;
  v_new_cycle public.billing_cycles;
  v_member record;
  v_prev_own_spent numeric;
  v_due numeric;
begin
  if not public.is_community_admin(p_community_id) then
    raise exception 'Only an ACTIVE ADMIN can start a new billing cycle';
  end if;

  v_clean_label := trim(coalesce(p_next_label, ''));
  if length(v_clean_label) = 0 then
    raise exception 'Next month label cannot be empty';
  end if;

  if p_base_contri is null or p_base_contri < 0 then
    raise exception 'Base monthly contri must be 0 or greater';
  end if;

  select id
  into v_prev_cycle_id
  from public.billing_cycles
  where community_id = p_community_id
    and status = 'ACTIVE'
  limit 1;

  if v_prev_cycle_id is not null then
    update public.billing_cycles
    set status = 'CLOSED',
        closed_at = now()
    where id = v_prev_cycle_id;
  end if;

  update public.communities
  set monthly_contri_amount = p_base_contri
  where id = p_community_id;

  insert into public.billing_cycles (
    community_id,
    label,
    cycle_month,
    base_contri_amount,
    status
  )
  values (
    p_community_id,
    v_clean_label,
    date_trunc('month', now())::date,
    p_base_contri,
    'ACTIVE'
  )
  returning * into v_new_cycle;

  for v_member in
    select user_id
    from public.community_members
    where community_id = p_community_id
      and status = 'ACTIVE'
  loop
    v_prev_own_spent := 0;

    if v_prev_cycle_id is not null then
      select coalesce(sum(t.amount), 0)
      into v_prev_own_spent
      from public.transactions t
      where t.community_id = p_community_id
        and t.cycle_id = v_prev_cycle_id
        and t.user_id = v_member.user_id
        and t.type = 'EXPENSE'
        and t.payment_source = 'OWN_MONEY'
        and (
          t.status = 'APPROVED'
          or (
            t.status = 'REVIEW_WINDOW'
            and t.auto_approve_at is not null
            and now() >= t.auto_approve_at
          )
        );
    end if;

    v_due := greatest(0, p_base_contri - v_prev_own_spent);

    insert into public.member_cycle_dues (
      cycle_id,
      community_id,
      user_id,
      base_contri,
      previous_own_spent,
      due_amount
    )
    values (
      v_new_cycle.id,
      p_community_id,
      v_member.user_id,
      p_base_contri,
      v_prev_own_spent,
      v_due
    );
  end loop;

  return v_new_cycle;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. TRANSACTIONS (CYCLE-SCOPED + 24H OPTIMISTIC REVIEW + IMMUTABLE LEDGER)
-- -----------------------------------------------------------------------------

-- Drop legacy single-flat policies/triggers before migrating columns/constraints
drop policy if exists "transactions_select_authenticated" on public.transactions;
drop policy if exists "transactions_insert_own_pending" on public.transactions;
drop policy if exists "transactions_update_4eyes_review" on public.transactions;
drop policy if exists "transactions_delete_own_pending" on public.transactions;
drop trigger if exists trg_transactions_enforce_review on public.transactions;
drop function if exists public.enforce_transaction_review();
drop function if exists public.can_review_transaction(uuid);
drop function if exists public.get_profile_role_by_id(uuid);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  cycle_id uuid not null references public.billing_cycles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('EXPENSE', 'CONTRI')),
  payment_source text check (payment_source in ('CONTRI_POOL', 'OWN_MONEY')),
  amount numeric not null check (amount > 0),
  note text not null check (length(trim(note)) > 0),
  status text not null default 'PENDING' check (
    status in ('PENDING', 'REVIEW_WINDOW', 'FROZEN', 'APPROVED', 'REJECTED')
  ),
  auto_approve_at timestamptz,
  freeze_reason text,
  rejection_reason text,
  receipt_url text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint chk_expense_requires_payment_source check (
    (type = 'EXPENSE' and payment_source is not null)
    or (type = 'CONTRI' and payment_source is null)
  )
);

-- Idempotent column & constraint migrations for pre-existing tables
alter table public.transactions
  add column if not exists community_id uuid references public.communities(id) on delete cascade;
alter table public.transactions
  add column if not exists cycle_id uuid references public.billing_cycles(id) on delete cascade;
alter table public.transactions
  add column if not exists auto_approve_at timestamptz;
alter table public.transactions
  add column if not exists freeze_reason text;
alter table public.transactions
  add column if not exists receipt_url text;

-- Remove legacy pre-community rows if upgrading from single-flat prototype
delete from public.transactions where community_id is null;
alter table public.transactions alter column community_id set not null;

-- Migration: create initial ACTIVE cycle for existing communities and backfill transactions
do $$
declare
  v_comm record;
  v_cycle_id uuid;
begin
  for v_comm in
    select id, monthly_contri_amount
    from public.communities
  loop
    select id
    into v_cycle_id
    from public.billing_cycles
    where community_id = v_comm.id
      and status = 'ACTIVE'
    limit 1;

    if v_cycle_id is null then
      select id
      into v_cycle_id
      from public.billing_cycles
      where community_id = v_comm.id
      order by created_at desc
      limit 1;
    end if;

    if v_cycle_id is null then
      insert into public.billing_cycles (
        community_id,
        label,
        cycle_month,
        base_contri_amount,
        status
      )
      values (
        v_comm.id,
        to_char(now(), 'Mon YYYY'),
        date_trunc('month', now())::date,
        coalesce(v_comm.monthly_contri_amount, 0),
        'ACTIVE'
      )
      returning id into v_cycle_id;
    end if;

    update public.transactions
    set cycle_id = v_cycle_id
    where community_id = v_comm.id
      and cycle_id is null;
  end loop;
end $$;

alter table public.transactions alter column cycle_id set not null;

do $$
declare
  v_con record;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.transactions'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.transactions drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.transactions
  add constraint transactions_status_check
  check (status in ('PENDING', 'REVIEW_WINDOW', 'FROZEN', 'APPROVED', 'REJECTED'));

create index if not exists idx_transactions_community_created
  on public.transactions (community_id, created_at desc);
create index if not exists idx_transactions_community_cycle
  on public.transactions (community_id, cycle_id, created_at desc);
create index if not exists idx_transactions_cycle_created
  on public.transactions (cycle_id, created_at desc);
create index if not exists idx_transactions_status_created
  on public.transactions (status, created_at desc);
create index if not exists idx_transactions_user_created
  on public.transactions (user_id, created_at desc);

-- Insert trigger: require ACTIVE cycle, MEMBER -> PENDING, ADMIN -> REVIEW_WINDOW (24h)
create or replace function public.enforce_transaction_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_role text;
  v_cycle_status text;
begin
  v_actor_id := coalesce(auth.uid(), new.user_id);

  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'Cannot create transactions on behalf of another user';
  end if;

  v_role := public.get_member_community_role(new.community_id, v_actor_id);
  if v_role is null then
    raise exception 'Only ACTIVE members of this community can submit transactions';
  end if;

  if new.cycle_id is null then
    select id
    into new.cycle_id
    from public.billing_cycles
    where community_id = new.community_id
      and status = 'ACTIVE'
    limit 1;
  end if;

  select status
  into v_cycle_status
  from public.billing_cycles
  where id = new.cycle_id
    and community_id = new.community_id
  limit 1;

  if v_cycle_status is null or v_cycle_status <> 'ACTIVE' then
    raise exception 'Transactions can only be added to an ACTIVE billing cycle';
  end if;

  if v_role = 'ADMIN' then
    new.status := 'REVIEW_WINDOW';
    new.auto_approve_at := now() + interval '24 hours';
  else
    new.status := 'PENDING';
    new.auto_approve_at := null;
  end if;

  new.freeze_reason := null;
  new.rejection_reason := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  return new;
end;
$$;

drop trigger if exists trg_transactions_enforce_insert on public.transactions;
create trigger trg_transactions_enforce_insert
  before insert on public.transactions
  for each row
  execute function public.enforce_transaction_insert();

-- Update trigger: enforce 4-eyes rules, 24h window transitions, and immutable ledger
create or replace function public.enforce_transaction_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reviewer_role text;
  v_submitter_role text;
begin
  -- Immutable ledger guard
  if old.status in ('APPROVED', 'REJECTED')
     or (old.status = 'REVIEW_WINDOW' and old.auto_approve_at is not null and now() >= old.auto_approve_at) then
    raise exception 'Immutable ledger: finalized transactions cannot be modified';
  end if;

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if auth.uid() = old.user_id then
    raise exception 'Maker-checker rule: you cannot review your own transaction';
  end if;

  v_reviewer_role := public.get_my_community_role(old.community_id);
  if v_reviewer_role is null then
    raise exception 'Only ACTIVE community members can review transactions';
  end if;

  select role
  into v_submitter_role
  from public.community_members
  where community_id = old.community_id
    and user_id = old.user_id
  limit 1;

  if new.community_id <> old.community_id
     or new.cycle_id <> old.cycle_id
     or new.user_id <> old.user_id
     or new.type <> old.type
     or new.payment_source is distinct from old.payment_source
     or new.amount <> old.amount
     or new.note <> old.note
     or new.receipt_url is distinct from old.receipt_url
     or new.auto_approve_at is distinct from old.auto_approve_at then
    raise exception 'Reviewers cannot alter transaction details';
  end if;

  -- Case 1: ADMIN reviewing a MEMBER's PENDING transaction
  if old.status = 'PENDING' and v_submitter_role = 'MEMBER' then
    if v_reviewer_role <> 'ADMIN' then
      raise exception 'Only an ACTIVE ADMIN can review Member transactions';
    end if;
    if new.status not in ('APPROVED', 'REJECTED') then
      raise exception 'Member PENDING transactions can only move to APPROVED or REJECTED';
    end if;
    if new.status = 'REJECTED' and coalesce(length(trim(new.rejection_reason)), 0) = 0 then
      raise exception 'A rejection reason is required when rejecting a transaction';
    end if;
    if new.status = 'APPROVED' then
      new.rejection_reason := null;
    end if;
    new.freeze_reason := null;

  -- Case 2: MEMBER reviewing an ADMIN's REVIEW_WINDOW transaction before 24h
  elsif old.status = 'REVIEW_WINDOW' and v_submitter_role = 'ADMIN' then
    if v_reviewer_role <> 'MEMBER' then
      raise exception 'Only an ACTIVE MEMBER can review or freeze Admin transactions';
    end if;
    if old.auto_approve_at is null or now() >= old.auto_approve_at then
      raise exception '24-hour review window has expired; transaction is auto-approved';
    end if;
    if new.status not in ('APPROVED', 'FROZEN') then
      raise exception 'Admin REVIEW_WINDOW transactions can only move to APPROVED or FROZEN';
    end if;
    if new.status = 'FROZEN' and coalesce(length(trim(new.freeze_reason)), 0) = 0 then
      raise exception 'A freeze reason is required when freezing an Admin transaction';
    end if;
    if new.status = 'APPROVED' then
      new.freeze_reason := null;
    end if;
    new.rejection_reason := null;

  -- Case 3: MEMBER resolving a FROZEN ADMIN transaction -> APPROVED
  elsif old.status = 'FROZEN' and v_submitter_role = 'ADMIN' then
    if v_reviewer_role <> 'MEMBER' then
      raise exception 'Only an ACTIVE MEMBER can approve a frozen Admin transaction';
    end if;
    if new.status <> 'APPROVED' then
      raise exception 'Frozen transactions can only be updated to APPROVED or deleted by the Admin';
    end if;
    new.rejection_reason := null;

  else
    raise exception 'Unauthorized or invalid transaction review transition';
  end if;

  new.reviewed_by := auth.uid();
  new.reviewed_at := now();
  return new;
end;
$$;

drop trigger if exists trg_transactions_enforce_update on public.transactions;
create trigger trg_transactions_enforce_update
  before update on public.transactions
  for each row
  execute function public.enforce_transaction_update();

alter table public.transactions enable row level security;

drop policy if exists "transactions_select_active_community" on public.transactions;
create policy "transactions_select_active_community"
  on public.transactions for select
  to authenticated
  using (public.is_active_community_member(community_id));

drop policy if exists "transactions_insert_active_community" on public.transactions;
create policy "transactions_insert_active_community"
  on public.transactions for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.is_active_community_member(community_id)
    and exists (
      select 1
      from public.billing_cycles bc
      where bc.id = cycle_id
        and bc.community_id = community_id
        and bc.status = 'ACTIVE'
    )
  );

drop policy if exists "transactions_update_community_review" on public.transactions;
create policy "transactions_update_community_review"
  on public.transactions for update
  to authenticated
  using (
    public.is_active_community_member(community_id)
    and auth.uid() <> user_id
    and (
      (
        status = 'PENDING'
        and public.get_my_community_role(community_id) = 'ADMIN'
      )
      or (
        status = 'REVIEW_WINDOW'
        and auto_approve_at is not null
        and now() < auto_approve_at
        and public.get_my_community_role(community_id) = 'MEMBER'
      )
      or (
        status = 'FROZEN'
        and public.get_my_community_role(community_id) = 'MEMBER'
      )
    )
  )
  with check (
    public.is_active_community_member(community_id)
    and auth.uid() <> user_id
    and status in ('APPROVED', 'REJECTED', 'FROZEN')
  );

drop policy if exists "transactions_delete_own_pending_or_frozen" on public.transactions;
create policy "transactions_delete_own_pending_or_frozen"
  on public.transactions for delete
  to authenticated
  using (
    user_id = auth.uid()
    and public.is_active_community_member(community_id)
    and status in ('PENDING', 'FROZEN')
  );

-- -----------------------------------------------------------------------------
-- 4. REALTIME PUBLICATIONS
-- -----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_members'
  ) then
    alter publication supabase_realtime add table public.community_members;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'communities'
  ) then
    alter publication supabase_realtime add table public.communities;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'billing_cycles'
  ) then
    alter publication supabase_realtime add table public.billing_cycles;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'member_cycle_dues'
  ) then
    alter publication supabase_realtime add table public.member_cycle_dues;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 5. STORAGE: RECEIPTS BUCKET & POLICIES
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = true;

drop policy if exists "receipts_public_read" on storage.objects;
create policy "receipts_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'receipts');

drop policy if exists "receipts_auth_upload_own_folder" on storage.objects;
create policy "receipts_auth_upload_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_auth_delete_own_folder" on storage.objects;
create policy "receipts_auth_delete_own_folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
