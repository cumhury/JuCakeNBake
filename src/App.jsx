import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import { applyJuFilterAndCompress } from './lib/juFilter';
import { safeExternalUrl, safeImageSrc, validateUploadFile } from './lib/security';
import {
  ArrowDown,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  Lock,
  LogOut,
  MessageCircle,
  Minus,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const DEFAULT_SETTINGS = {
  brand_name: 'Ju Cake & Bake',
  tagline_tr: 'Ankara’da sade, sıcak ve mimari dokunuşlu butik pastane.',
  tagline_en: 'Minimal, architectural boutique patisserie in Ankara.',
  nav_menu_tr: 'Menü',
  nav_menu_en: 'Menu',
  nav_story_tr: 'Hikayemiz',
  nav_story_en: 'Story',
  nav_order_tr: 'Sipariş',
  nav_order_en: 'Order',
  nav_contact_tr: 'İletişim',
  nav_contact_en: 'Contact',
  hero_cta_menu_tr: 'Menüyü İncele',
  hero_cta_menu_en: 'View Menu',
  hero_cta_order_tr: 'Sipariş Ver',
  hero_cta_order_en: 'Order Now',
  story_title_tr: 'Hikayemiz',
  story_title_en: 'Our Story',
  story_tr:
    'İç mimarlık geçmişinden pasta şefliği eğitimine uzanan yolculuğumuzda, yaklaşık 5 yıl evden özel siparişler hazırladıktan sonra Ankara’daki dükkanımızı açtık.',
  story_en:
    'Transitioning from interior architecture to pastry training, we spent roughly 5 years crafting custom bakes from home before opening our Ankara shop.',
  order_title_tr: 'Sipariş Kanalları',
  order_title_en: 'Order Channels',
  order_sub_tr: 'Özel gün pastaları ve günlük hazırlıklar için size en uygun kanalı seçin.',
  order_sub_en: 'Choose your preferred channel for custom cakes and daily bakes.',
  delivery_note_tr: 'Ankara içi özel gün ve kurye siparişlerinde en az 24–48 saat önce iletişime geçiniz.',
  delivery_note_en: 'For custom cakes and Ankara courier orders, please reach out at least 24–48 hours in advance.',
  cross_contact_tr: 'Ürünlerimizde kuruyemiş, gluten, süt ve yumurta ile çapraz bulaşma olabilir.',
  cross_contact_en: 'May contain traces of tree nuts, gluten, dairy, and eggs due to shared kitchen equipment.',
  address_tr: 'Ankara, Türkiye',
  address_en: 'Ankara, Türkiye',
  hours_tr: 'Salı – Pazar: 10:00 – 20:00',
  hours_en: 'Tue – Sun: 10:00 – 20:00',
  phone: '+90 500 000 00 00',
  whatsapp_message_tr: 'Merhaba, Ju Cake & Bake’ten sipariş vermek istiyorum.',
  whatsapp_message_en: 'Hello, I would like to place an order from Ju Cake & Bake.',
  instagram_url: 'https://www.instagram.com/jucakenbake',
  footer_instagram_label: '@jucakenbake',
  footer_copyright_tr: '© 2026 Ju Cake & Bake',
  footer_copyright_en: '© 2026 Ju Cake & Bake',
  footer_note_tr: '',
  footer_note_en: '',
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

function Field({ label, value, onChange, placeholder = '', textarea = false, rows = 2 }) {
  return (
    <div>
      <label className="block text-[11px] uppercase tracking-wider text-[#2C2623]/65 mb-1">{label}</label>
      {textarea ? (
        <textarea
          rows={rows}
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full border border-[#DFD6CC] bg-[#F7F3EE] p-2.5 text-sm"
        />
      ) : (
        <input
          type="text"
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
        />
      )}
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('ju_lang') || 'tr');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);
  const [orderModalItem, setOrderModalItem] = useState(null);

  const [bag, setBag] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ju_bag') || '[]');
    } catch {
      return [];
    }
  });
  const [bagOpen, setBagOpen] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [fulfillment, setFulfillment] = useState('pickup');
  const [customerNote, setCustomerNote] = useState('');
  const [copied, setCopied] = useState(false);

  const [isAdminRoute, setIsAdminRoute] = useState(() => window.location.pathname.startsWith('/admin'));
  const [adminTab, setAdminTab] = useState('general');
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [uploadingId, setUploadingId] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    localStorage.setItem('ju_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('ju_bag', JSON.stringify(bag));
  }, [bag]);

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
        setBagOpen(false);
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

  const setField = (key, val) => setSettings((prev) => ({ ...prev, [key]: val }));

  const grouped = useMemo(() => {
    return categories
      .filter((c) => activeCat === 'all' || c.id === activeCat)
      .map((cat) => ({
        cat,
        rows: items.filter((it) => it.category_id === cat.id && it.is_available),
      }));
  }, [categories, items, activeCat]);

  const addToBag = (item, cat, variant = 'single') => {
    const label =
      variant === 'whole'
        ? lang === 'tr'
          ? cat.col2_tr || 'Bütün'
          : cat.col2_en || 'Whole'
        : lang === 'tr'
        ? cat.col1_tr || 'Adet'
        : cat.col1_en || 'Each';
    const unitPrice = item.ask_price
      ? null
      : variant === 'whole'
      ? item.price_whole
      : item.price_single;
    const key = `${item.id}__${variant}`;
    const name = lang === 'tr' ? item.name_tr : item.name_en;

    setBag((prev) => {
      const found = prev.find((x) => x.key === key);
      if (found) {
        return prev.map((x) => (x.key === key ? { ...x, qty: x.qty + 1 } : x));
      }
      return [...prev, { key, name, variantLabel: label, unitPrice: unitPrice || 0, askPrice: !!item.ask_price, qty: 1 }];
    });
    setBagOpen(true);
  };

  const updateBagQty = (key, delta) => {
    setBag((prev) =>
      prev
        .map((x) => (x.key === key ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0)
    );
  };

  const bagTotal = useMemo(() => bag.reduce((sum, x) => sum + (x.askPrice ? 0 : x.unitPrice * x.qty), 0), [bag]);
  const bagCount = useMemo(() => bag.reduce((sum, x) => sum + x.qty, 0), [bag]);

  const composeDraftText = (singleItem = null) => {
    const lines = [];
    lines.push(
      lang === 'tr'
        ? 'Merhaba, Ju Cake & Bake için sipariş taslağım:'
        : 'Hello, here is my order draft for Ju Cake & Bake:'
    );

    if (singleItem) {
      lines.push(`• ${lang === 'tr' ? singleItem.name_tr : singleItem.name_en}`);
    } else if (bag.length > 0) {
      bag.forEach((x) => {
        const pricePart = x.askPrice ? (lang === 'tr' ? 'Fiyat sorunuz' : 'Ask price') : `${x.unitPrice * x.qty} TL`;
        lines.push(`• ${x.qty}x ${x.name} (${x.variantLabel}) — ${pricePart}`);
      });
      if (bagTotal > 0) {
        lines.push(lang === 'tr' ? `Tahmini ara toplam: ${bagTotal} TL` : `Estimated subtotal: ${bagTotal} TL`);
      }
    }

    if (customDate) lines.push(`${lang === 'tr' ? 'Tarih' : 'Date'}: ${customDate}`);
    if (guestCount) lines.push(`${lang === 'tr' ? 'Kişi sayısı' : 'Guests'}: ${guestCount}`);
    lines.push(
      `${lang === 'tr' ? 'Teslimat' : 'Fulfillment'}: ${
        fulfillment === 'courier'
          ? lang === 'tr'
            ? 'Kurye'
            : 'Courier'
          : lang === 'tr'
          ? 'Dükkan / Gel-Al'
          : 'Pick-up'
      }`
    );
    if (customerNote.trim()) lines.push(`${lang === 'tr' ? 'Not' : 'Note'}: ${customerNote.trim()}`);
    lines.push(
      lang === 'tr'
        ? '(Tahmini taslaktır, müsaitlik ve son tutar teyit edilecektir.)'
        : '(Draft estimate; availability and final total to be confirmed.)'
    );
    return lines.join('\n');
  };

  const buildWhatsAppUrl = (item = null) => {
    const cleanPhone = (settings.phone || '').replace(/\D/g, '');
    if (!cleanPhone) return '';
    const hasDraft = item || bag.length > 0 || customDate || guestCount || customerNote.trim();
    const text = hasDraft
      ? composeDraftText(item)
      : lang === 'tr'
      ? settings.whatsapp_message_tr
      : settings.whatsapp_message_en;
    return safeExternalUrl(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`);
  };

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(composeDraftText(orderModalItem || null));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const instagramHref = safeExternalUrl(
    settings.instagram_url,
    'https://www.instagram.com/jucakenbake'
  );

  const platforms = useMemo(() => {
    const waUrl = buildWhatsAppUrl(orderModalItem || null);
    const list = [
      {
        key: 'whatsapp',
        label: 'WhatsApp',
        sub: lang === 'tr' ? 'Hazır taslakla gönder' : 'Send with draft note',
        url: waUrl,
        enabled: !!waUrl,
        accent: true,
      },
      {
        key: 'yemeksepeti',
        label: 'Yemeksepeti',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: safeExternalUrl(settings.yemeksepeti_url),
        enabled: !!settings.show_yemeksepeti && !!safeExternalUrl(settings.yemeksepeti_url),
      },
      {
        key: 'trendyol',
        label: 'Trendyol Yemek',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: safeExternalUrl(settings.trendyol_url),
        enabled: !!settings.show_trendyol && !!safeExternalUrl(settings.trendyol_url),
      },
      {
        key: 'getir',
        label: 'Getir Yemek',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: safeExternalUrl(settings.getir_url),
        enabled: !!settings.show_getir && !!safeExternalUrl(settings.getir_url),
      },
      {
        key: 'migros',
        label: 'Migros Yemek',
        sub: lang === 'tr' ? 'Kurye ile teslimat' : 'Courier delivery',
        url: safeExternalUrl(settings.migros_url),
        enabled: !!settings.show_migros && !!safeExternalUrl(settings.migros_url),
      },
      {
        key: 'instagram',
        label: 'Instagram',
        sub: settings.footer_instagram_label || '@jucakenbake',
        url: instagramHref,
        enabled: !!instagramHref,
      },
    ];
    return list.filter((p) => p.enabled);
  }, [settings, lang, orderModalItem, bag, customDate, guestCount, fulfillment, customerNote, bagTotal, instagramHref]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setStatusMsg(error.message);
  };

  const saveSettings = async (e) => {
    if (e) e.preventDefault();
    const { error } = await supabase.from('site_settings').upsert({ ...settings, id: 1 });
    setStatusMsg(error ? error.message : 'Tüm ayarlar kaydedildi.');
  };

  const uploadLogo = async (file) => {
    if (!file || !supabase) return;
    setUploadingLogo(true);
    try {
      validateUploadFile(file);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `brand/logo-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('menu_photos')
        .upload(path, file, { contentType: file.type || 'image/png', upsert: true });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from('menu_photos').getPublicUrl(path);
      const newLogoUrl = safeImageSrc(data.publicUrl, '/logo.jpeg');
      const { error: dbErr } = await supabase
        .from('site_settings')
        .update({ logo_url: newLogoUrl })
        .eq('id', 1);
      if (dbErr) throw dbErr;

      setField('logo_url', newLogoUrl);
      setStatusMsg('Logo başarıyla güncellendi.');
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setUploadingLogo(false);
    }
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
        allergens_tr: editingItem.allergens_tr || '',
        allergens_en: editingItem.allergens_en || '',
        servings_tr: editingItem.servings_tr || '',
        servings_en: editingItem.servings_en || '',
        storage_tr: editingItem.storage_tr || '',
        storage_en: editingItem.storage_en || '',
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

  const removeItemPhoto = async (item) => {
    if (!supabase || !item?.id) return;

    let { error } = await supabase
      .from('menu_items')
      .update({ image_url: null, apply_ju_filter: false })
      .eq('id', item.id);

    if (error?.code === '23502') {
      ({ error } = await supabase
        .from('menu_items')
        .update({ image_url: '', apply_ju_filter: false })
        .eq('id', item.id));
    }

    if (error) {
      setStatusMsg(error.message);
      return;
    }

    setEditingItem((prev) => (prev ? { ...prev, image_url: '', apply_ju_filter: false } : null));
    await loadData();
    setStatusMsg(`${item.name_tr} fotoğrafı kaldırıldı.`);
  };

  const uploadItemPhoto = async (item, file, useFilter = true) => {
    if (!file || !supabase) return;
    setUploadingId(item.id);
    try {
      validateUploadFile(file);
      const blob = useFilter ? await applyJuFilterAndCompress(file) : file;
      const path = `items/${item.id}-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from('menu_photos')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from('menu_photos').getPublicUrl(path);
      const safeUrl = safeImageSrc(data.publicUrl, '');
      await supabase
        .from('menu_items')
        .update({ image_url: safeUrl, apply_ju_filter: useFilter })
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
            className="w-full border border-[#DFD6
