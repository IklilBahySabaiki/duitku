create extension if not exists "pgcrypto";
create extension if not exists "citext";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  username citext not null unique,
  email citext,
  campus text not null default '',
  major text not null default '',
  semester text not null default '',
  currency text not null default 'IDR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.password_users (
  id uuid primary key default gen_random_uuid(),
  display_name text not null default '',
  username citext not null unique,
  email citext unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.register_password_user(
  p_username text,
  p_email text,
  p_password text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  if p_username !~ '^[a-zA-Z0-9]{4,}$' then
    raise exception 'Username minimal 4 karakter dan hanya huruf angka';
  end if;

  if length(p_password) < 8
    or p_password !~ '[A-Z]'
    or p_password !~ '[0-9]'
    or p_password !~ '[#@$!%*?&^._-]' then
    raise exception 'Password harus 8 karakter, huruf besar, angka, dan simbol';
  end if;

  insert into public.password_users (username, email, password_hash)
  values (
    lower(trim(p_username)),
    nullif(trim(p_email), ''),
    crypt(p_password, gen_salt('bf'))
  )
  returning id into v_user_id;

  return v_user_id;
exception
  when unique_violation then
    raise exception 'Username atau email sudah digunakan';
end;
$$;

create or replace function public.login_password_user(
  p_identifier text,
  p_password text
)
returns table(id uuid, display_name text, username citext, email citext)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.password_users%rowtype;
begin
  select * into v_user
  from public.password_users
  where username = lower(trim(p_identifier))
     or email = lower(trim(p_identifier))
  limit 1;

  if not found then
    raise exception 'Akun tidak tersedia';
  end if;

  if v_user.password_hash <> crypt(p_password, v_user.password_hash) then
    raise exception 'Password salah';
  end if;

  return query select v_user.id, v_user.display_name, v_user.username, v_user.email;
end;
$$;

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_mutation_id text not null,
  name text not null,
  type text not null default 'Bank',
  balance numeric not null default 0 check (balance >= 0),
  color text not null default 'teal',
  created_at timestamptz not null default now(),
  unique (user_id, client_mutation_id)
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'accounts_balance_non_negative'
  ) then
    alter table public.accounts
      add constraint accounts_balance_non_negative check (balance >= 0);
  end if;
end $$;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  goal_id uuid,
  linked_deposit_id uuid,
  client_mutation_id text not null,
  type text not null check (type in ('income', 'expense')),
  category text not null,
  amount numeric not null check (amount >= 0),
  date date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, client_mutation_id)
);

alter table public.transactions add column if not exists goal_id uuid;
alter table public.transactions add column if not exists linked_deposit_id uuid;

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  client_mutation_id text not null,
  title text not null,
  target numeric not null check (target >= 0),
  deadline date not null,
  color text not null default 'teal',
  created_at timestamptz not null default now(),
  unique (user_id, client_mutation_id)
);

create table if not exists public.savings_deposits (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  client_mutation_id text not null,
  amount numeric not null check (amount >= 0),
  date date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, client_mutation_id)
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'transactions_goal_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_goal_id_fkey foreign key (goal_id)
      references public.savings_goals(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'transactions_linked_deposit_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_linked_deposit_id_fkey foreign key (linked_deposit_id)
      references public.savings_deposits(id) on delete set null;
  end if;
end $$;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_mutation_id text not null,
  title text not null,
  course text not null default '',
  due_date date not null,
  due_time time not null default '23:59',
  priority text not null default 'Sedang' check (priority in ('Rendah', 'Sedang', 'Tinggi')),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  task_type text not null default 'Individu',
  checklist jsonb not null default '[]'::jsonb,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, client_mutation_id)
);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_mutation_id text not null,
  title text not null,
  date date not null,
  type text not null default 'Akademik',
  created_at timestamptz not null default now(),
  unique (user_id, client_mutation_id)
);

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_deposits enable row level security;
alter table public.tasks enable row level security;
alter table public.calendar_events enable row level security;

create policy "profiles owner read" on public.profiles for select using (auth.uid() = id);
create policy "profiles owner insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles owner update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "accounts owner all" on public.accounts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "transactions owner all" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals owner all" on public.savings_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "deposits owner all" on public.savings_deposits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks owner all" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "events owner all" on public.calendar_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['accounts', 'transactions', 'savings_goals', 'savings_deposits', 'tasks', 'calendar_events']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end $$;
