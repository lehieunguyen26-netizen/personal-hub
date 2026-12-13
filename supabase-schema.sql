-- PERSONAL HUB: initial Supabase schema
-- Run this in Supabase SQL Editor after creating your project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.food_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  address text,
  meal_period text not null default 'any' check (meal_period in ('morning','lunch','evening','late_night','any')),
  cuisine text,
  price_min integer,
  price_max integer,
  rating numeric(2,1) check (rating between 0 and 5),
  status text not null default 'want_to_try' check (status in ('want_to_try','tried','favorite')),
  maps_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text,
  status text not null default 'new' check (status in ('new','in_progress','completed','archived')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.note_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  color text default 'blue',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.note_topics(id) on delete cascade,
  title text not null,
  content text,
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.health_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  pushups integer not null default 0 check (pushups >= 0),
  steps integer check (steps >= 0),
  sleep_hours numeric(4,2) check (sleep_hours >= 0),
  weight_kg numeric(5,2) check (weight_kg > 0),
  workout_minutes integer check (workout_minutes >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income','expense')),
  icon text,
  color text,
  created_at timestamptz not null default now()
);

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.finance_categories(id) on delete set null,
  transaction_date date not null default current_date,
  kind text not null check (kind in ('income','expense')),
  amount bigint not null check (amount > 0),
  title text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.fixed_costs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount bigint not null check (amount > 0),
  category_id uuid references public.finance_categories(id) on delete set null,
  day_of_month integer not null default 1 check (day_of_month between 1 and 31),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  status text not null default 'todo' check (status in ('todo','in_progress','done','cancelled')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  created_at timestamptz not null default now()
);

-- Enable Row Level Security and restrict every row to its owner.
do $$
declare t text;
begin
  foreach t in array array['profiles','food_places','ideas','note_topics','notes','health_logs','finance_categories','finance_transactions','fixed_costs','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Users manage own %I" on public.%I', t, t);
    execute format('create policy "Users manage own %I" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
  end loop;
end $$;

create index if not exists idx_food_places_user_period on public.food_places(user_id, meal_period);
create index if not exists idx_ideas_user_status on public.ideas(user_id, status);
create index if not exists idx_notes_user_topic on public.notes(user_id, topic_id);
create index if not exists idx_health_user_date on public.health_logs(user_id, log_date desc);
create index if not exists idx_finance_user_date on public.finance_transactions(user_id, transaction_date desc);
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_at);
