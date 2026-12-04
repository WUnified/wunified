-- ETH-03/04: record which Terms of Use and Privacy Policy version a student accepted
-- at sign-up, and when.
--
-- Nullable because accounts created before this migration (and seed accounts) never
-- saw the agreement. Students cannot write these columns: the profiles grants from
-- 20260910000600_protect_wsu_verification.sql only allow username, display_name and
-- avatar, so acceptance can only be set here, at account creation.
alter table public.profiles
  add column if not exists terms_version text,
  add column if not exists terms_accepted_at timestamptz;

-- Same as 20260909000100_extend_profiles.sql, plus the two acceptance columns. The
-- sign-up screen sends terms_version in the user metadata only once the box is ticked;
-- the timestamp comes from the database clock, not from the client.
create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  candidate_username text;
  candidate_display_name text;
  accepted_version text := nullif(trim(new.raw_user_meta_data ->> 'terms_version'), '');
  suffix integer := 0;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'user'
  );

  candidate_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    base_username
  );
  candidate_username := base_username;

  loop
    begin
      insert into public.profiles (
        user_id, username, display_name, avatar, terms_version, terms_accepted_at
      )
      values (
        new.id,
        candidate_username,
        candidate_display_name,
        nullif(trim(new.raw_user_meta_data ->> 'avatar'), ''),
        accepted_version,
        case when accepted_version is not null then now() end
      );

      exit;
    exception
      when unique_violation then
        suffix := suffix + 1;
        candidate_username := base_username || '_' || suffix::text;
    end;
  end loop;

  return new;
end;
$$;
