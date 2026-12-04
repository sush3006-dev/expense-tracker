-- =============================================================================
-- FlatPool: Complete Schema (Step 2B Profiles + Step 3 Transactions)
-- Run the Step 3 section (or entire idempotent script) in Supabase SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- STEP 2B: PROFILES
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'MEMBER' check (role in ('MEMBER', 'ADMIN', 'SUPER_ADMIN')),
  created_at timestamptz not null default now()
);

create or replace function public.get_my_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.get_profile_role_by_id(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = p_user_id limit 1;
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
    raise exception 'Role changes must be performed by an administrator in Supabase Dashboard';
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
-- STEP 3: TRANSACTIONS + STRICT 4-EYES RLS
-- -----------------------------------------------------------------------------

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('EXPENSE', 'CONTRI')),
  payment_source text check (payment_source in ('CONTRI_POOL', 'OWN_MONEY')),
  amount numeric not null check (amount > 0),
  note text not null check (length(trim(note)) > 0),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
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

alter table public.transactions
  add column if not exists receipt_url text;

create index if not exists idx_transactions_status_created
  on public.transactions (status, created_at desc);
create index if not exists idx_transactions_user_created
  on public.transactions (user_id, created_at desc);

-- Strict 4-eyes review check:
-- 1. Reviewer cannot review their own row (p_submitter_id <> auth.uid()).
-- 2. ADMIN can review MEMBER or SUPER_ADMIN rows.
-- 3. SUPER_ADMIN can review ADMIN rows.
create or replace function public.can_review_transaction(p_submitter_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_reviewer_role text;
  v_submitter_role text;
begin
  if auth.uid() is null or auth.uid() = p_submitter_id then
    return false;
  end if;

  v_reviewer_role := public.get_my_profile_role();
  v_submitter_role := public.get_profile_role_by_id(p_submitter_id);

  if v_reviewer_role = 'ADMIN' and v_submitter_role in ('MEMBER', 'SUPER_ADMIN') then
    return true;
  end if;

  if v_reviewer_role = 'SUPER_ADMIN' and v_submitter_role = 'ADMIN' then
    return true;
  end if;

  return false;
end;
$$;

-- Integrity trigger: enforce 4-eyes approval fields & immutable submission fields
create or replace function public.enforce_transaction_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status <> 'PENDING' then
    raise exception 'Only PENDING transactions can be reviewed';
  end if;

  if not public.can_review_transaction(old.user_id) then
    raise exception '4-eyes policy violation: you are not authorized to review this transaction';
  end if;

  if new.user_id <> old.user_id
     or new.type <> old.type
     or new.payment_source is distinct from old.payment_source
     or new.amount <> old.amount
     or new.note <> old.note
     or new.receipt_url is distinct from old.receipt_url then
    raise exception 'Reviewers cannot alter transaction details';
  end if;

  if new.status not in ('APPROVED', 'REJECTED') then
    raise exception 'Status must be updated to APPROVED or REJECTED';
  end if;

  if new.status = 'REJECTED' and coalesce(length(trim(new.rejection_reason)), 0) = 0 then
    raise exception 'A rejection reason is required when rejecting a transaction';
  end if;

  if new.status = 'APPROVED' then
    new.rejection_reason := null;
  end if;

  new.reviewed_by := auth.uid();
  new.reviewed_at := now();
  return new;
end;
$$;

drop trigger if exists trg_transactions_enforce_review on public.transactions;
create trigger trg_transactions_enforce_review
  before update on public.transactions
  for each row
  execute function public.enforce_transaction_review();

alter table public.transactions enable row level security;

drop policy if exists "transactions_select_authenticated" on public.transactions;
create policy "transactions_select_authenticated"
  on public.transactions for select
  to authenticated
  using (true);

drop policy if exists "transactions_insert_own_pending" on public.transactions;
create policy "transactions_insert_own_pending"
  on public.transactions for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status = 'PENDING'
  );

drop policy if exists "transactions_update_4eyes_review" on public.transactions;
create policy "transactions_update_4eyes_review"
  on public.transactions for update
  to authenticated
  using (
    status = 'PENDING'
    and public.can_review_transaction(user_id)
  )
  with check (
    status in ('APPROVED', 'REJECTED')
    and public.can_review_transaction(user_id)
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- STORAGE: RECEIPTS BUCKET & POLICIES
-- Path format: <user_id>/<timestamp>.jpg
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
