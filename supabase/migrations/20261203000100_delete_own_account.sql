-- ETH-06: a signed-in student can permanently delete their own account.
--
-- Deleting the auth user cascades through profiles to listings, posts, comments,
-- events, RSVPs and chat rows. Three things would otherwise abort that cascade,
-- so delete_my_account clears them first (see the comments in the function).

-- created_by is provenance only (club ownership lives in club_memberships), so a
-- club that still has other owners survives its creator's deletion with no creator
-- instead of blocking it.
alter table public.clubs alter column created_by drop not null;

alter table public.clubs
  drop constraint clubs_created_by_fkey,
  add constraint clubs_created_by_fkey
    foreign key (created_by) references public.profiles(user_id) on delete set null;

-- Still forbid reassigning the creator. The only allowed change is to null, and only
-- once the creator's profile is gone, which is what the ON DELETE SET NULL above does.
-- SECURITY DEFINER so the profile check is not hidden by profiles RLS when a club
-- owner updates the row directly.
create or replace function public.prevent_club_creator_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is distinct from old.created_by
     and (
       new.created_by is not null
       or exists (select 1 from public.profiles where user_id = old.created_by)
     ) then
    raise exception 'club creator cannot be changed'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke execute on function public.prevent_club_creator_change()
from public, anon, authenticated;

create or replace function public.delete_my_account()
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

  -- chats.listing_id is ON DELETE RESTRICT, so a buyer's chat about one of this
  -- seller's listings would block the listing cascade. With the seller gone the
  -- buyer has no one to talk to, so the conversation goes too.
  delete from public.chats
  where listing_id in (
    select id from public.market_listings where seller_id = account_id
  );

  -- Leaving a club hands each club chat this user owns to another active club
  -- member, and that trigger aborts when there is nobody to hand it to. Those
  -- chats have no one left to read them, so delete them instead.
  delete from public.chats conversation
  where conversation.type = 'club'
    and exists (
      select 1
      from public.chat_members membership
      where membership.chat_id = conversation.id
        and membership.user_id = account_id
        and membership.role = 'owner'
    )
    and not exists (
      select 1
      from public.chat_members membership
      join public.club_memberships club_membership
        on club_membership.club_id = conversation.club_id
       and club_membership.user_id = membership.user_id
       and club_membership.status = 'active'
      where membership.chat_id = conversation.id
        and membership.user_id <> account_id
    );

  -- Leave every club through the membership table rather than via the cascade so
  -- the existing triggers run as they do for "Leave club": club chats are handed
  -- over, and a club left without an owner is deleted along with its chats.
  delete from public.club_memberships where user_id = account_id;

  delete from auth.users where id = account_id;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
