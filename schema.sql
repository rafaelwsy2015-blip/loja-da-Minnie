-- 1. Tabela de Configurações da Loja (Capa, Nome, WhatsApp)
create table if not exists public.store_settings (
  id int primary key default 1,
  store_name text not null default 'Personalizados da Mili',
  tagline text not null default 'Presentes únicos e feitos com carinho sob encomenda ✨',
  whatsapp_number text not null default '5571999999999',
  banner_url text default '',
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- 2. Tabela de Produtos
create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  price numeric(10, 2) not null,
  category text not null default 'Geral',
  image_url text,
  is_featured boolean default false,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Habilitar Row Level Security (RLS)
alter table public.store_settings enable row level security;
alter table public.products enable row level security;

-- Políticas de Leitura Pública
create policy "Leitura pública das configurações"
  on public.store_settings for select using (true);

create policy "Leitura pública de produtos ativos"
  on public.products for select using (true);

-- Políticas de Escrita (Apenas usuários autenticados no Admin)
create policy "Admin atualiza configurações"
  on public.store_settings for all using (auth.role() = 'authenticated');

create policy "Admin gerencia produtos"
  on public.products for all using (auth.role() = 'authenticated');

-- 4. Bucket de Storage para Imagens
insert into storage.buckets (id, name, public)
values ('store-images', 'store-images', true)
on conflict (id) do nothing;

create policy "Imagens públicas para leitura"
  on storage.objects for select using (bucket_id = 'store-images');

create policy "Admin pode enviar imagens"
  on storage.objects for insert with check (bucket_id = 'store-images' and auth.role() = 'authenticated');

create policy "Admin pode deletar imagens"
  on storage.objects for delete using (bucket_id = 'store-images' and auth.role() = 'authenticated');
