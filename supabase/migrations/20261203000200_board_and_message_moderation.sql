alter table public.board_posts add column moderation_hidden boolean not null default false;
alter table public.board_comments add column moderation_hidden boolean not null default false;
alter table public.chat_messages add column moderation_hidden boolean not null default false;

revoke insert, update on public.chat_messages from public;
revoke insert, update on public.board_posts, public.board_comments from public, anon, authenticated;
grant insert (id, author_id, title, body, images, created_at, updated_at)
  on public.board_posts to authenticated;
grant update (id, author_id, title, body, images, created_at, updated_at)
  on public.board_posts to authenticated;
grant insert (id, post_id, author_id, body, created_at, updated_at)
  on public.board_comments to authenticated;
grant update (id, post_id, author_id, body, created_at, updated_at)
  on public.board_comments to authenticated;

drop policy "board_posts_select_public" on public.board_posts;
create policy "board_posts_select_visible_or_owner_or_admin" on public.board_posts
for select to anon, authenticated
using (
  not moderation_hidden or author_id = auth.uid()
  or coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
);

-- Missing parents reach the foreign-key check, preserving the existing validation error.
create function public.board_post_allows_comments(parent_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.board_posts post where post.id = parent_id and post.moderation_hidden
  );
$$;
revoke execute on function public.board_post_allows_comments(uuid) from public, anon, authenticated;
grant execute on function public.board_post_allows_comments(uuid) to authenticated;

create function public.board_post_visible_or_missing(parent_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.board_posts post
    where post.id = parent_id and post.moderation_hidden
      and post.author_id is distinct from auth.uid()
      and not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
  );
$$;
revoke execute on function public.board_post_visible_or_missing(uuid) from public, anon, authenticated;
grant execute on function public.board_post_visible_or_missing(uuid) to anon, authenticated;

drop policy "board_comments_select_public" on public.board_comments;
create policy "board_comments_select_visible_or_owner_or_admin" on public.board_comments
for select to anon, authenticated
using (
  (not moderation_hidden or author_id = auth.uid()
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false))
  and public.board_post_visible_or_missing(post_id)
);

create policy "board_comments_insert_visible_post" on public.board_comments
as restrictive for insert to authenticated
with check (public.board_post_allows_comments(post_id));

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('board_post', 'board_comment', 'chat_message')),
  target_id uuid not null,
  board_post_id uuid references public.board_posts(id) on delete set null,
  board_comment_id uuid references public.board_comments(id) on delete set null,
  chat_message_id uuid references public.chat_messages(id) on delete set null,
  reporter_id uuid references public.public_profiles(user_id) on delete set null,
  author_id uuid references public.public_profiles(user_id) on delete set null,
  snapshot_title text,
  snapshot_body text,
  snapshot_media jsonb not null default '[]'::jsonb check (jsonb_typeof(snapshot_media) = 'array'),
  reason text not null check (char_length(reason) between 1 and 100),
  details text check (details is null or char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'dismissed', 'hidden')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.public_profiles(user_id) on delete set null,
  check (
    (target_type = 'board_post' and board_comment_id is null and chat_message_id is null
      and (board_post_id is null or board_post_id = target_id))
    or (target_type = 'board_comment' and board_post_id is null and chat_message_id is null
      and (board_comment_id is null or board_comment_id = target_id))
    or (target_type = 'chat_message' and board_post_id is null and board_comment_id is null
      and (chat_message_id is null or chat_message_id = target_id))
  )
);

create unique index content_reports_one_open_per_reporter_idx
  on public.content_reports(target_type, target_id, reporter_id)
  where status = 'open' and reporter_id is not null;
create index content_reports_queue_idx
  on public.content_reports(status, created_at desc, id desc);

create table public.content_moderation_actions (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('board_post', 'board_comment', 'chat_message')),
  target_id uuid not null,
  report_id uuid references public.content_reports(id) on delete set null,
  actor_id uuid references public.public_profiles(user_id) on delete set null,
  action text not null check (action in ('dismiss', 'hide', 'restore')),
  reason text not null check (char_length(reason) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index content_moderation_actions_target_idx
  on public.content_moderation_actions(target_type, target_id, created_at desc, id desc);

-- A report pins each existing attachment object, so the sender cannot remove evidence.
create table public.reported_chat_attachments (
  report_id uuid not null references public.content_reports(id) on delete cascade,
  object_id uuid not null references storage.objects(id) on delete restrict,
  primary key (report_id, object_id)
);
create index reported_chat_attachments_object_idx on public.reported_chat_attachments(object_id);

-- The original message is kept separately while its visible row is a realtime tombstone.
create table public.moderated_chat_message_originals (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  content text,
  media jsonb
);

alter table public.content_reports enable row level security;
alter table public.content_moderation_actions enable row level security;
alter table public.reported_chat_attachments enable row level security;
alter table public.moderated_chat_message_originals enable row level security;
revoke all on public.content_reports, public.content_moderation_actions,
  public.reported_chat_attachments, public.moderated_chat_message_originals
  from public, anon, authenticated;

create policy "content_reports_select_admin" on public.content_reports
for select to authenticated
using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false));
create policy "content_moderation_actions_select_admin" on public.content_moderation_actions
for select to authenticated
using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false));
grant select on public.content_reports, public.content_moderation_actions to authenticated;

