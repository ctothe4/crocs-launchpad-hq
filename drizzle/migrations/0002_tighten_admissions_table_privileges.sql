revoke all on public.expression_of_interest_submissions, public.application_submissions, public.admin_invites, public.user_roles from anon, authenticated, public;

grant select on public.expression_of_interest_submissions, public.application_submissions to authenticated;
grant update (status, admin_notes, is_spam) on public.expression_of_interest_submissions to authenticated;
grant update (status, admin_notes, is_spam) on public.application_submissions to authenticated;
grant select on public.user_roles to authenticated;