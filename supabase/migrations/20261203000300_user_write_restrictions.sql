-- Preserve the subject even when the reported listing is later deleted.
alter table public.listing_reports add column subject_user_id uuid;
alter table public.listing_moderation_actions add column subject_user_id uuid;
alter table public.content_moderation_actions add column subject_user_id uuid;

update public.listing_reports report
set subject_user_id = listing.seller_id
from public.market_listings listing where listing.id = report.listing_id;
update public.listing_moderation_actions action
set subject_user_id = listing.seller_id
from public.market_listings listing where listing.id = action.listing_id;
update public.content_moderation_actions action
set subject_user_id = report.author_id
from public.content_reports report
where report.id = action.report_id and report.author_id is not null;
update public.content_moderation_actions action
set subject_user_id = (
  select report.author_id from public.content_reports report
  where report.target_type = action.target_type and report.target_id = action.target_id
    and report.author_id is not null
  order by report.created_at desc limit 1
)
where action.subject_user_id is null;

create function public.capture_listing_report_subject()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  select seller_id into new.subject_user_id from public.market_listings where id = new.listing_id;
  return new;
end;
$$;
create trigger capture_listing_report_subject before insert on public.listing_reports
for each row execute function public.capture_listing_report_subject();

create function public.capture_moderation_action_subject()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_table_name = 'listing_moderation_actions' then
    select report.subject_user_id into new.subject_user_id
    from public.listing_reports report where report.id = new.report_id;
    if new.subject_user_id is null then
      select listing.seller_id into new.subject_user_id
      from public.market_listings listing where listing.id = new.listing_id;
    end if;
  else
    select report.author_id into new.subject_user_id
    from public.content_reports report where report.id = new.report_id;
    if new.subject_user_id is null then
      if new.target_type = 'board_post' then
        select author_id into new.subject_user_id from public.board_posts where id = new.target_id;
      elsif new.target_type = 'board_comment' then
        select author_id into new.subject_user_id from public.board_comments where id = new.target_id;
      elsif new.target_type = 'chat_message' then
        select sender_id into new.subject_user_id from public.chat_messages where id = new.target_id;
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger capture_listing_action_subject before insert on public.listing_moderation_actions
for each row execute function public.capture_moderation_action_subject();
create trigger capture_content_action_subject before insert on public.content_moderation_actions
for each row execute function public.capture_moderation_action_subject();
revoke execute on function public.capture_listing_report_subject() from public, anon, authenticated;
revoke execute on function public.capture_moderation_action_subject() from public, anon, authenticated;

create index listing_moderation_actions_subject_idx
  on public.listing_moderation_actions(subject_user_id, created_at desc, id desc);
create index content_moderation_actions_subject_idx
  on public.content_moderation_actions(subject_user_id, created_at desc, id desc);

create table public.user_write_restrictions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.public_profiles(user_id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 1000)
);

create table public.user_restriction_actions (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid not null,
  actor_id uuid references public.public_profiles(user_id) on delete set null,
  action text not null check (action in ('restrict', 'unrestrict')),
  reason text not null check (char_length(reason) between 1 and 1000),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index user_restriction_actions_subject_idx
  on public.user_restriction_actions(subject_user_id, created_at desc, id desc);

alter table public.user_write_restrictions enable row level security;
alter table public.user_restriction_actions enable row level security;
revoke all on public.user_write_restrictions, public.user_restriction_actions
  from public, anon, authenticated;
create policy "user_write_restrictions_select_admin" on public.user_write_restrictions
for select to authenticated using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false));
create policy "user_restriction_actions_select_admin" on public.user_restriction_actions
for select to authenticated using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false));
grant select on public.user_write_restrictions, public.user_restriction_actions to authenticated;

create function public.reject_restricted_writes()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and exists (
    select 1 from public.user_write_restrictions restriction
    where restriction.user_id = auth.uid()
      and (restriction.expires_at is null or restriction.expires_at > statement_timestamp())
  ) then
    raise exception 'Your account is restricted from making changes.' using errcode = '42501';
  end if;
  return null;
end;
$$;
revoke execute on function public.reject_restricted_writes() from public, anon, authenticated;

-- Statement triggers also cover writes inside security-definer RPCs and zero-row deletes.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'profiles', 'public_profiles', 'clubs', 'club_memberships', 'market_listings',
    'events', 'event_rsvps', 'board_posts', 'board_comments', 'chats', 'chat_members',
    'chat_messages', 'listing_reports', 'listing_moderation_actions', 'content_reports',
    'content_moderation_actions', 'reported_chat_attachments', 'moderated_chat_message_originals',
    'user_write_restrictions', 'user_restriction_actions'
  ] loop
    execute format(
      'create trigger reject_restricted_writes before insert or update or delete on public.%I for each statement execute function public.reject_restricted_writes()',
      table_name
    );
  end loop;
end;
$$;
create trigger reject_restricted_writes before insert or update or delete on storage.objects
for each statement execute function public.reject_restricted_writes();

