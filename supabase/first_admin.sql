-- Run ONLY after you created your user in Supabase: Authentication -> Users -> Add user.
-- Replace the email below with YOUR admin email, then run in the SQL Editor.
insert into public.admin_profiles (id, full_name)
select id, 'Owner' from auth.users where email = 'PUT-YOUR-ADMIN-EMAIL-HERE'
on conflict (id) do nothing;
-- Check: this should return 1 row.
select * from public.admin_profiles;
