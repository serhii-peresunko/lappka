-- An event can last a period: it starts on `date` and, when `end_date` is set, goes on every day up to it.
alter table public.events add column end_date date;
alter table public.events add constraint events_period_check check (end_date is null or end_date >= date);
