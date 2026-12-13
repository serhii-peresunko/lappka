-- The pet form no longer asks for the breed, so a pet may be saved without one.
alter table public.pets drop constraint pets_breed_check;
alter table public.pets alter column breed set default '';
alter table public.pets add constraint pets_breed_check check (char_length(breed) <= 80);
