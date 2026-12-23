-- Run once in Supabase > SQL Editor, on an empty project.
begin;

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  default_theme jsonb,
  created_at timestamptz not null default now()
);
create table profiles (
  id uuid primary key references auth.users(id),
  team_id uuid not null references teams(id),
  full_name text not null,
  role text not null check (role in ('admin','analyst','qa_reviewer','viewer')),
  is_active boolean not null default true,
  personal_theme jsonb,
  created_at timestamptz not null default now(),
  unique (team_id, id)
);
create table clients (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id),
  name text not null,
  is_active boolean not null default true,
  unique (team_id, name), unique (team_id, id)
);
create table workflow_statuses (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id),
  name text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  unique (team_id, name), unique (team_id, id)
);
create table case_reports (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id),
  analyst_id uuid not null,
  client_id uuid not null,
  status_id uuid not null,
  report_date date not null,
  due_date date,
  order_type text not null check (order_type in ('RR','FO')),
  poi_name text not null check (trim(poi_name) <> ''),
  case_url text not null check (case_url ~* '^https?://'),
  report_type text not null check (report_type in ('AQC','ADJ','AP','ADI','IQS','A/PRD','LEGAL')),
  is_rerun boolean not null default false,
  webform_type text not null check (webform_type in ('Next','Legacy')),
  case_score int check (case_score between 1 and 4),
  notes text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (team_id, id),
  foreign key (team_id, analyst_id) references profiles(team_id, id),
  foreign key (team_id, client_id) references clients(team_id, id),
  foreign key (team_id, status_id) references workflow_statuses(team_id, id)
);
create table qa_evaluations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id),
  report_id uuid not null unique,
  score numeric(5,2) not null check (score between 0 and 100),
  result text not null check (result in ('CP','F')),
  evaluation_date date not null,
  reviewer_id uuid not null default auth.uid(),
  markdown_notes text,
  deduction_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (team_id, report_id) references case_reports(team_id, id),
  foreign key (team_id, reviewer_id) references profiles(team_id, id)
);
create table eod_entries (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id),
  analyst_id uuid not null,
  work_date date not null,
  daily_prod numeric(8,2) not null check (daily_prod >= 0),
  submitted_count int not null check (submitted_count >= 0),
  case_assist_minutes int not null check (case_assist_minutes >= 0),
  eod_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (analyst_id, work_date),
  foreign key (team_id, analyst_id) references profiles(team_id, id)
);
create table activity_logs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null,
  actor_id uuid,
  owner_id uuid,
  table_name text not null,
  record_id uuid not null,
  action text not null,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

-- Both return null for inactive users, so every rule below blocks them.
create function my_team() returns uuid language sql stable security definer set search_path = '' as
$$ select team_id from public.profiles where id = auth.uid() and is_active $$;
create function my_role() returns text language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() and is_active $$;

create function touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;

create function log_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare n jsonb := to_jsonb(new); o jsonb; who uuid;
begin
  if tg_op = 'UPDATE' then o := to_jsonb(old); end if;
  if tg_table_name = 'qa_evaluations' then
    select analyst_id into who from public.case_reports where id = (n->>'report_id')::uuid;
  else
    who := (n->>'analyst_id')::uuid;
  end if;
  insert into public.activity_logs (team_id, actor_id, owner_id, table_name, record_id, action, old_values, new_values)
  values ((n->>'team_id')::uuid, auth.uid(), who, tg_table_name, (n->>'id')::uuid, tg_op, o, n);
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['case_reports','qa_evaluations','eod_entries'] loop
    execute format('create trigger touch before update on %I for each row execute function touch()', t);
    execute format('create trigger log after insert or update on %I for each row execute function log_change()', t);
  end loop;
  foreach t in array array['teams','profiles','clients','workflow_statuses','case_reports','qa_evaluations','eod_entries','activity_logs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;
grant insert, update on profiles, clients, workflow_statuses, case_reports, qa_evaluations, eod_entries to authenticated;
grant update on teams to authenticated;

create policy read on teams for select using (id = my_team());
create policy edit on teams for update using (id = my_team() and my_role() = 'admin');

do $$ declare t text; begin
  foreach t in array array['profiles','clients','workflow_statuses'] loop
    execute format('create policy read on %I for select using (team_id = my_team())', t);
    execute format('create policy add on %I for insert with check (team_id = my_team() and my_role() = ''admin'')', t);
    execute format('create policy edit on %I for update using (team_id = my_team() and my_role() = ''admin'')', t);
  end loop;
end $$;

create policy read on case_reports for select using (team_id = my_team()
  and (my_role() <> 'analyst' or analyst_id = auth.uid()));
create policy add on case_reports for insert with check (team_id = my_team() and created_by = auth.uid()
  and (my_role() = 'admin' or (my_role() = 'analyst' and analyst_id = auth.uid())));
create policy edit on case_reports for update using (team_id = my_team()
  and (my_role() = 'admin' or (my_role() = 'analyst' and analyst_id = auth.uid())));

create policy read on qa_evaluations for select using (team_id = my_team()
  and (my_role() <> 'analyst' or exists (select 1 from case_reports r where r.id = report_id and r.analyst_id = auth.uid())));
create policy add on qa_evaluations for insert with check (team_id = my_team()
  and my_role() in ('admin','qa_reviewer') and reviewer_id = auth.uid());
create policy edit on qa_evaluations for update using (team_id = my_team() and my_role() in ('admin','qa_reviewer'));

create policy read on eod_entries for select using (team_id = my_team()
  and (my_role() <> 'analyst' or analyst_id = auth.uid()));
create policy add on eod_entries for insert with check (team_id = my_team()
  and (my_role() = 'admin' or (my_role() = 'analyst' and analyst_id = auth.uid())));
create policy edit on eod_entries for update using (team_id = my_team()
  and (my_role() = 'admin' or (my_role() = 'analyst' and analyst_id = auth.uid())));

create policy read on activity_logs for select using (team_id = my_team() and (
  my_role() = 'admin'
  or (my_role() = 'analyst' and owner_id = auth.uid())
  or (my_role() = 'qa_reviewer' and table_name = 'qa_evaluations')));

commit;
