create extension if not exists "pgcrypto";

create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Personalizados da Mili',
  whatsapp_number text not null default '5571999999999',
  hero_badge text not null default 'Feito com carinho',
  hero_title text not null default 'Personalizados exclusivos para momentos especiais',
  hero_subtitle text not null default 'Monte seu pedido em poucos cliques e envie direto no WhatsApp.',
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Geral',
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  image_url text,
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;
alter table public.products enable row level security;

drop policy if exists "Public read store_settings" on public.store_settings;
create policy "Public read store_settings"
on public.store_settings for select
using (true);

drop policy if exists "Auth update store_settings" on public.store_settings;
create policy "Auth update store_settings"
on public.store_settings for update
using (auth.role() = 'authenticated')
with check (auth.role() = 'authenticated');

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products"
on public.products for select
using (active = true or auth.role() = 'authenticated');

drop policy if exists "Auth insert products" on public.products;
create policy "Auth insert products"
on public.products for insert
with check (auth.role() = 'authenticated');

drop policy if exists "Auth update products" on public.products;
create policy "Auth update products"
on public.products for update
using (auth.role() = 'authenticated')
with check (auth.role() = 'authenticated');

drop policy if exists "Auth delete products" on public.products;
create policy "Auth delete products"
on public.products for delete
using (auth.role() = 'authenticated');

insert into storage.buckets (id, name, public)
values ('store-images', 'store-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read store-images" on storage.objects;
create policy "Public read store-images"
on storage.objects for select
using (bucket_id = 'store-images');

drop policy if exists "Auth upload store-images" on storage.objects;
create policy "Auth upload store-images"
on storage.objects for insert
with check (bucket_id = 'store-images' and auth.role() = 'authenticated');

drop policy if exists "Auth update store-images" on storage.objects;
create policy "Auth update store-images"
on storage.objects for update
using (bucket_id = 'store-images' and auth.role() = 'authenticated');

drop policy if exists "Auth delete store-images" on storage.objects;
create policy "Auth delete store-images"
on storage.objects for delete
using (bucket_id = 'store-images' and auth.role() = 'authenticated');
