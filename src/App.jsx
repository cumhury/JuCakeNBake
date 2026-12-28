import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import { applyJuFilterAndCompress } from './lib/juFilter';
import {
  ArrowDown,
  ExternalLink,
  Instagram,
  Lock,
  LogOut,
  MessageCircle,
  Save,
  ShoppingBag,
  Upload,
  X,
} from 'lucide-react';

const DEFAULT_SETTINGS = {
  brand_name: 'Ju Cake & Bake',
  tagline_tr: 'Ankara’da sade, sıcak ve mimari dokunuşlu butik pastane.',
  tagline_en: 'Minimal, architectural boutique patisserie in Ankara.',
  story_tr:
    'İç mimarlık geçmişinden pasta şefliği eğitimine uzanan yolculuğumuzda, yaklaşık 5 yıl evden özel siparişler hazırladıktan sonra Ankara’daki dükkanımızı açtık.',
  story_en:
    'Transitioning from interior architecture to pastry training, we spent roughly 5 years crafting custom bakes from home before opening our Ankara shop.',
  address_tr: 'Ankara, Türkiye',
  address_en: 'Ankara, Türkiye',
  hours_tr: 'Salı – Pazar: 10:00 – 20:00',
  hours_en: 'Tue – Sun: 10:00 – 20:00',
  phone: '+90 500 000 00 00',
  whatsapp_message_tr: 'Merhaba, Ju Cake & Bake’ten sipariş vermek istiyorum.',
  whatsapp_message_en: 'Hello, I would like to place an order from Ju Cake & Bake.',
  instagram_url: 'https://www.instagram.com/jucakenbake',
  yemeksepeti_url: '',
  trendyol_url: '',
  getir_url: '',
  migros_url: '',
  show_yemeksepeti: false,
  show_trendyol: false,
  show_getir: false,
  show_migros: false,
  show_admin_link_in_footer: true,
  logo_url: '/logo.jpeg',
  logo_filter_enabled: true,
};

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('ju_lang') || 'tr');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);
  const [orderModalItem, setOrderModalItem] = useState(null); // null = kapalı, false = genel sipariş, item = ürünlü sipariş

  // Admin state
  const [isAdminRoute, setIsAdminRoute] = useState(() => window.location.pathname.startsWith('/admin'));
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [uploadingId, setUploadingId] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    localStorage.setItem('ju_lang', lang);
  }, [lang]);

  useEffect(() => {
    const onPop = () => setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
        setOrderModalItem(null);
        setEditingItem(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const loadData = async () => {
    if (!supabase) return;
    const [{ data: s }, { data: c }, { data: i }] = await Promise.all([
      supabase.from('site_settings').select('*').eq('id', 1).single(),
      supabase.from('menu_categories').select('*').order('sort_order'),
      supabase.from('menu_items').select('*').order('sort_order'),
    ]);
    if (s) setSettings({ ...DEFAULT_SETTINGS, ...s });
    if (c) setCategories(c);
    if (i) setItems(i);
  };

  useEffect(() => {
    loadData();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => setSession(sess));
    return () => sub.subscription.unsubscribe();
  }, []);

  const navigate = (path) => {
    window.history.pushState({}, '', path);
    setIsAdminRoute(path.startsWith('/admin'));
  };

  const grouped = useMemo(() => {
    return categories
      .filter((c) => activeCat === 'all' || c.id === activeCat)
      .map((cat) => ({
        cat,
        rows: items.filter((it) => it.category_id === cat.id && it.is_available),
      }));
  }, [categories, items, activeCat]);

  const buildWhatsAppUrl = (item = null) => {
    const cleanPhone = (settings.phone || '').replace(/\D/g, '');
    const itemName = item ? (lang === 'tr' ? item.name_tr : item.name_en) : '';
    const msg = item
      ? lang === 'tr'
        ? `Merhaba, Ju Cake & Bake'ten "${itemName}" için sipariş/bilgi almak istiyorum.`
        : `Hello, I would like to order/inquire about "${itemName}" from Ju Cake & Bake.`
      : lang === 'tr'
      ? settings.whatsapp_message_tr
      : settings.whatsapp_message_en;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  const platforms = useMemo(() => {
    const list = [
      {
        key: 'whatsapp',
        label: 'WhatsApp',
        sub: lang === 'tr' ? 'Doğrudan mesajla sipariş' : 'Order via direct message',
        url: buildWhatsAppUrl(orderModalItem || null),
        enabled: true,
        accent: true,
      },
      {
        key: 'yemeksepeti',
        label: 'Yemeksepeti',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: settings.yemeksepeti_url,
        enabled: !!settings.show_yemeksepeti && !!settings.yemeksepeti_url,
      },
      {
        key: 'trendyol',
        label: 'Trendyol Yemek',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: settings.trendyol_url,
        enabled: !!settings.show_trendyol && !!settings.trendyol_url,
      },
      {
        key: 'getir',
        label: 'Getir Yemek',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: settings.getir_url,
        enabled: !!settings.show_getir && !!settings.getir_url,
      },
      {
        key: 'migros',
        label: 'Migros Yemek',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: settings.migros_url,
        enabled: !!settings.show_migros && !!settings.migros_url,
      },
      {
        key: 'instagram',
        label: 'Instagram',
        sub: '@jucakenbake',
        url: settings.instagram_url || 'https://www.instagram.com/jucakenbake',
        enabled: true,
      },
    ];
    return list.filter((p) => p.enabled);
  }, [settings, lang, orderModalItem]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setStatusMsg(error.message);
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('site_settings').upsert({ ...settings, id: 1 });
    setStatusMsg(error ? error.message : 'Kaydedildi.');
  };

  const saveItemDetails = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    const { error } = await supabase
      .from('menu_items')
      .update({
        name_tr: editingItem.name_tr,
        name_en: editingItem.name_en,
        description_tr: editingItem.description_tr || '',
        description_en: editingItem.description_en || '',
        price_single: editingItem.price_single === '' ? null : Number(editingItem.price_single),
        price_whole: editingItem.price_whole === '' ? null : Number(editingItem.price_whole),
        ask_price: !!editingItem.ask_price,
      })
      .eq('id', editingItem.id);

    if (error) {
      setStatusMsg(error.message);
    } else {
      setStatusMsg(`${editingItem.name_tr} güncellendi.`);
      setEditingItem(null);
      await loadData();
    }
  };

  const uploadItemPhoto = async (item, file, useFilter = true) => {
    if (!file || !supabase) return;
    setUploadingId(item.id);
    try {
      const blob = useFilter ? await applyJuFilterAndCompress(file) : file;
      const path = `items/${item.id}-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from('menu_photos')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from('menu_photos').getPublicUrl(path);
      await supabase
        .from('menu_items')
        .update({ image_url: data.publicUrl, apply_ju_filter: useFilter })
        .eq('id', item.id);
      await loadData();
      setStatusMsg(`${item.name_tr} fotoğrafı güncellendi.`);
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setUploadingId(null);
    }
  };

  if (isAdminRoute && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-[#F7F3EE]">
        <form onSubmit={handleLogin} className="w-full max-w-sm border border-[#DFD6CC] bg-[#FAF7F2] p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#5E2C27] font-display-caps tracking-widest text-sm">
            <Lock className="w-4 h-4" /> CMS Giriş
          </div>
          <input
            type="email"
            required
            placeholder="E-posta"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
          />
          {statusMsg && <p className="text-xs text-[#5E2C27]">{statusMsg}</p>}
          <button className="w-full bg-[#5E2C27] text-[#F7F3EE] py-2.5 text-sm font-ui">Giriş Yap</button>
          <button type="button" onClick={() => navigate('/')} className="w-full text-xs text-[#2C2623]/70 underline">
            Siteye Dön
          </button>
        </form>
      </div>
    );
  }

  if (isAdminRoute && session) {
    return (
      <div className="min-h-screen bg-[#F7F3EE] text-[#2C2623] font-ui">
        <header className="sticky top-0 bg-[#F7F3EE]/95 border-b border-[#DFD6CC] px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <span className="font-editorial text-xl text-[#5E2C27]">Ju CMS</span>
            <button onClick={() => navigate('/')} className="text-xs underline">Canlı Siteyi Gör</button>
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="flex items-center gap-1 text-xs border border-[#DFD6CC] px-3 py-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Çıkış
          </button>
        </header>

        <main className="max-w-4xl mx-auto p-6 space-y-10">
          {statusMsg && (
            <div className="border border-[#7A9E7E] bg-[#FAF7F2] px-4 py-2 text-sm flex justify-between">
              <span>{statusMsg}</span>
              <button onClick={() => setStatusMsg('')}><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* Ayarlar & Sipariş Kanalları & Logo */}
          <form onSubmit={saveSettings} className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-5">
            <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Genel Ayarlar, Logo &amp; Sipariş Kanalları</h2>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!settings.show_admin_link_in_footer}
                  onChange={(e) => setSettings({ ...settings, show_admin_link_in_footer: e.target.checked })}
                />
                Footer’da CMS bağlantısını göster
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!settings.logo_filter_enabled}
                  onChange={(e) => setSettings({ ...settings, logo_filter_enabled: e.target.checked })}
                />
                Logoya uyum filtresi uygula
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                placeholder="WhatsApp Numarası (905...)"
                value={settings.phone || ''}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
              />
              <input
                placeholder="Instagram URL"
                value={settings.instagram_url || ''}
                onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
                className="border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#DFD6CC]">
              {[
                ['yemeksepeti', 'Yemeksepeti'],
                ['trendyol', 'Trendyol Yemek'],
                ['getir', 'Getir Yemek'],
                ['migros', 'Migros Yemek'],
              ].map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={!!settings[`show_${key}`]}
                      onChange={(e) => setSettings({ ...settings, [`show_${key}`]: e.target.checked })}
                    />
                    {label} aktif
                  </label>
                  <input
                    placeholder={`${label} URL`}
                    value={settings[`${key}_url`] || ''}
                    onChange={(e) => setSettings({ ...settings, [`${key}_url`]: e.target.value })}
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-1.5 text-sm"
                  />
                </div>
              ))}
            </div>

            <textarea
              rows={2}
              value={settings.story_tr}
              onChange={(e) => setSettings({ ...settings, story_tr: e.target.value })}
              className="w-full border border-[#DFD6CC] bg-[#F7F3EE] p-3 text-sm"
            />
            <button className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-sm">Kaydet</button>
          </form>

          {/* Menü Ürünleri, Detay & Fotoğraf Yükleme */}
          <section className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-4">
            <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">
              Menü Ürünleri, Açıklamalar &amp; Fotoğraflar
            </h2>
            <div className="divide-y divide-[#DFD6CC]">
              {items.map((item) => (
                <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-[200px]">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name_tr} className="w-12 h-12 object-cover border border-[#DFD6CC]" />
                    ) : (
                      <div className="w-12 h-12 border border-dashed border-[#DFD6CC]" />
                    )}
                    <div>
                      <div className="font-body-serif text-sm">{item.name_tr}</div>
                      <div className="text-xs text-[#2C2623]/60">
                        {item.ask_price ? 'Fiyat sorunuz' : `${item.price_single ?? '-'} TL`}
                        {item.description_tr ? ' · Açıklama var' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingItem({ ...item })}
                      className="border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-1.5 text-xs hover:border-[#5E2C27]"
                    >
                      Düzenle
                    </button>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 border border-[#7A9E7E] text-[#5E2C27] px-3 py-1.5 text-xs">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingId === item.id ? 'İşleniyor...' : 'Foto Yükle'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadItemPhoto(item, e.target.files[0], true)}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* CMS Ürün Detay Düzenleme Modalı */}
        {editingItem && (
          <div
            className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setEditingItem(null)}
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveItemDetails}
              className="w-full max-w-lg bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-[#DFD6CC] pb-3">
                <h3 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Ürün Düzenle</h3>
                <button type="button" onClick={() => setEditingItem(null)}><X className="w-4 h-4" /></button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Ad (TR)</label>
                  <input
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={editingItem.name_tr}
                    onChange={(e) => setEditingItem({ ...editingItem, name_tr: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Name (EN)</label>
                  <input
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={editingItem.name_en}
                    onChange={(e) => setEditingItem({ ...editingItem, name_en: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs mb-1 text-[#2C2623]/70">Açıklama (TR)</label>
                <textarea
                  rows={2}
                  className="w-full border border-[#DFD6CC] bg-[#F7F3EE] p-2.5 text-sm"
                  value={editingItem.description_tr || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description_tr: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs mb-1 text-[#2C2623]/70">Description (EN)</label>
                <textarea
                  rows={2}
                  className="w-full border border-[#DFD6CC] bg-[#F7F3EE] p-2.5 text-sm"
                  value={editingItem.description_en || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description_en: e.target.value })}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Tekil Fiyat (TL)</label>
                  <input
                    type="number"
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={editingItem.price_single ?? ''}
                    onChange={(e) => setEditingItem({ ...editingItem, price_single: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Bütün Fiyat (TL)</label>
                  <input
                    type="number"
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={editingItem.price_whole ?? ''}
                    onChange={(e) => setEditingItem({ ...editingItem, price_whole: e.target.value })}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!editingItem.ask_price}
                  onChange={(e) => setEditingItem({ ...editingItem, ask_price: e.target.checked })}
                />
                “Fiyat sorunuz” olarak göster
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingItem(null)} className="border border-[#DFD6CC] px-4 py-2 text-xs">
                  İptal
                </button>
                <button type="submit" className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-xs inline-flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" /> Kaydet
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F3EE] text-[#2C2623]">
      <header className="sticky top-0 z-20 bg-[#F7F3EE]/90 backdrop-blur border-b border-[#DFD6CC]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="#top" className="font-editorial text-2xl text-[#5E2C27]">{settings.brand_name}</a>
          <nav className="hidden sm:flex gap-6 text-xs font-ui tracking-wider uppercase text-[#2C2623]/80">
            <a href="#menu">{lang === 'tr' ? 'Menü' : 'Menu'}</a>
            <a href="#story">{lang === 'tr' ? 'Hikayemiz' : 'Story'}</a>
            <a href="#order">{lang === 'tr' ? 'Sipariş' : 'Order'}</a>
            <a href="#contact">{lang === 'tr' ? 'İletişim' : 'Contact'}</a>
          </nav>
          <div className="flex border border-[#DFD6CC] text-xs font-ui">
            <button onClick={() => setLang('tr')} className={`px-2.5 py-1 ${lang === 'tr' ? 'bg-[#5E2C27] text-[#F7F3EE]' : ''}`}>TR</button>
            <button onClick={() => setLang('en')} className={`px-2.5 py-1 ${lang === 'en' ? 'bg-[#5E2C27] text-[#F7F3EE]' : ''}`}>EN</button>
          </div>
        </div>
      </header>

      <section id="top" className="max-w-3xl mx-auto px-6 py-20 text-center space-y-6">
        <div className="mx-auto w-52 h-64 flex items-center justify-center">
          <img
            src={settings.logo_url || '/logo.jpeg'}
            alt={settings.brand_name}
            className={`w-full h-full object-contain ${settings.logo_filter_enabled ? 'ju-logo-clean' : ''}`}
          />
        </div>
        <p className="font-body-serif italic text-lg text-[#2C2623]/85">
          {lang === 'tr' ? settings.tagline_tr : settings.tagline_en}
        </p>
        <div className="flex justify-center gap-4 text-xs font-ui uppercase tracking-widest">
          <a href="#menu" className="bg-[#5E2C27] text-[#F7F3EE] px-6 py-3">
            {lang === 'tr' ? 'Menüyü İncele' : 'View Menu'}
          </a>
          <button
            type="button"
            onClick={() => setOrderModalItem(false)}
            className="border border-[#7A9E7E] text-[#5E2C27] px-6 py-3 inline-flex items-center gap-2 hover:bg-[#FAF7F2]"
          >
            <ShoppingBag className="w-4 h-4" />
            {lang === 'tr' ? 'Sipariş Ver' : 'Order Now'}
          </button>
        </div>
      </section>

      <section id="menu" className="max-w-4xl mx-auto px-6 py-12 space-y-12">
        <div className="flex flex-wrap gap-2 justify-center">
          <button
            onClick={() => setActiveCat('all')}
            className={`px-3 py-1.5 text-xs font-ui border ${activeCat === 'all' ? 'border-[#5E2C27] text-[#5E2C27]' : 'border-[#DFD6CC]'}`}
          >
            {lang === 'tr' ? 'Tümü' : 'All'}
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`px-3 py-1.5 text-xs font-ui border ${activeCat === c.id ? 'border-[#5E2C27] text-[#5E2C27]' : 'border-[#DFD6CC]'}`}
            >
              {lang === 'tr' ? c.name_tr : c.name_en}
            </button>
          ))}
        </div>

        {grouped.map(({ cat, rows }) => (
          <div key={cat.id} className="space-y-4">
            <div className="flex justify-between items-baseline border-b border-[#DFD6CC] pb-2">
              <h2 className="font-display-caps tracking-[0.2em] text-sm text-[#5E2C27]">
                {lang === 'tr' ? cat.name_tr : cat.name_en}
              </h2>
              <div className="flex gap-6 text-xs font-ui text-[#2C2623]/60">
                <span>{lang === 'tr' ? cat.col1_tr : cat.col1_en}</span>
                {(lang === 'tr' ? cat.col2_tr : cat.col2_en) && (
                  <span>{lang === 'tr' ? cat.col2_tr : cat.col2_en}</span>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#DFD6CC]/60">
              {rows.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setSelectedItem({ item: it, cat })}
                  className="w-full text-left py-3 px-2 -mx-2 rounded-sm flex items-center justify-between gap-4 hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {it.image_url && (
                      <img src={it.image_url} alt={it.name_tr} className="w-12 h-12 object-cover rounded-sm border border-[#DFD6CC]" />
                    )}
                    <span className="font-body-serif text-base">{lang === 'tr' ? it.name_tr : it.name_en}</span>
                  </div>
                  <div className="flex gap-6 text-sm font-ui tabular-nums">
                    <span>{it.ask_price ? (lang === 'tr' ? 'Sorunuz' : 'Ask') : it.price_single ? `${it.price_single} TL` : '—'}</span>
                    {cat.col2_tr && <span>{it.price_whole ? `${it.price_whole} TL` : '—'}</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section id="story" className="max-w-2xl mx-auto px-6 py-16 text-center space-y-4 border-t border-[#DFD6CC]">
        <h2 className="font-display-caps tracking-[0.2em] text-sm text-[#5E2C27]">
          {lang === 'tr' ? 'Hikayemiz' : 'Our Story'}
        </h2>
        <p className="font-body-serif leading-relaxed text-[#2C2623]/90">
          {lang === 'tr' ? settings.story_tr : settings.story_en}
        </p>
      </section>

      {/* Sipariş Kanalları Bölümü */}
      <section id="order" className="max-w-4xl mx-auto px-6 py-16 border-t border-[#DFD6CC] space-y-8">
        <div className="text-center space-y-2">
          <h2 className="font-display-caps tracking-[0.2em] text-sm text-[#5E2C27]">
            {lang === 'tr' ? 'Sipariş Kanalları' : 'Order Channels'}
          </h2>
          <p className="font-body-serif text-sm text-[#2C2623]/75">
            {lang === 'tr'
              ? 'Özel gün pastaları ve günlük hazırlıklar için size en uygun kanalı seçin.'
              : 'Choose your preferred channel for custom cakes and daily bakes.'}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {platforms.map((p) => (
            <a
              key={p.key}
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className={`border p-5 flex items-center justify-between transition-colors ${
                p.accent
                  ? 'border-[#5E2C27] bg-[#FAF7F2] text-[#5E2C27]'
                  : 'border-[#DFD6CC] bg-[#FAF7F2]/60 text-[#2C2623] hover:border-[#7A9E7E]'
              }`}
            >
              <div>
                <div className="font-body-serif text-base">{p.label}</div>
                <div className="text-xs font-ui text-[#2C2623]/60">{p.sub}</div>
              </div>
              {p.key === 'whatsapp' ? <MessageCircle className="w-4 h-4" /> : <ExternalLink className="w-4 h-4 opacity-70" />}
            </a>
          ))}
        </div>
      </section>

      <footer id="contact" className="border-t border-[#DFD6CC] py-10 px-6 text-center text-xs font-ui space-y-3">
        <div>{lang === 'tr' ? settings.address_tr : settings.address_en} · {lang === 'tr' ? settings.hours_tr : settings.hours_en}</div>
        <div className="flex justify-center gap-4">
          <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#5E2C27]">
            <Instagram className="w-4 h-4" /> @jucakenbake
          </a>
          {settings.show_admin_link_in_footer && (
            <button onClick={() => navigate('/admin')} className="text-[#2C2623]/50 hover:text-[#5E2C27]">
              CMS
            </button>
          )}
        </div>
      </footer>

      {/* Müşteri Ürün Detay Popup */}
      {selectedItem && (() => {
        const { item, cat } = selectedItem;
        const itemName = lang === 'tr' ? item.name_tr : item.name_en;
        const itemDesc = lang === 'tr' ? item.description_tr : item.description_en;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setSelectedItem(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD6CC] overflow-hidden shadow-xl"
            >
              {item.image_url && (
                <div className="w-full h-64 bg-[#F7F3EE] overflow-hidden border-b border-[#DFD6CC]">
                  <img src={item.image_url} alt={itemName} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <div className="text-[11px] font-display-caps tracking-[0.18em] text-[#7A9E7E] mb-1">
                      {lang === 'tr' ? cat.name_tr : cat.name_en}
                    </div>
                    <h3 className="font-editorial text-2xl text-[#5E2C27]">{itemName}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="p-1 text-[#2C2623]/60 hover:text-[#5E2C27]"
                    aria-label="Kapat"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {itemDesc && (
                  <p className="font-body-serif text-sm leading-relaxed text-[#2C2623]/85">
                    {itemDesc}
                  </p>
                )}

                <div className="border-t border-b border-[#DFD6CC] py-3 flex justify-between text-sm font-ui tabular-nums">
                  <div>
                    <span className="text-[#2C2623]/60 mr-2">{lang === 'tr' ? cat.col1_tr : cat.col1_en}:</span>
                    <span className="font-medium">
                      {item.ask_price ? (lang === 'tr' ? 'Fiyat sorunuz' : 'Ask price') : item.price_single ? `${item.price_single} TL` : '—'}
                    </span>
                  </div>
                  {(lang === 'tr' ? cat.col2_tr : cat.col2_en) && (
                    <div>
                      <span className="text-[#2C2623]/60 mr-2">{lang === 'tr' ? cat.col2_tr : cat.col2_en}:</span>
                      <span className="font-medium">{item.price_whole ? `${item.price_whole} TL` : '—'}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(null);
                    setOrderModalItem(item);
                  }}
                  className="w-full bg-[#5E2C27] text-[#F7F3EE] py-3 text-xs font-ui uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-95"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {lang === 'tr' ? 'Sipariş Ver' : 'Order Now'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sipariş Seçenekleri Popup */}
      {orderModalItem !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#2C2623]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOrderModalItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-5 shadow-xl"
          >
            <div className="flex justify-between items-start border-b border-[#DFD6CC] pb-3">
              <div>
                <div className="text-[11px] font-display-caps tracking-[0.18em] text-[#7A9E7E]">
                  {lang === 'tr' ? 'Sipariş Seçenekleri' : 'Order Options'}
                </div>
                <h3 className="font-editorial text-2xl text-[#5E2C27]">
                  {orderModalItem
                    ? lang === 'tr'
                      ? orderModalItem.name_tr
                      : orderModalItem.name_en
                    : lang === 'tr'
                    ? 'Nereden Sipariş Vermek İstersiniz?'
                    : 'Where Would You Like to Order?'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOrderModalItem(null)}
                className="p-1 text-[#2C2623]/60 hover:text-[#5E2C27]"
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {platforms.map((p) => (
                <a
                  key={p.key}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`w-full border px-4 py-3 flex items-center justify-between transition-colors ${
                    p.accent
                      ? 'border-[#5E2C27] bg-[#5E2C27] text-[#F7F3EE]'
                      : 'border-[#DFD6CC] bg-[#F7F3EE] text-[#2C2623] hover:border-[#7A9E7E]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-ui font-medium">{p.label}</div>
                    <div className={`text-xs ${p.accent ? 'text-[#F7F3EE]/80' : 'text-[#2C2623]/60'}`}>{p.sub}</div>
                  </div>
                  {p.key === 'whatsapp' ? <MessageCircle className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                </a>
              ))}
            </div>

            <div className="pt-2 border-t border-[#DFD6CC] flex justify-between items-center text-xs font-ui">
              <span className="text-[#2C2623]/60">
                {lang === 'tr' ? 'Tüm kanalları sayfada gör' : 'View all channels on page'}
              </span>
              <a
                href="#order"
                onClick={() => setOrderModalItem(null)}
                className="inline-flex items-center gap-1 text-[#5E2C27] underline"
              >
                {lang === 'tr' ? 'Sipariş Bölümüne Git' : 'Go to Order Section'}
                <ArrowDown className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
