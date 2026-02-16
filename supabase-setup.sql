-- ============================================
-- MarcenaPro — Tabelas do Banco de Dados
-- Execute no Supabase: SQL Editor → New Query
-- ============================================

-- 1. Perfis de usuários
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  company_name text default '',
  phone text default '',
  created_at timestamptz default now()
);

-- Habilitar RLS
alter table profiles enable row level security;
create policy "Users can read own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- Trigger para criar perfil automaticamente ao registrar
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, company_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'company_name', ''));
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Clientes
create table if not exists clients (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  email text default '',
  phone text default '',
  address text default '',
  city text default '',
  notes text default '',
  status text default 'ativo',
  created_at timestamptz default now()
);

alter table clients enable row level security;
create policy "Users can CRUD own clients" on clients for all using (auth.uid() = user_id);

-- 3. Orçamentos
create table if not exists quotes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  client_id uuid references clients(id) on delete set null,
  client_name text default '',
  client_phone text default '',
  client_email text default '',
  title text default '',
  status text default 'rascunho',
  total numeric default 0,
  notes text default '',
  valid_until date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table quotes enable row level security;
create policy "Users can CRUD own quotes" on quotes for all using (auth.uid() = user_id);

-- 4. Itens do orçamento
create table if not exists quote_items (
  id uuid default gen_random_uuid() primary key,
  quote_id uuid references quotes(id) on delete cascade not null,
  room text default '',
  description text default '',
  material text default 'MDF',
  width numeric default 0,
  height numeric default 0,
  depth numeric default 0,
  unit_price numeric default 0,
  quantity integer default 1,
  total numeric default 0,
  sort_order integer default 0
);

alter table quote_items enable row level security;
create policy "Users can CRUD own quote items" on quote_items
  for all using (
    exists (select 1 from quotes where quotes.id = quote_items.quote_id and quotes.user_id = auth.uid())
  );
