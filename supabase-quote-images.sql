-- 1. Create storage bucket if not exists
insert into storage.buckets (id, name, public)
values ('quote_images', 'quote_images', true)
on conflict (id) do nothing;

-- 2. Create quote_images table
create table if not exists quote_images (
  id uuid default gen_random_uuid() primary key,
  quote_id uuid references quotes(id) on delete cascade not null,
  url text not null,
  created_at timestamptz default now()
);

-- 3. Enable RLS
alter table quote_images enable row level security;

-- 4. Policies for quote_images
create policy "Users can CRUD own quote images" on quote_images
  for all using (
    exists (select 1 from quotes where quotes.id = quote_images.quote_id and quotes.user_id = auth.uid())
  );

-- 5. Policies for Storage
-- Allow public read
create policy "Public Access"
on storage.objects for select
using ( bucket_id = 'quote_images' );

-- Allow authenticated uploads
create policy "Authenticated Uploads"
on storage.objects for insert
with check ( bucket_id = 'quote_images' and auth.role() = 'authenticated' );

-- Allow owner delete (simplification: any auth user can delete for now, or match owner)
create policy "Authenticated Delete"
on storage.objects for delete
using ( bucket_id = 'quote_images' and auth.role() = 'authenticated' );
