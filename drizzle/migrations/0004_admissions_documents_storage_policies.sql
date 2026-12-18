create policy "Admins can read admissions documents" on storage.objects
  for select to authenticated
  using (bucket_id = 'admissions-documents' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can upload admissions documents" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'admissions-documents' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can replace admissions documents" on storage.objects
  for update to authenticated
  using (bucket_id = 'admissions-documents' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'admissions-documents' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove admissions documents" on storage.objects
  for delete to authenticated
  using (bucket_id = 'admissions-documents' and (select public.has_role((select auth.uid()), 'admin')));