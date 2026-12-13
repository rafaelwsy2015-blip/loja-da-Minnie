create extension if not exists "pgcrypto";

create table if not exists public.store_settings (
  id integer primary key default 1,
  store_name text not null default 'Personalizados da Mili',
  whatsapp_number text not null default '5571999999999',
  hero_badge text not null default 'Feito com carinho',
  hero_title text not null default 'Personalizados exclusivos para momentos especiais',
  hero_subtitle text not null default 'Escolha seus itens favoritos, personalize e envie o pedido direto no WhatsApp.',
  updated_at timestamptz not null default now(),
  constraint single_store_row check (id = 1)
);

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Geral',
  description text not null default '',
  price numeric(10, 2) not null default 0,
  image_url text,
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;
alter table public.products enable row level security;

drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings for select
  using (true);

drop policy if exists "Authenticated users can manage store settings" on public.store_settings;
create policy "Authenticated users can manage store settings"
  on public.store_settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (active = true or auth.role() = 'authenticated');

drop policy if exists "Authenticated users can manage products" on public.products;
create policy "Authenticated users can manage products"
  on public.products for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

insert into storage.buckets (id, name, public)
values ('store-images', 'store-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view store images" on storage.objects;
create policy "Public can view store images"
  on storage.objects for select
  using (bucket_id = 'store-images');

drop policy if exists "Authenticated users can upload store images" on storage.objects;
create policy "Authenticated users can upload store images"
  on storage.objects for insert
  with check (bucket_id = 'store-images' and auth.role() = 'authenticated');

drop policy if exists "Authenticated users can update store images" on storage.objects;
create policy "Authenticated users can update store images"
  on storage.objects for update
  using (bucket_id = 'store-images' and auth.role() = 'authenticated');

drop policy if exists "Authenticated users can delete store images" on storage.objects;
create policy "Authenticated users can delete store images"
  on storage.objects for delete
  using (bucket_id = 'store-images' and auth.role() = 'authenticated');
