-- Verified Survivor Support Knowledge Base (RAG)
create table if not exists public.support_resources (
  id text primary key,
  organization_name text not null,
  category text not null,
  contact_info text not null,
  location text not null,
  confidential_location boolean not null default false,
  eligibility text not null default '',
  services text[] not null default '{}',
  source_of_info text not null,
  last_verified_date text not null,
  verified boolean not null default false,
  embedding double precision[] default null,
  updated_at timestamptz not null default now()
);
