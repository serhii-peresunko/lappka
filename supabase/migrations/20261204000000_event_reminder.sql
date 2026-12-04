-- How many minutes before an event the owner wants a reminder (null = no reminder). Up to four weeks.
alter table public.events
  add column reminder_minutes integer check (reminder_minutes between 0 and 40320);
