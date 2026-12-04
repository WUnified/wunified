create or replace function public.resolve_listing_report(target_report_id uuid, decision text, decision_reason text)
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

  select * into target_report from public.listing_reports where id = target_report_id;
  if not found or target_report.status <> 'open' then
    raise exception 'The open report was not found.' using errcode = 'P0002';
  end if;
  -- Match listing deletion and report creation: lock the target before the report.
  if decision = 'hide' then
    perform 1 from public.market_listings where id = target_report.listing_id for update;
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
  insert into public.listing_moderation_actions (listing_id, report_id, actor_id, action, reason)
  values (target_report.original_listing_id, target_report_id, auth.uid(), decision, trim(decision_reason));
end;
$$;
