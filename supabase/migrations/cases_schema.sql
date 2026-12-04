-- Alewlsh Confidential Case & Organization Triage Schema
-- Run in Supabase SQL Editor to persist cases in PostgreSQL.

create table if not exists public.organizations (
  id text primary key,
  name text not null,
  roles text[] not null default '{}',
  area text not null,
  verified boolean not null default false,
  escalation_tier smallint not null default 1,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.cases (
  code text primary key,
  area text not null default 'Addis Ababa',
  timeframe text not null default 'within_24h',
  incident_timestamp timestamptz not null default now(),
  raw_story_redacted text not null,
  status text not null default 'submitted',
  urgency text not null default 'standard',
  roles text[] not null default '{}',
  assigned_org_ids text[] not null default '{}',
  escalated_to_tier2 boolean not null default false,
  ai_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.case_evidence (
  id text primary key,
  case_code text not null references public.cases(code) on delete cascade,
  label text not null,
  kind text not null,
  mime_type text not null,
  metadata_stripped boolean not null default true,
  source text not null default 'report',
  data_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.case_offers (
  id text primary key,
  case_code text not null references public.cases(code) on delete cascade,
  org_id text not null references public.organizations(id),
  org_name text not null,
  org_roles text[] not null default '{}',
  org_area text not null,
  status text not null default 'pending_review',
  message text not null default '',
  reveal_level text not null default 'anonymous',
  revealed_first_name text,
  revealed_contact text,
  contact_method text not null default 'in_app_chat',
  updated_at timestamptz not null default now()
);

create table if not exists public.case_messages (
  id text primary key,
  case_code text not null references public.cases(code) on delete cascade,
  org_id text not null,
  sender_role text not null,
  sender_label text not null,
  body text not null,
  created_at timestamptz not null default now()
);
