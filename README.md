# Personalizados da Mili

Catálogo online e painel administrativo para gestão de produtos personalizados, com carrinho de orçamento e envio direto para o WhatsApp.

## Tecnologias
- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase (Database, Auth & Storage)
- Hospedagem: Vercel

## Como rodar localmente
1. Instale as dependências: `npm install`
2. Copie `.env.example` para `.env.local` e preencha com as chaves do Supabase.
3. Execute o script `supabase/schema.sql` no SQL Editor do Supabase.
4. Inicie o servidor: `npm run dev`
