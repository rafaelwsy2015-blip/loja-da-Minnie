'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase, Product, StoreSettings } from '@/lib/supabase';
import {
  Search,
  ShoppingBag,
  Sparkles,
  Plus,
  Minus,
  Trash2,
  X,
  MessageCircle,
  Lock,
} from 'lucide-react';
import Link from 'next/link';

type CartItem = {
  product: Product;
  quantity: number;
};

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customNote, setCustomNote] = useState('');

  useEffect(() => {
    async function loadStore() {
      const [{ data: prodData }, { data: setData }] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .eq('is_active', true)
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('store_settings').select('*').eq('id', 1).single(),
      ]);

      if (prodData) setProducts(prodData);
      if (setData) setSettings(setData);
      setLoading(false);
    }

    loadStore();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['Todos', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'Todos' || p.category === selectedCategory;
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.product.id === product.id);
      if (exists) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === id
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const cartTotal = cart.reduce(
    (acc, item) => acc + Number(item.product.price) * item.quantity,
    0
  );

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  const formatPrice = (val: number) =>
    Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const sendWhatsAppOrder = (singleProduct?: Product) => {
    const phone = (settings?.whatsapp_number || '5571999999999').replace(
      /\D/g,
      ''
    );

    let message = `Olá, Mili! Vim pelo catálogo online e gostaria de encomendar:\n\n`;

    if (singleProduct) {
      message += `• *1x ${singleProduct.name}* (${formatPrice(singleProduct.price)})\n`;
    } else {
      cart.forEach((item) => {
        message += `• *${item.quantity}x ${item.product.name}* - ${formatPrice(
          Number(item.product.price) * item.quantity
        )}\n`;
      });
      message += `\n*Total estimado:* ${formatPrice(cartTotal)}\n`;
      if (customNote.trim()) {
        message += `\n*Detalhes da personalização:* ${customNote.trim()}\n`;
      }
    }

    message += `\nPodemos combinar a arte e o prazo?`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header / Banner */}
      <header className="relative bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 text-white shadow-md">
        {settings?.banner_url && (
          <img
            src={settings.banner_url}
            alt="Capa da Loja"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="relative max-w-6xl mx-auto px-4 py-12 sm:py-16 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide uppercase mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Feito sob encomenda
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight drop-shadow-sm">
              {settings?.store_name || 'Personalizados da Mili'}
            </h1>
            <p className="mt-2 text-rose-50 text-base sm:text-lg max-w-xl">
              {settings?.tagline ||
                'Presentes únicos e feitos com carinho sob encomenda ✨'}
            </p>
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2.5 bg-white text-pink-600 hover:bg-rose-50 font-bold px-5 py-3 rounded-2xl shadow-lg transition transform active:scale-95 cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Minha Sacola</span>
            {totalItems > 0 && (
              <span className="bg-pink-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-full">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Busca e Categorias */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-8">
          {/* Filtro de Categorias */}
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-pink-50 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Campo de Busca */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar produto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
        </div>

        {/* Grade de Produtos */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl h-80 animate-pulse border border-slate-100"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100">
            <p className="text-slate-500 text-lg font-medium">
              Nenhum produto encontrado nesta busca.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col group"
              >
                <div className="relative aspect-square bg-rose-100/50 overflow-hidden">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-pink-300 text-sm font-medium">
                      Sem foto
                    </div>
                  )}

                  <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-slate-700 text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm">
                    {product.category}
                  </span>

                  {product.is_featured && (
                    <span className="absolute top-3 right-3 bg-amber-400 text-amber-950 text-xs font-extrabold px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Destaque
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 leading-snug">
                      {product.name}
                    </h2>
                    {product.description && (
                      <p className="text-sm text-slate-500 mt-1.5 line-clamp-2">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex items-baseline justify-between mb-3">
                      <span className="text-xs text-slate-400 font-medium">
                        A partir de
                      </span>
                      <span className="text-xl font-extrabold text-pink-600">
                        {formatPrice(product.price)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => addToCart(product)}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-pink-200 text-pink-600 hover:bg-pink-50 text-sm font-bold transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Sacola
                      </button>
                      <button
                        onClick={() => sendWhatsAppOrder(product)}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition shadow-sm cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" /> Pedir
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/70 py-6 mt-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p>
            © {new Date().getFullYear()} {settings?.store_name || 'Personalizados da Mili'}. Todos os direitos reservados.
          </p>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-pink-600 transition"
          >
            <Lock className="w-3.5 h-3.5" /> Área da Mili
          </Link>
        </div>
      </footer>

      {/* Drawer da Sacola de Orçamento */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-pink-600" />
                <h3 className="font-bold text-lg">Sua Sacola de Pedido</h3>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>Sua sacola está vazia.</p>
                  <p className="text-xs mt-1">
                    Adicione produtos para montar seu pedido no WhatsApp!
                  </p>
                </div>
              ) : (
                <>
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100"
                    >
                      {item.product.image_url && (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-slate-800 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs font-semibold text-pink-600">
                          {formatPrice(item.product.price)} cada
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => updateQuantity(item.product.id, -1)}
                            className="p-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-bold w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.product.id, 1)}
                            className="p-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, -item.quantity)
                        }
                        className="p-2 text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <div className="pt-2">
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      Observações da personalização (opcional)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Ex: Nome para colocar na caneca, tema da festa, data..."
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-slate-100 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between text-base font-bold">
                  <span>Total Estimado:</span>
                  <span className="text-xl text-pink-600">
                    {formatPrice(cartTotal)}
                  </span>
                </div>
                <button
                  onClick={() => sendWhatsAppOrder()}
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5" /> Finalizar Pedido no WhatsApp
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
