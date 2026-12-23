begin;

alter table public.case_reports add column if not exists client text;
alter table public.case_reports add column if not exists status text;

update public.case_reports r
set client = c.name
from public.clients c
where c.id = r.client_id;

update public.case_reports r
set status = s.name
from public.workflow_statuses s
where s.id = r.status_id;

update public.case_reports
set status = 'On going'
where status is null;

alter table public.case_reports
  alter column client set not null,
  alter column status set not null;

alter table public.case_reports
  add constraint case_reports_client_check check (trim(client) <> ''),
  add constraint case_reports_status_check check (status in ('On going','Completed','CI','CI Datacon'));

do $$ declare c record; begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.case_reports'::regclass
      and contype = 'f'
      and pg_get_constraintdef(oid) like '%client_id%'
  loop
    execute format('alter table public.case_reports drop constraint %I', c.conname);
  end loop;

  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.case_reports'::regclass
      and contype = 'f'
      and pg_get_constraintdef(oid) like '%status_id%'
  loop
    execute format('alter table public.case_reports drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.case_reports
  drop column client_id,
  drop column status_id;

commit;
