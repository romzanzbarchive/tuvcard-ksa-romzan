create table if not exists public.cards (
  card_number text primary key,
  holder_name text not null,
  course_name text,
  company_name text,
  issue_date date,
  expiry_date date,
  status text not null default 'pending' check (status in ('draft','pending','approved','active','revoked','expired')),
  approval_reference text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cards enable row level security;
-- Do not create public write policies. Vercel API uses the service-role key server-side.
