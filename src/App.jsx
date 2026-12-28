import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import { applyJuFilterAndCompress } from './lib/juFilter';
import { Instagram, Lock, LogOut, MessageCircle, Upload, X } from 'lucide-react';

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
  instagram_url: 'https://www.instagram.com/jucakenbake',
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

  // Admin state
  const [isAdminRoute, setIsAdminRoute] = useState(() => window.location.pathname.startsWith('/admin'));
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [uploadingId, setUploadingId] = useState(null);

  useEffect(() => {
    localStorage.setItem('ju_lang', lang);
  }, [lang]);

  useEffect(() => {
    const onPop = () => setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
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

          {/* Ayarlar & Footer CMS Linki & Logo */}
          <form onSubmit={saveSettings} className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-4">
            <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Genel Ayarlar &amp; Logo</h2>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!settings.show_admin_link_in_footer}
                onChange={(e) => setSettings({ ...settings, show_admin_link_in_footer: e.target.checked })}
              />
              Footer’da CMS / Admin bağlantısını göster (FR-1)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!settings.logo_filter_enabled}
                onChange={(e) => setSettings({ ...settings, logo_filter_enabled: e.target.checked })}
              />
              Kurumsal logoya krem/adaçayı uyum filtresi uygula (FR-3)
            </label>
            <textarea
              rows={2}
              value={settings.story_tr}
              onChange={(e) => setSettings({ ...settings, story_tr: e.target.value })}
              className="w-full border border-[#DFD6CC] bg-[#F7F3EE] p-3 text-sm"
            />
            <button className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-sm">Kaydet</button>
          </form>

          {/* Menü Fotoğraf Yükleme (Ju Filtreli) */}
          <section className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-4">
            <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">
              Menü Ürünleri &amp; Otomatik Ju Filtresi (FR-2)
            </h2>
            <div className="divide-y divide-[#DFD6CC]">
              {items.map((item) => (
                <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name_tr} className="w-12 h-12 object-cover border border-[#DFD6CC]" />
                    ) : (
                      <div className="w-12 h-12 border border-dashed border-[#DFD6CC]" />
                    )}
                    <div>
                      <div className="font-body-serif text-sm">{item.name_tr}</div>
                      <div className="text-xs text-[#2C2623]/60">
                        {item.ask_price ? 'Fiyat sorunuz' : `${item.price_single ?? '-'} TL`}
                      </div>
                    </div>
                  </div>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 border border-[#7A9E7E] text-[#5E2C27] px-3 py-1.5 text-xs">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingId === item.id ? 'İşleniyor...' : 'Foto Yükle (Ju Filtre)'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && uploadItemPhoto(item, e.target.files[0], true)}
                    />
                  </label>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  const waHref = `https://wa.me/${settings.phone.replace(/\D/g, '')}?text=${encodeURIComponent(settings.whatsapp_message_tr)}`;

  return (
    <div className="min-h-screen bg-[#F7F3EE] text-[#2C2623]">
      <header className="sticky top-0 z-20 bg-[#F7F3EE]/90 backdrop-blur border-b border-[#DFD6CC]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="#top" className="font-editorial text-2xl text-[#5E2C27]">{settings.brand_name}</a>
          <nav className="hidden sm:flex gap-6 text-xs font-ui tracking-wider uppercase text-[#2C2623]/80">
            <a href="#menu">{lang === 'tr' ? 'Menü' : 'Menu'}</a>
            <a href="#story">{lang === 'tr' ? 'Hikayemiz' : 'Story'}</a>
            <a href="#contact">{lang === 'tr' ? 'İletişim' : 'Contact'}</a>
          </nav>
          <div className="flex border border-[#DFD6CC] text-xs font-ui">
            <button onClick={() => setLang('tr')} className={`px-2.5 py-1 ${lang === 'tr' ? 'bg-[#5E2C27] text-[#F7F3EE]' : ''}`}>TR</button>
            <button onClick={() => setLang('en')} className={`px-2.5 py-1 ${lang === 'en' ? 'bg-[#5E2C27] text-[#F7F3EE]' : ''}`}>EN</button>
          </div>
        </div>
      </header>

      <section id="top" className="max-w-3xl mx-auto px-6 py-20 text-center space-y-6">
        <div className="mx-auto w-44 h-44 rounded-full border border-[#7A9E7E]/60 flex items-center justify-center overflow-hidden bg-[#F7F3EE]">
          <img
            src={settings.logo_url || '/logo.jpeg'}
            alt={settings.brand_name}
            className={`w-full h-full object-contain p-3 ${settings.logo_filter_enabled ? 'ju-logo-blend' : ''}`}
          />
        </div>
        <p className="font-body-serif italic text-lg text-[#2C2623]/85">
          {lang === 'tr' ? settings.tagline_tr : settings.tagline_en}
        </p>
        <div className="flex justify-center gap-4 text-xs font-ui uppercase tracking-widest">
          <a href="#menu" className="bg-[#5E2C27] text-[#F7F3EE] px-6 py-3">
            {lang === 'tr' ? 'Menüyü İncele' : 'View Menu'}
          </a>
          <a href={waHref} target="_blank" rel="noreferrer" className="border border-[#7A9E7E] text-[#5E2C27] px-6 py-3 inline-flex items-center gap-2">
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </a>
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
                <div key={it.id} className="py-3 flex items-center justify-between gap-4">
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
                </div>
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
    </div>
  );
}