create function public.restrict_user_writes(target_user_id uuid, decision_reason text, until_at timestamptz default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare target_metadata jsonb;
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if target_user_id is null or decision_reason is null
     or char_length(trim(decision_reason)) not between 1 and 1000
     or (until_at is not null and until_at <= statement_timestamp()) then
    raise exception 'A valid user, reason and future expiry are required.' using errcode = '22023';
  end if;
  select raw_app_meta_data into target_metadata from auth.users where id = target_user_id for update;
  if not found then
    raise exception 'The user was not found.' using errcode = 'P0002';
  end if;
  if target_user_id = auth.uid() or coalesce(target_metadata ->> 'role' = 'admin', false) then
    raise exception 'Administrators cannot be restricted.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.user_write_restrictions restriction
    where restriction.user_id = target_user_id
      and (restriction.expires_at is null or restriction.expires_at > statement_timestamp())
  ) then
    raise exception 'The user is already restricted.' using errcode = '23505';
  end if;
  insert into public.user_write_restrictions (user_id, expires_at, created_by, reason, created_at)
  values (target_user_id, until_at, auth.uid(), trim(decision_reason), statement_timestamp())
  on conflict (user_id) do update set
    expires_at = excluded.expires_at, created_by = excluded.created_by,
    reason = excluded.reason, created_at = excluded.created_at;
  insert into public.user_restriction_actions (subject_user_id, actor_id, action, reason, expires_at)
  values (target_user_id, auth.uid(), 'restrict', trim(decision_reason), until_at);
end;
$$;

create function public.unrestrict_user_writes(target_user_id uuid, decision_reason text)
returns void language plpgsql security definer set search_path = ''
as $$
declare existing public.user_write_restrictions%rowtype;
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if target_user_id is null or decision_reason is null
     or char_length(trim(decision_reason)) not between 1 and 1000 then
    raise exception 'A valid user and reason are required.' using errcode = '22023';
  end if;
  perform 1 from auth.users where id = target_user_id for update;
  select * into existing from public.user_write_restrictions where user_id = target_user_id for update;
  if not found or (existing.expires_at is not null and existing.expires_at <= statement_timestamp()) then
    raise exception 'The active restriction was not found.' using errcode = 'P0002';
  end if;
  delete from public.user_write_restrictions where user_id = target_user_id;
  insert into public.user_restriction_actions (subject_user_id, actor_id, action, reason, expires_at)
  values (target_user_id, auth.uid(), 'unrestrict', trim(decision_reason), existing.expires_at);
end;
$$;

create function public.get_my_write_restriction()
returns table (expires_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select restriction.expires_at from public.user_write_restrictions restriction
  where restriction.user_id = auth.uid()
    and (restriction.expires_at is null or restriction.expires_at > statement_timestamp());
$$;

create function public.get_user_write_restriction(target_user_id uuid)
returns setof public.user_write_restrictions
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if target_user_id is null then
    raise exception 'A valid user is required.' using errcode = '22023';
  end if;
  return query select * from public.user_write_restrictions restriction
    where restriction.user_id = target_user_id
      and (restriction.expires_at is null or restriction.expires_at > statement_timestamp());
end;
$$;

create function public.list_user_moderation_history(target_user_id uuid)
returns table (
  id uuid, subject_user_id uuid, actor_id uuid, action text, reason text,
  created_at timestamptz, target_type text, target_id uuid, report_id uuid, expires_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if target_user_id is null then
    raise exception 'A valid user is required.' using errcode = '22023';
  end if;
  return query
    select a.id, a.subject_user_id, a.actor_id, a.action, a.reason, a.created_at,
      'listing'::text, a.listing_id, a.report_id, null::timestamptz
    from public.listing_moderation_actions a where a.subject_user_id = target_user_id
    union all
    select a.id, a.subject_user_id, a.actor_id, a.action, a.reason, a.created_at,
      a.target_type, a.target_id, a.report_id, null::timestamptz
    from public.content_moderation_actions a where a.subject_user_id = target_user_id
    union all
    select a.id, a.subject_user_id, a.actor_id, a.action, a.reason, a.created_at,
      null::text, null::uuid, null::uuid, a.expires_at
    from public.user_restriction_actions a where a.subject_user_id = target_user_id;
end;
$$;

revoke execute on function public.restrict_user_writes(uuid, text, timestamptz) from public, anon, authenticated;
revoke execute on function public.unrestrict_user_writes(uuid, text) from public, anon, authenticated;
revoke execute on function public.get_my_write_restriction() from public, anon, authenticated;
revoke execute on function public.get_user_write_restriction(uuid) from public, anon, authenticated;
revoke execute on function public.list_user_moderation_history(uuid) from public, anon, authenticated;
grant execute on function public.restrict_user_writes(uuid, text, timestamptz) to authenticated;
grant execute on function public.unrestrict_user_writes(uuid, text) to authenticated;
grant execute on function public.get_my_write_restriction() to authenticated;
grant execute on function public.get_user_write_restriction(uuid) to authenticated;
grant execute on function public.list_user_moderation_history(uuid) to authenticated;
