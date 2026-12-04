-- Only the account-deletion RPC may bypass write restrictions, and only while
-- its own transaction is executing for the authenticated user.
create schema moderation_private;
revoke all on schema moderation_private from public, anon, authenticated;

create table moderation_private.account_deletions (
  transaction_id bigint not null,
  user_id uuid not null,
  primary key (transaction_id, user_id)
);
alter table moderation_private.account_deletions enable row level security;
revoke all on moderation_private.account_deletions from public, anon, authenticated;

alter function public.delete_my_account() set schema moderation_private;
revoke all on function moderation_private.delete_my_account() from public, anon, authenticated;

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
begin
  if account_id is null then
    raise exception 'You must be signed in to delete your account.'
      using errcode = '28000';
  end if;

  insert into moderation_private.account_deletions (transaction_id, user_id)
  values (txid_current(), account_id);
  perform moderation_private.delete_my_account();
  delete from moderation_private.account_deletions
  where transaction_id = txid_current() and user_id = account_id;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

create or replace function public.reject_restricted_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and exists (
    select 1 from public.user_write_restrictions restriction
    where restriction.user_id = auth.uid()
      and (restriction.expires_at is null or restriction.expires_at > statement_timestamp())
  ) and not exists (
    select 1 from moderation_private.account_deletions deletion
    where deletion.transaction_id = txid_current() and deletion.user_id = auth.uid()
  ) then
    raise exception 'Your account is restricted from making changes.' using errcode = '42501';
  end if;
  return null;
end;
$$;
revoke execute on function public.reject_restricted_writes() from public, anon, authenticated;
