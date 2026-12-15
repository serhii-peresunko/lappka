-- An event can have an end time on the same day: it starts at `time` and, when `end_time` is set, lasts until it.
alter table public.events add column end_time time;
alter table public.events add constraint events_end_time_check check (end_time is null or (time is not null and end_time > time));
