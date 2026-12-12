-- CRM (عقار) — isolated schema for Khaled's real-estate CRM.
-- All tables prefixed crm_ inside the shared project (matjarak). Nothing else touched.

create extension if not exists pgcrypto;

create table if not exists crm_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

create table if not exists crm_properties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'apartment',
  purpose text not null default 'sale',
  area_sqm numeric,
  price numeric,
  district text,
  rooms int,
  image_url text,
  status text not null default 'available',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists crm_clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  source text not null default 'whatsapp',
  stage text not null default 'new',
  budget numeric,
  district text,
  need_purpose text not null default 'sale',
  need_type text not null default 'apartment',
  property_id uuid references crm_properties(id) on delete set null,
  last_contact date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists crm_followups (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references crm_clients(id) on delete cascade,
  due_at timestamptz not null,
  note text,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists crm_activity (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references crm_clients(id) on delete set null,
  kind text not null,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists crm_clients_stage_idx on crm_clients(stage);
create index if not exists crm_clients_created_idx on crm_clients(created_at desc);
create index if not exists crm_followups_due_idx on crm_followups(due_at);
create index if not exists crm_activity_created_idx on crm_activity(created_at desc);

create or replace function crm_touch() returns trigger language plpgsql as $fn$
begin
  new.updated_at = now();
  return new;
end
$fn$;

drop trigger if exists crm_clients_touch on crm_clients;
create trigger crm_clients_touch before update on crm_clients
for each row execute function crm_touch();

alter table crm_members enable row level security;
alter table crm_clients enable row level security;
alter table crm_properties enable row level security;
alter table crm_followups enable row level security;
alter table crm_activity enable row level security;

create or replace function crm_is_member() returns boolean
language sql stable security definer set search_path = public as $fn$
  select exists (select 1 from crm_members m where m.user_id = auth.uid())
$fn$;

drop policy if exists crm_members_self on crm_members;
create policy crm_members_self on crm_members for select using (user_id = auth.uid());

drop policy if exists crm_clients_all on crm_clients;
create policy crm_clients_all on crm_clients for all using (crm_is_member()) with check (crm_is_member());

drop policy if exists crm_properties_all on crm_properties;
create policy crm_properties_all on crm_properties for all using (crm_is_member()) with check (crm_is_member());

drop policy if exists crm_followups_all on crm_followups;
create policy crm_followups_all on crm_followups for all using (crm_is_member()) with check (crm_is_member());

drop policy if exists crm_activity_all on crm_activity;
create policy crm_activity_all on crm_activity for all using (crm_is_member()) with check (crm_is_member());

grant select, insert, update, delete on crm_members, crm_clients, crm_properties, crm_followups, crm_activity to authenticated;
revoke all on crm_members, crm_clients, crm_properties, crm_followups, crm_activity from anon;

-- phase 1 additions (applied 10 Dec 2026)
alter table crm_properties add column if not exists floor int;
alter table crm_properties add column if not exists owner_name text;
alter table crm_properties add column if not exists owner_phone text;
alter table crm_properties add column if not exists images text;
alter table crm_properties add column if not exists location_url text;
alter table crm_properties add column if not exists updated_at timestamptz not null default now();

-- phase 2 tables (created 10 Dec 2026, RLS + member-only policy on each)
create table if not exists crm_agents (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, role text not null default 'agent',
  commission_pct numeric default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists crm_owners (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, notes text,
  created_at timestamptz not null default now()
);
create table if not exists crm_tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text, notes text,
  created_at timestamptz not null default now()
);
create table if not exists crm_deals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references crm_clients(id) on delete set null,
  property_id uuid references crm_properties(id) on delete set null,
  agent_id uuid references crm_agents(id) on delete set null,
  title text, value numeric, stage text not null default 'new',
  expected_close date, notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists crm_contracts (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references crm_deals(id) on delete set null,
  client_id uuid references crm_clients(id) on delete set null,
  property_id uuid references crm_properties(id) on delete set null,
  kind text not null default 'sale', start_date date, end_date date,
  value numeric, attachment_url text, status text not null default 'draft', notes text,
  created_at timestamptz not null default now()
);
create table if not exists crm_payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references crm_contracts(id) on delete cascade,
  due_date date not null, amount numeric not null default 0,
  paid_amount numeric not null default 0, paid_at date,
  status text not null default 'due', note text,
  created_at timestamptz not null default now()
);
create table if not exists crm_commissions (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references crm_deals(id) on delete cascade,
  agent_id uuid references crm_agents(id) on delete set null,
  amount numeric not null default 0, pct numeric,
  status text not null default 'due',
  created_at timestamptz not null default now()
);
