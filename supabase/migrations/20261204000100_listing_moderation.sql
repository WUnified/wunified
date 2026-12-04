-- Moderation is independent of the seller-controlled listing status.
alter table public.market_listings
  add column moderation_hidden boolean not null default false;

-- A row policy cannot prevent a seller from changing a particular column.
revoke insert, update on public.market_listings from public, anon, authenticated;
grant insert (id, seller_id, title, description, category, price, condition, status, images, created_at, updated_at)
  on public.market_listings to authenticated;
grant update (id, seller_id, title, description, category, price, condition, status, images, created_at, updated_at)
  on public.market_listings to authenticated;

drop policy "market_listings_select_public" on public.market_listings;
create policy "market_listings_select_visible_or_owner_or_admin" on public.market_listings
for select to anon, authenticated
using (
  not moderation_hidden
  or seller_id = auth.uid()
  or coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
);

create table public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.market_listings(id) on delete set null,
  original_listing_id uuid not null,
  listing_title text not null,
  reporter_id uuid references public.public_profiles(user_id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 100),
  details text check (details is null or char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'dismissed', 'hidden')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.public_profiles(user_id) on delete set null
);

create unique index listing_reports_one_open_per_reporter_idx
  on public.listing_reports(listing_id, reporter_id)
  where status = 'open' and listing_id is not null and reporter_id is not null;
create index listing_reports_queue_idx on public.listing_reports(status, created_at desc, id desc);

create table public.listing_moderation_actions (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null,
  report_id uuid references public.listing_reports(id) on delete set null,
  actor_id uuid references public.public_profiles(user_id) on delete set null,
  action text not null check (action in ('dismiss', 'hide', 'restore')),
  reason text not null check (char_length(reason) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index listing_moderation_actions_listing_idx
  on public.listing_moderation_actions(listing_id, created_at desc, id desc);

alter table public.listing_reports enable row level security;
alter table public.listing_moderation_actions enable row level security;
revoke all on public.listing_reports, public.listing_moderation_actions from public, anon, authenticated;

create policy "listing_reports_select_admin" on public.listing_reports
for select to authenticated
using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false));

create policy "listing_moderation_actions_select_admin" on public.listing_moderation_actions
for select to authenticated
using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false));

grant select on public.listing_reports, public.listing_moderation_actions to authenticated;

create function public.submit_listing_report(target_listing_id uuid, report_reason text, report_details text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_title text;
  new_report_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to report a listing.' using errcode = '42501';
  end if;
  if report_reason is null or char_length(trim(report_reason)) not between 1 and 100
     or (report_details is not null and char_length(trim(report_details)) > 2000) then
    raise exception 'A reason of up to 100 characters and details of up to 2000 characters are required.'
      using errcode = '22023';
  end if;

  select title into target_title from public.market_listings
  where id = target_listing_id and status = 'active' and not moderation_hidden
  for share;
  if not found then
    raise exception 'The listing is not available for reporting.' using errcode = 'P0002';
  end if;

  insert into public.listing_reports (listing_id, original_listing_id, listing_title, reporter_id, reason, details)
  values (target_listing_id, target_listing_id, target_title, auth.uid(), trim(report_reason), nullif(trim(report_details), ''))
  returning id into new_report_id;
  return new_report_id;
end;
$$;

create function public.list_listing_reports()
returns setof public.listing_reports
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  return query select * from public.listing_reports;
end;
$$;

create function public.list_listing_moderation_actions(target_listing_id uuid)
returns setof public.listing_moderation_actions
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  return query select * from public.listing_moderation_actions where listing_id = target_listing_id;
end;
$$;

create function public.resolve_listing_report(target_report_id uuid, decision text, decision_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_report public.listing_reports%rowtype;
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if decision is null or decision not in ('dismiss', 'hide')
     or decision_reason is null or char_length(trim(decision_reason)) not between 1 and 1000 then
    raise exception 'A valid decision and reason of up to 1000 characters are required.' using errcode = '22023';
  end if;

  select * into target_report from public.listing_reports where id = target_report_id for update;
  if not found or target_report.status <> 'open' then
    raise exception 'The open report was not found.' using errcode = 'P0002';
  end if;
  if decision = 'hide' then
    update public.market_listings set moderation_hidden = true
    where id = target_report.listing_id and not moderation_hidden;
    if not found then
      raise exception 'The listing is missing or already hidden.' using errcode = 'P0002';
    end if;
  end if;

  update public.listing_reports
  set status = case when decision = 'hide' then 'hidden' else 'dismissed' end,
      resolved_at = now(), resolved_by = auth.uid()
  where id = target_report_id;
  -- The snapshot ID survives a later listing deletion.
  insert into public.listing_moderation_actions (listing_id, report_id, actor_id, action, reason)
  values (target_report.original_listing_id, target_report_id, auth.uid(), decision, trim(decision_reason));
end;
$$;

create function public.restore_moderated_listing(target_listing_id uuid, decision_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if decision_reason is null or char_length(trim(decision_reason)) not between 1 and 1000 then
    raise exception 'A reason of up to 1000 characters is required.' using errcode = '22023';
  end if;

  update public.market_listings set moderation_hidden = false
  where id = target_listing_id and moderation_hidden;
  if not found then
    raise exception 'The hidden listing was not found.' using errcode = 'P0002';
  end if;
  insert into public.listing_moderation_actions (listing_id, actor_id, action, reason)
  values (target_listing_id, auth.uid(), 'restore', trim(decision_reason));
end;
$$;

revoke execute on function public.submit_listing_report(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.list_listing_reports() from public, anon, authenticated;
revoke execute on function public.list_listing_moderation_actions(uuid) from public, anon, authenticated;
revoke execute on function public.resolve_listing_report(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.restore_moderated_listing(uuid, text) from public, anon, authenticated;
grant execute on function public.submit_listing_report(uuid, text, text) to authenticated;
grant execute on function public.list_listing_reports() to authenticated;
grant execute on function public.list_listing_moderation_actions(uuid) to authenticated;
grant execute on function public.resolve_listing_report(uuid, text, text) to authenticated;
grant execute on function public.restore_moderated_listing(uuid, text) to authenticated;
