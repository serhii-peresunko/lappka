-- An owner can have up to two pets (more will be a paid option later).
alter table public.pets drop constraint pets_owner_id_key;
create index pets_owner_idx on public.pets (owner_id);

create function public.check_pet_limit() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- One insert at a time per owner, so two at once cannot both pass the count.
  perform pg_advisory_xact_lock(hashtext(new.owner_id::text));
  if (select count(*) from public.pets where owner_id = new.owner_id) >= 2 then
    raise exception 'pet limit reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger pets_limit before insert on public.pets
  for each row execute function public.check_pet_limit();
