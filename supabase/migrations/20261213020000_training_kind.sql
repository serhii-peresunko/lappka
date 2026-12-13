-- A new event type: training with a dog handler.
alter table public.events drop constraint events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('vet', 'vaccine', 'grooming', 'medication', 'training', 'other'));