create or replace function public.chat_message_soft_delete_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and (old.is_deleted or not new.is_deleted) then
    raise exception 'message deletion is a one-way operation';
  end if;
  return new;
end;
$$;

create function public.reported_chat_attachment_admin_access(target_object_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
    and exists (
      select 1 from public.reported_chat_attachments attachment
      where attachment.object_id = target_object_id
    );
$$;

create function public.chat_moderation_media_visible(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.chat_can_access(public.storage_first_folder_uuid(object_name))
    and (
      not exists (
        select 1 from public.moderated_chat_message_originals original
        where coalesce(original.media, '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('path', object_name))
      )
      or exists (
        select 1 from public.chat_messages message
        where not message.moderation_hidden and not message.is_deleted
          and message.media @> jsonb_build_array(jsonb_build_object('path', object_name))
      )
    );
$$;

revoke execute on function public.reported_chat_attachment_admin_access(uuid) from public, anon, authenticated;
revoke execute on function public.chat_moderation_media_visible(text) from public, anon, authenticated;
grant execute on function public.reported_chat_attachment_admin_access(uuid) to authenticated;
grant execute on function public.chat_moderation_media_visible(text) to authenticated;

drop policy "chat_media_read_members" on storage.objects;
create policy "chat_media_read_members" on storage.objects
for select to authenticated
using (bucket_id = 'chat-media' and public.chat_moderation_media_visible(name));
create policy "chat_media_read_reported_admin" on storage.objects
for select to authenticated
using (bucket_id = 'chat-media' and public.reported_chat_attachment_admin_access(id));

create function public.submit_content_report(
  target_type text, target_id uuid, report_reason text, report_details text default null
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  target_author uuid;
  target_title text;
  target_body text;
  target_media jsonb := '[]'::jsonb;
  parent_post_id uuid;
  report_id uuid;
  attachment jsonb;
  object_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to report content.' using errcode = '42501';
  end if;
  if target_type is null or target_type not in ('board_post', 'board_comment', 'chat_message')
     or report_reason is null or char_length(trim(report_reason)) not between 1 and 100
     or (report_details is not null and char_length(trim(report_details)) > 2000) then
    raise exception 'A valid target, reason and details are required.' using errcode = '22023';
  end if;

  if target_type = 'board_post' then
    select post.author_id, post.title, post.body, post.images
      into target_author, target_title, target_body, target_media
    from public.board_posts post
    where post.id = target_id and not post.moderation_hidden for share;
  elsif target_type = 'board_comment' then
    select comment.post_id into parent_post_id
    from public.board_comments comment where comment.id = target_id;
    perform 1 from public.board_posts post
    where post.id = parent_post_id and not post.moderation_hidden for share;
    if not found then
      raise exception 'The content is not available for reporting.' using errcode = 'P0002';
    end if;
    select comment.author_id, comment.body into target_author, target_body
    from public.board_comments comment
    where comment.id = target_id and comment.post_id = parent_post_id and not comment.moderation_hidden
    for share;
  else
    select message.sender_id, message.content, coalesce(message.media, '[]'::jsonb)
      into target_author, target_body, target_media
    from public.chat_messages message
    where message.id = target_id and not message.is_deleted and not message.moderation_hidden
      and public.chat_can_access(message.chat_id)
    for share;
  end if;
  if not found then
    raise exception 'The content is not available for reporting.' using errcode = 'P0002';
  end if;

  insert into public.content_reports (
    target_type, target_id, board_post_id, board_comment_id, chat_message_id,
    reporter_id, author_id, snapshot_title, snapshot_body, snapshot_media, reason, details
  ) values (
    target_type, target_id,
    case when target_type = 'board_post' then target_id end,
    case when target_type = 'board_comment' then target_id end,
    case when target_type = 'chat_message' then target_id end,
    auth.uid(), target_author, target_title, target_body, target_media,
    trim(report_reason), nullif(trim(report_details), '')
  ) returning id into report_id;

  if target_type = 'chat_message' then
    for attachment in select value from jsonb_array_elements(target_media) loop
      select object.id into object_id from storage.objects object
      where object.bucket_id = 'chat-media' and object.name = attachment ->> 'path'
      for key share;
      if found then
        insert into public.reported_chat_attachments (report_id, object_id)
        values (report_id, object_id) on conflict do nothing;
      end if;
    end loop;
  end if;
  return report_id;
end;
$$;

create function public.list_content_reports()
returns setof public.content_reports
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  return query select * from public.content_reports;
end;
$$;

create function public.list_content_moderation_actions(content_type text, content_id uuid)
returns setof public.content_moderation_actions
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if content_type is null or content_type not in ('board_post', 'board_comment', 'chat_message') then
    raise exception 'A valid content type is required.' using errcode = '22023';
  end if;
  return query select * from public.content_moderation_actions action
    where action.target_type = content_type and action.target_id = content_id;
end;
$$;

create function public.resolve_content_report(target_report_id uuid, decision text, decision_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  report public.content_reports%rowtype;
  original public.chat_messages%rowtype;
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if decision is null or decision not in ('dismiss', 'hide')
     or decision_reason is null or char_length(trim(decision_reason)) not between 1 and 1000 then
    raise exception 'A valid decision and reason are required.' using errcode = '22023';
  end if;
  select * into report from public.content_reports where id = target_report_id;
  if not found or report.status <> 'open' then
    raise exception 'The open report was not found.' using errcode = 'P0002';
  end if;
  -- Target-first locking matches report creation and foreign-key deletion.
  if decision = 'hide' then
    if report.target_type = 'board_post' then
      perform 1 from public.board_posts where id = report.board_post_id for update;
    elsif report.target_type = 'board_comment' then
      perform 1 from public.board_comments where id = report.board_comment_id for update;
    else
      perform 1 from public.chat_messages where id = report.chat_message_id for update;
    end if;
  end if;
  select * into report from public.content_reports where id = target_report_id for update;
  if not found or report.status <> 'open' then
    raise exception 'The open report was not found.' using errcode = 'P0002';
  end if;

  if decision = 'hide' then
    if report.target_type = 'board_post' then
      update public.board_posts set moderation_hidden = true
      where id = report.board_post_id and not moderation_hidden;
    elsif report.target_type = 'board_comment' then
      update public.board_comments set moderation_hidden = true
      where id = report.board_comment_id and not moderation_hidden;
    else
      select * into original from public.chat_messages
      where id = report.chat_message_id and not moderation_hidden and not is_deleted for update;
      if found then
        insert into public.moderated_chat_message_originals (message_id, content, media)
        values (original.id, original.content, original.media);
        update public.chat_messages
        set moderation_hidden = true, content = 'Message removed by moderation', media = null
        where id = original.id;
      end if;
    end if;
    if not found then
      raise exception 'The content is missing, deleted, or already hidden.' using errcode = 'P0002';
    end if;
  end if;

  update public.content_reports
  set status = case when decision = 'hide' then 'hidden' else 'dismissed' end,
      resolved_at = now(), resolved_by = auth.uid()
  where id = target_report_id;
  insert into public.content_moderation_actions (target_type, target_id, report_id, actor_id, action, reason)
  values (report.target_type, report.target_id, target_report_id, auth.uid(), decision, trim(decision_reason));
end;
$$;

create function public.restore_moderated_content(content_type text, content_id uuid, decision_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  original public.moderated_chat_message_originals%rowtype;
begin
  if auth.uid() is null or not coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false) then
    raise exception 'Admin access is required.' using errcode = '42501';
  end if;
  if content_type is null or content_type not in ('board_post', 'board_comment', 'chat_message')
     or decision_reason is null or char_length(trim(decision_reason)) not between 1 and 1000 then
    raise exception 'A valid content type and reason are required.' using errcode = '22023';
  end if;

  if content_type = 'board_post' then
    update public.board_posts set moderation_hidden = false where id = content_id and moderation_hidden;
  elsif content_type = 'board_comment' then
    update public.board_comments set moderation_hidden = false where id = content_id and moderation_hidden;
  else
    perform 1 from public.chat_messages where id = content_id and moderation_hidden for update;
    if found then
      select * into original from public.moderated_chat_message_originals
      where message_id = content_id for update;
      if found then
        update public.chat_messages
        set moderation_hidden = false,
            content = case when is_deleted then content else original.content end,
            media = case when is_deleted then media else original.media end
        where id = content_id and moderation_hidden;
        if found then
          delete from public.moderated_chat_message_originals where message_id = content_id;
        end if;
      end if;
    end if;
  end if;
  if not found then
    raise exception 'The hidden content was not found.' using errcode = 'P0002';
  end if;
  insert into public.content_moderation_actions (target_type, target_id, actor_id, action, reason)
  values (content_type, content_id, auth.uid(), 'restore', trim(decision_reason));
end;
$$;

revoke execute on function public.submit_content_report(text, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.list_content_reports() from public, anon, authenticated;
revoke execute on function public.list_content_moderation_actions(text, uuid) from public, anon, authenticated;
revoke execute on function public.resolve_content_report(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.restore_moderated_content(text, uuid, text) from public, anon, authenticated;
grant execute on function public.submit_content_report(text, uuid, text, text) to authenticated;
grant execute on function public.list_content_reports() to authenticated;
grant execute on function public.list_content_moderation_actions(text, uuid) to authenticated;
grant execute on function public.resolve_content_report(uuid, text, text) to authenticated;
grant execute on function public.restore_moderated_content(text, uuid, text) to authenticated;
