begin;

alter table public.case_reports
  drop constraint if exists case_reports_order_type_check;

alter table public.case_reports
  add constraint case_reports_order_type_check
  check (order_type in ('RR','FO','N/A'));

commit;
