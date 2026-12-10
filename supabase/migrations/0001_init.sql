-- ReallyYou? — schema inițială (Supabase, regiune UE)
-- Toate tabelele sunt accesate doar de server, cu service role. RLS activat fără politici = fără acces public.

create table if not exists chats (
  id text primary key,
  token_hashes text[] not null default '{}',
  owner text not null,
  rel_type text not null,
  is_group boolean not null default false,
  group_name text,
  participants jsonb not null,
  stats jsonb not null,
  email text,
  allow_benchmarks boolean not null default false,
  credits int not null default 0,
  created_at timestamptz not null default now(),
  last_report_at timestamptz,
  text_deleted_at timestamptz
);

create table if not exists reports (
  id text primary key,
  chat_id text not null references chats(id) on delete cascade,
  seq int not null,
  character text not null,
  question text,
  status text not null,
  product text,
  preview jsonb,
  content jsonb,
  error text,
  stripe_session_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists reports_chat_idx on reports(chat_id);

create table if not exists feedback (
  id bigserial primary key,
  report_id text not null references reports(id) on delete cascade,
  section_id text not null,
  value text not null,
  created_at timestamptz not null default now()
);

-- Repere anonime: doar numere, fără text și fără nume. Doar cu acordul utilizatorului.
create table if not exists benchmarks (
  id bigserial primary key,
  rel_type text not null,
  is_group boolean not null,
  days int not null,
  messages int not null,
  participants int not null,
  init_ratio numeric,
  median_reply_min numeric,
  night_share_pct numeric,
  created_at timestamptz not null default now()
);

alter table chats enable row level security;
alter table reports enable row level security;
alter table feedback enable row level security;
alter table benchmarks enable row level security;

-- Bucket privat pentru chaturile criptate
insert into storage.buckets (id, name, public) values ('chats', 'chats', false)
on conflict (id) do nothing;
