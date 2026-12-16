-- Lets a signed-in user delete their own account. Profile, pets and events go with it (on delete cascade).
-- Photos are removed by the app through the Storage API: Supabase does not allow deleting them with SQL.

create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

-- security definer runs as the owner of the function, so only signed-in users may call it.
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
