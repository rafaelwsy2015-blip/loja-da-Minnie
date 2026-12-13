'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Session } from '@supabase/supabase-js';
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

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [products, setProducts] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Canecas');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>({
    store_name: 'Personalizados da Mili',
    whatsapp_number: '5571999999999',
    hero_badge: 'Feito com carinho',
    hero_title: 'Personalizados exclusivos para momentos especiais',
    hero_subtitle: 'Escolha seus itens favoritos, personalize e envie o pedido direto no WhatsApp.',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function loadAdminData() {
    const [{ data: prodData }, { data: setData }] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    if (prodData) setProducts(prodData);
    if (setData) setSettings(setData);
  }

  useEffect(() => {
    if (session) {
      loadAdminData();
    }
  }, [session]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function handleImageUpload(file: File) {
    setUploading(true);
    setFeedback('');
    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('store-images')
      .upload(filePath, file, { upsert: false });

    if (uploadError) {
      setFeedback(`Erro ao enviar imagem: ${uploadError.message}`);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from('store-images').getPublicUrl(filePath);
    setImageUrl(data.publicUrl);
    setFeedback('Imagem enviada com sucesso!');
    setUploading(false);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setCategory('Canecas');
    setDescription('');
    setPrice('');
    setImageUrl('');
    setFeatured(false);
    setActive(true);
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category || 'Geral');
    setDescription(product.description || '');
    setPrice(String(product.price));
    setImageUrl(product.image_url || '');
    setFeatured(product.featured);
    setActive(product.active);
    setFeedback('');
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    setSavingProduct(true);
    setFeedback('');

    const payload = {
      name: name.trim(),
      category: category.trim() || 'Geral',
      description: description.trim(),
      price: Number(price) || 0,
      image_url: imageUrl.trim() || null,
      featured,
      active,
    };

    const { error } = editingId
      ? await supabase.from('products').update(payload).eq('id', editingId)
      : await supabase.from('products').insert(payload);

    if (error) {
      setFeedback(`Erro ao salvar produto: ${error.message}`);
    } else {
      setFeedback(editingId ? 'Produto atualizado!' : 'Produto cadastrado!');
      resetForm();
      await loadAdminData();
    }
    setSavingProduct(false);
  }

  async function handleDeleteProduct(id: string) {
    setFeedback('');
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      setFeedback(`Erro ao excluir: ${error.message}`);
    } else {
      setFeedback('Produto removido.');
      if (editingId === id) resetForm();
      await loadAdminData();
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback('');
    const { error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, ...settings, updated_at: new Date().toISOString() });

    if (error) {
      setFeedback(`Erro ao salvar configurações: ${error.message}`);
    } else {
      setFeedback('Configurações da loja salvas!');
    }
    setSavingSettings(false);
  }

  if (authLoading) {
    return <div className="min-h-screen bg-[#fff8fa] p-8 text-center text-sm">Carregando...</div>;
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff8fa] p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl border border-pink-200 bg-white p-6 shadow-xs"
        >
          <h1 className="text-xl font-extrabold text-[#2b1922]">Acesso do Admin</h1>
          <p className="mt-1 text-xs text-gray-500">
            Entre com o usuário cadastrado no Supabase Authentication.
          </p>

          {authError && (
            <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-red-700">
              {authError}
            </p>
          )}

          <div className="mt-4 space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm outline-none focus:border-pink-500"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha"
              className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm outline-none focus:border-pink-500"
            />
          </div>

          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-pink-600 py-2.5 text-sm font-bold text-white hover:bg-pink-700"
          >
            Entrar
          </button>

          <Link
            href="/"
            className="mt-4 block text-center text-xs font-semibold text-pink-700 hover:underline"
          >
            Voltar para a loja
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff8fa] text-[#2b1922]">
      <header className="border-b border-pink-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-extrabold">Painel Administrativo</h1>
            <p className="text-xs text-gray-500">{session.user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-xl border border-pink-200 px-3 py-2 text-xs font-bold text-pink-800 hover:bg-pink-50"
            >
              Ver loja
            </Link>
            <button
              onClick={handleLogout}
              className="rounded-xl bg-gray-900 px-3 py-2 text-xs font-bold text-white hover:bg-gray-800"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {feedback && (
          <div className="rounded-xl border border-pink-200 bg-white px-4 py-3 text-xs font-bold text-pink-800">
            {feedback}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <form
            onSubmit={handleSaveProduct}
            className="space-y-3 rounded-2xl border border-pink-100 bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">
                {editingId ? 'Editar produto' : 'Novo produto'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-gray-500 underline"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do produto"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Categoria"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Preço (ex.: 35.00)"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>

            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição curta"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <div className="space-y-2 rounded-xl bg-pink-50/60 p-3">
              <label className="block text-xs font-bold">Foto do produto</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file);
                }}
                className="block w-full text-xs"
              />
              {uploading && <p className="text-xs text-pink-700">Enviando imagem...</p>}
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Ou cole a URL da imagem"
                className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="flex gap-6 pt-1 text-xs font-semibold">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                Destaque
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                Ativo na loja
              </label>
            </div>

            <button
              type="submit"
              disabled={savingProduct || uploading}
              className="w-full rounded-xl bg-pink-600 py-2.5 text-sm font-bold text-white hover:bg-pink-700 disabled:opacity-50"
            >
              {savingProduct ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Cadastrar produto'}
            </button>
          </form>

          <form
            onSubmit={handleSaveSettings}
            className="space-y-3 rounded-2xl border border-pink-100 bg-white p-6"
          >
            <h2 className="text-base font-extrabold">Configurações da loja</h2>

            <input
              type="text"
              required
              value={settings.store_name}
              onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
              placeholder="Nome da loja"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <input
              type="text"
              required
              value={settings.whatsapp_number}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              placeholder="WhatsApp com DDI e DDD (ex.: 5571999999999)"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <input
              type="text"
              value={settings.hero_badge}
              onChange={(e) => setSettings({ ...settings, hero_badge: e.target.value })}
              placeholder="Selo superior"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <input
              type="text"
              value={settings.hero_title}
              onChange={(e) => setSettings({ ...settings, hero_title: e.target.value })}
              placeholder="Título principal do banner"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <textarea
              rows={2}
              value={settings.hero_subtitle}
              onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
              placeholder="Subtítulo do banner"
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full rounded-xl bg-[#2b1922] py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
            >
              {savingSettings ? 'Salvando...' : 'Salvar configurações'}
            </button>
          </form>
        </div>

        <section className="rounded-2xl border border-pink-100 bg-white p-6">
          <h2 className="text-base font-extrabold">Produtos cadastrados ({products.length})</h2>
          <div className="mt-4 divide-y divide-pink-50">
            {products.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-bold">
                    {item.name}{' '}
                    <span className="text-xs font-normal text-gray-500">
                      • {item.category} • R$ {Number(item.price).toFixed(2)}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {item.active ? 'Ativo' : 'Oculto'}
                    {item.featured ? ' • Destaque' : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(item)}
                    className="rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-bold text-pink-800 hover:bg-pink-50"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(item.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
