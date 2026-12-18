alter table public.application_submissions drop constraint application_status_valid;
alter table public.application_submissions add constraint application_status_valid
  check (status in ('new','in_review','contacted','completed','archived','waitlisted','offer_made','offer_accepted','enrolled','declined','withdrawn'));

alter table public.expression_of_interest_submissions add column fees_sent_at timestamptz;
alter table public.application_submissions add column fees_sent_at timestamptz;

grant update (fees_sent_at) on public.expression_of_interest_submissions to authenticated;
grant update (fees_sent_at) on public.application_submissions to authenticated;

-- Figures for the admin analysis view. Runs as the caller, so the existing admin-only policies decide what is counted.
create or replace function public.admissions_overview()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'interest', jsonb_build_object(
      'total', (select count(*) from expression_of_interest_submissions where not is_spam),
      'fees_sent', (select count(*) from expression_of_interest_submissions where not is_spam and fees_sent_at is not null),
      'by_status', coalesce((select jsonb_object_agg(status, n) from (
        select status, count(*) as n from expression_of_interest_submissions where not is_spam group by status) s), '{}'::jsonb)
    ),
    'application', jsonb_build_object(
      'total', (select count(*) from application_submissions where not is_spam),
      'fees_sent', (select count(*) from application_submissions where not is_spam and fees_sent_at is not null),
      'by_status', coalesce((select jsonb_object_agg(status, n) from (
        select status, count(*) as n from application_submissions where not is_spam group by status) s), '{}'::jsonb),
      'by_grade', coalesce((select jsonb_agg(jsonb_build_object('grade', grade, 'total', total, 'enrolled', enrolled) order by total desc, grade) from (
        select initcap(btrim(desired_grade)) as grade, count(*) as total, count(*) filter (where status = 'enrolled') as enrolled
        from application_submissions where not is_spam group by 1 order by 2 desc, 1 limit 12) g), '[]'::jsonb)
    ),
    'by_month', coalesce((select jsonb_agg(jsonb_build_object('month', month, 'interest', interest, 'application', application) order by month) from (
      select to_char(date_trunc('month', created_at), 'YYYY-MM') as month,
             count(*) filter (where kind = 'interest') as interest,
             count(*) filter (where kind = 'application') as application
      from (
        select created_at, 'interest' as kind from expression_of_interest_submissions where not is_spam
        union all
        select created_at, 'application' from application_submissions where not is_spam
      ) all_rows
      where created_at >= date_trunc('month', now()) - interval '11 months'
      group by 1) m), '[]'::jsonb)
  )
$$;
revoke execute on function public.admissions_overview() from public, anon;
grant execute on function public.admissions_overview() to authenticated;