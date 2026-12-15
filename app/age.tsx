'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image_url: string | null;
  featured: boolean;
  active: boolean;
};

type StoreSettings = {
  store_name: string;
  whatsapp_number: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
};

const DEFAULT_SETTINGS: StoreSettings = {
  store_name: 'Personalizados da Mili',
  whatsapp_number: '5571999999999',
  hero_badge: 'Feito com carinho',
  hero_title: 'Personalizados exclusivos para momentos especiais',
  hero_subtitle: 'Escolha seus itens favoritos, personalize e envie o pedido direto no WhatsApp.',
};

export default function StorefrontPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [customNote, setCustomNote] = useState('');
  const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStore() {
      setLoading(true);
      const [{ data: settingsData }, { data: productsData }] = await Promise.all([
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
        supabase
          .from('products')
          .select('*')
          .eq('active', true)
          .order('featured', { ascending: false })
          .order('created_at', { ascending: false }),
      ]);

      if (settingsData) {
        setSettings(settingsData);
      }
      if (productsData) {
        setProducts(productsData);
      }
      setLoading(false);
    }

    loadStore();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category || 'Geral')));
    return ['Todos', ...unique];
  }, [products]);export default function AdminPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white p-6 rounded-2xl shadow">
        <h1 className="text-xl font-bold">Painel Admin - Personalizados da Mili</h1>
        <p className="text-sm text-gray-600 mt-2">
          Área administrativa em configuração.
        </p>
      </div>
    </main>
  );
}

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchesCat = selectedCategory === 'Todos' || item.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, search]);

  function addToCart(product: Product) {
    setCart((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  const totalPrice = useMemo(
    () => cart.reduce((acc, item) => acc + Number(item.product.price) * item.qty, 0),
    [cart]
  );

  function buildWhatsAppLink(singleProduct?: Product) {
    const cleanPhone = settings.whatsapp_number.replace(/\D/g, '') || '5571999999999';
    let message = `Olá, *${settings.store_name}*! Gostaria de fazer um pedido:\n\n`;

    if (singleProduct) {
      message += `• *${singleProduct.name}* — R$ ${Number(singleProduct.price).toFixed(2)}\n`;
    } else {
      cart.forEach((item) => {
        const subtotal = (Number(item.product.price) * item.qty).toFixed(2);
        message += `• ${item.qty}x *${item.product.name}* (R$ ${subtotal})\n`;
      });
      message += `\n*Total estimado:* R$ ${totalPrice.toFixed(2)}\n`;
    }

    if (customNote.trim()) {
      message += `\n*Detalhes da personalização:* ${customNote.trim()}`;
    }

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  }

  return (
    <div className="min-h-screen bg-[#fff8fa] text-[#2b1922]">
      <header className="sticky top-0 z-20 border-b border-pink-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-pink-600">
              {settings.hero_badge}
            </p>
            <h1 className="text-xl font-extrabold text-[#2b1922]">{settings.store_name}</h1>
          </div>
          <Link
            href="/admin"
            className="rounded-full border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-100"
          >
            Painel Admin
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pt-8 pb-6">
        <div className="rounded-3xl bg-gradient-to-r from-pink-600 via-rose-500 to-amber-400 p-6 text-white shadow-sm md:p-10">
          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
            {settings.hero_badge}
          </span>
          <h2 className="mt-3 max-w-2xl text-2xl font-extrabold leading-tight md:text-4xl">
            {settings.hero_title}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-white/90 md:text-base">
            {settings.hero_subtitle}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar produto personalizado..."
            className="w-full rounded-2xl border border-pink-200 bg-white px-4 py-3 text-sm outline-none focus:border-pink-500 md:max-w-sm"
          />

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-pink-600 text-white'
                      : 'border border-pink-200 bg-white text-pink-900 hover:bg-pink-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pb-16 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? (
            <div className="rounded-2xl border border-pink-100 bg-white p-8 text-center text-sm text-gray-500">
              Carregando catálogo...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-pink-100 bg-white p-8 text-center text-sm text-gray-500">
              Nenhum produto encontrado para esse filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-xs"
                >
                  <div>
                    <div className="aspect-[4/3] w-full overflow-hidden bg-pink-50">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-semibold text-pink-400">
                          Sem foto cadastrada
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-bold text-pink-700">
                          {product.category || 'Geral'}
                        </span>
                        {product.featured && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            Destaque
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[#2b1922]">{product.name}</h3>
                      {product.description && (
                        <p className="mt-1 text-xs leading-relaxed text-gray-600">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-pink-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-lg font-extrabold text-pink-700">
                        R$ {Number(product.price).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => addToCart(product)}
                        className="flex-1 rounded-xl bg-pink-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-pink-700"
                      >
                        Adicionar
                      </button>
                      <a
                        href={buildWhatsAppLink(product)}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-emerald-600 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-pink-200 bg-white p-5 shadow-xs lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold text-[#2b1922]">Seu pedido</h2>
          <p className="mt-1 text-xs text-gray-500">
            Adicione itens e envie direto para o WhatsApp da loja.
          </p>

          {cart.length === 0 ? (
            <p className="mt-4 rounded-xl bg-pink-50/60 p-4 text-center text-xs text-gray-500">
              Seu carrinho está vazio.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {cart.map(({ product, qty }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-pink-100 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#2b1922]">{product.name}</p>
                    <p className="text-[11px] text-gray-500">
                      R$ {(Number(product.price) * qty).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQty(product.id, -1)}
                      className="h-6 w-6 rounded-md bg-pink-100 text-xs font-bold text-pink-800"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{qty}</span>
                    <button
                      onClick={() => updateQty(product.id, 1)}
                      className="h-6 w-6 rounded-md bg-pink-100 text-xs font-bold text-pink-800"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <label className="block text-xs font-bold text-[#2b1922]">
              Nome / tema / observações
            </label>
            <textarea
              rows={3}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Ex.: Nome Maria Luiza, tema Jardim Encantado..."
              className="mt-1.5 w-full rounded-xl border border-pink-200 p-2.5 text-xs outline-none focus:border-pink-500"
            />
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-pink-100 pt-3">
            <span className="text-xs font-semibold text-gray-600">Total estimado</span>
            <span className="text-lg font-extrabold text-pink-700">
              R$ {totalPrice.toFixed(2)}
            </span>
          </div>

          <a
            href={buildWhatsAppLink()}
            target="_blank"
            rel="noreferrer"
            className={`mt-4 block w-full rounded-xl py-3 text-center text-xs font-extrabold text-white transition ${
              cart.length === 0
                ? 'pointer-events-none bg-gray-300'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            Enviar pedido no WhatsApp
          </a>
        </aside>
      </main>
    </div>
  );
}
