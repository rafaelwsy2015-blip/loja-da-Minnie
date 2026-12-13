'use client';

import { useEffect, useState } from 'react';
import { supabase, Product, StoreSettings } from '@/lib/supabase';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  LogOut,
  Upload,
  Settings,
  Package,
  ExternalLink,
  Save,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [activeTab, setActiveTab] = useState<'products' | 'settings'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    id: 1,
    store_name: 'Personalizados da Mili',
    tagline: '',
    whatsapp_number: '',
    banner_url: '',
  });

  // Estado do formulário de produto
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Canecas');
  const [imageUrl, setImageUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingAuth(false);
      if (session) fetchAdminData();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchAdminData();
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchAdminData() {
    const [{ data: prodData }, { data: setData }] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('store_settings').select('*').eq('id', 1).single(),
    ]);
    if (prodData) setProducts(prodData);
    if (setData) setSettings(setData);
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) setAuthError('E-mail ou senha inválidos.');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    setUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;

    const { error } = await supabase.storage
      .from('store-images')
      .upload(fileName, file);

    setUploading(false);

    if (error) {
      alert('Erro ao enviar imagem: ' + error.message);
      return null;
    }

    const { data } = supabase.storage
      .from('store-images')
      .getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleProductImageChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImage(file);
    if (url) setImageUrl(url);
  };

  const handleBannerImageChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImage(file);
    if (url) setSettings((prev) => ({ ...prev, banner_url: url }));
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setCategory('Canecas');
    setImageUrl('');
    setIsFeatured(false);
  };

  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description || '');
    setPrice(String(product.price));
    setCategory(product.category);
    setImageUrl(product.image_url || '');
    setIsFeatured(product.is_featured);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      name,
      description,
      price: parseFloat(price.replace(',', '.')),
      category,
      image_url: imageUrl || null,
      is_featured: isFeatured,
    };

    if (editingId) {
      await supabase.from('products').update(payload).eq('id', editingId);
    } else {
      await supabase.from('products').insert([{ ...payload, is_active: true }]);
    }

    setSaving(false);
    resetForm();
    fetchAdminData();
  };

  const toggleActive = async (product: Product) => {
    await supabase
      .from('products')
      .update({ is_active: !product.is_active })
      .eq('id', product.id);
    fetchAdminData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    await supabase.from('products').delete().eq('id', id);
    fetchAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await supabase
      .from('store_settings')
      .update({
        store_name: settings.store_name,
        tagline: settings.tagline,
        whatsapp_number: settings.whatsapp_number,
        banner_url: settings.banner_url,
      })
      .eq('id', 1);
    setSaving(false);
    alert('Configurações da loja salvas com sucesso!');
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500 font-medium">Carregando painel...</p>
      </div>
    );
  }

  // Tela de Login
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100 w-full max-w-md space-y-5"
        >
          <div className="text-center">
            <h1 className="text-2xl font-extrabold text-pink-600">
              Painel da Mili
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Entre para gerenciar o catálogo da loja
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl text-center font-medium">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Senha
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl transition cursor-pointer"
          >
            Entrar no Painel
          </button>

          <div className="text-center">
            <Link href="/" className="text-xs text-slate-400 hover:text-pink-600">
              ← Voltar para a vitrine
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Barra Superior Admin */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-extrabold text-pink-600">
              Admin • Personalizados da Mili
            </h1>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold bg-rose-50 text-pink-600 px-3 py-1.5 rounded-full hover:bg-rose-100"
            >
              Ver Loja <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Package className="w-4 h-4" /> Produtos
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Settings className="w-4 h-4" /> Capa e WhatsApp
            </button>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-600 rounded-xl cursor-pointer"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-8">
        {activeTab === 'products' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Formulário de Cadastro / Edição */}
            <form
              onSubmit={handleSaveProduct}
              className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 h-fit"
            >
              <h2 className="font-extrabold text-lg text-slate-800">
                {editingId ? 'Editar Produto' : 'Novo Produto'}
              </h2>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Nome do Produto *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Caneca de Porcelana Personalizada"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Preço (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="35.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Categoria *
                  </label>
                  <input
                    type="text"
                    required
                    list="category-suggestions"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <datalist id="category-suggestions">
                    <option value="Canecas" />
                    <option value="Papelaria" />
                    <option value="Lembrancinhas" />
                    <option value="Kits Presente" />
                    <option value="Camisas" />
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  placeholder="Detalhes do material, tamanho, prazo..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Foto do Produto
                </label>
                <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-pink-200 rounded-xl text-pink-600 hover:bg-pink-50 cursor-pointer text-sm font-semibold">
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Enviando foto...' : 'Escolher imagem do aparelho'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProductImageChange}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Prévia"
                    className="mt-3 w-full h-40 object-cover rounded-xl border border-slate-200"
                  />
                )}
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded text-pink-600"
                />
                Destacar no topo da vitrine
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {saving
                    ? 'Salvando...'
                    : editingId
                    ? 'Salvar Alterações'
                    : 'Adicionar Produto'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            {/* Lista de Produtos Cadastrados */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="font-extrabold text-lg text-slate-800">
                Catálogo ({products.length} itens)
              </h2>

              {products.map((product) => (
                <div
                  key={product.id}
                  className={`bg-white p-4 rounded-2xl border flex items-center gap-4 transition ${
                    product.is_active
                      ? 'border-slate-200/80'
                      : 'border-slate-200 opacity-60 bg-slate-100'
                  }`}
                >
                  <img
                    src={
                      product.image_url ||
                      'https://placehold.co/100x100/fce7f3/db2777?text=Sem+Foto'
                    }
                    alt={product.name}
                    className="w-16 h-16 rounded-xl object-cover bg-rose-50 shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-800 truncate">
                        {product.name}
                      </h3>
                      {product.is_featured && (
                        <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {product.category} •{' '}
                      <strong className="text-pink-600">
                        {Number(product.price).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleActive(product)}
                      title={
                        product.is_active ? 'Ocultar da loja' : 'Mostrar na loja'
                      }
                      className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      {product.is_active ? (
                        <Eye className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    <button
                      onClick={() => startEditing(product)}
                      title="Editar"
                      className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 text-blue-600" />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      title="Excluir"
                      className="p-2 text-slate-500 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Aba de Configurações da Loja */
          <form
            onSubmit={handleSaveSettings}
            className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm max-w-xl space-y-4"
          >
            <h2 className="font-extrabold text-lg text-slate-800">
              Identidade e Contato da Loja
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Nome da Loja
              </label>
              <input
                type="text"
                required
                value={settings.store_name}
                onChange={(e) =>
                  setSettings({ ...settings, store_name: e.target.value })
                }
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Frase de Destaque (Subtítulo)
              </label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) =>
                  setSettings({ ...settings, tagline: e.target.value })
                }
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                WhatsApp para Pedidos (com DDD e 55)
              </label>
              <input
                type="text"
                required
                placeholder="Ex: 5571999999999"
                value={settings.whatsapp_number}
                onChange={(e) =>
                  setSettings({ ...settings, whatsapp_number: e.target.value })
                }
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Imagem de Capa (Banner)
              </label>
              <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-pink-200 rounded-xl text-pink-600 hover:bg-pink-50 cursor-pointer text-sm font-semibold">
                <Upload className="w-4 h-4" />
                {uploading ? 'Enviando capa...' : 'Trocar imagem de capa'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerImageChange}
                  className="hidden"
                />
              </label>
              {settings.banner_url && (
                <img
                  src={settings.banner_url}
                  alt="Capa atual"
                  className="mt-3 w-full h-36 object-cover rounded-xl border border-slate-200"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm cursor-pointer"
            >
              <Save className="w-4 h-4" /> Salvar Configurações
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
