import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import { applyJuFilterAndCompress } from './lib/juFilter';
import { safeExternalUrl, safeImageSrc, validateUploadFile } from './lib/security';
import {
  ArrowDown,
  Check,
  Copy,
  Edit3,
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

const GENERAL_CAT_ID = 'genel';

function slugifyCategoryId(name) {
  const base = (name || 'kategori')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'cat'}-${suffix}`;
}

function makeEmptyCategory(nextSortOrder = 1) {
  return {
    id: '',
    name_tr: '',
    name_en: '',
    col1_tr: 'Adet',
    col1_en: 'Each',
    col2_tr: '',
    col2_en: '',
    sort_order: nextSortOrder,
  };
}

function makeEmptyItem(defaultCategoryId = '', nextSortOrder = 1) {
  return {
    category_id: defaultCategoryId,
    name_tr: '',
    name_en: '',
    description_tr: '',
    description_en: '',
    allergens_tr: '',
    allergens_en: '',
    servings_tr: '',
    servings_en: '',
    storage_tr: '',
    storage_en: '',
    price_single: '',
    price_whole: '',
    ask_price: false,
    is_available: true,
    sort_order: nextSortOrder,
    image_url: '',
    apply_ju_filter: true,
  };
}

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
  const [creatingItem, setCreatingItem] = useState(null);
  const [savingNewItem, setSavingNewItem] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Kategori yönetimi state'leri
  const [editingCat, setEditingCat] = useState(null);
  const [creatingCat, setCreatingCat] = useState(null);
  const [savingCat, setSavingCat] = useState(false);
  const [pendingCatDelete, setPendingCatDelete] = useState(null); // { cat, itemCount }
  const [deletingCatId, setDeletingCatId] = useState(null);

  // Son ürün silindiğinde kategori silme sorusu
  const [lastItemDeletePrompt, setLastItemDeletePrompt] = useState(null); // { catId, catName }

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
        setCreatingItem(null);
        setConfirmDeleteId(null);
        setEditingCat(null);
        setCreatingCat(null);
        setPendingCatDelete(null);
        setLastItemDeletePrompt(null);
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
    if (c) {
      setCategories(c);
      setActiveCat((prev) => (prev === 'all' || c.some((x) => x.id === prev) ? prev : 'all'));
    }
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

  // Canlı menüde yalnızca en az 1 müsait ürünü bulunan kategoriler görünür
  const visibleCategories = useMemo(() => {
    return categories.filter((c) => items.some((it) => it.category_id === c.id && it.is_available));
  }, [categories, items]);

  const grouped = useMemo(() => {
    return visibleCategories
      .filter((c) => activeCat === 'all' || c.id === activeCat)
      .map((cat) => ({
        cat,
        rows: items.filter((it) => it.category_id === cat.id && it.is_available),
      }));
  }, [visibleCategories, items, activeCat]);

  const categoryNameMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c.name_tr;
    });
    return map;
  }, [categories]);

  const categoryItemCounts = useMemo(() => {
    const counts = {};
    items.forEach((it) => {
      counts[it.category_id] = (counts[it.category_id] || 0) + 1;
    });
    return counts;
  }, [items]);

  const ensureGeneralCategory = async () => {
    const existing = categories.find((c) => c.id === GENERAL_CAT_ID || c.name_tr?.toLowerCase() === 'genel');
    if (existing) return existing.id;

    const maxSort = categories.reduce((m, c) => Math.max(m, Number(c.sort_order) || 0), 0);
    const newGenel = {
      id: GENERAL_CAT_ID,
      name_tr: 'Genel',
      name_en: 'General',
      col1_tr: 'Adet',
      col1_en: 'Each',
      col2_tr: '',
      col2_en: '',
      sort_order: maxSort + 1,
    };
    const { error } = await supabase.from('menu_categories').upsert([newGenel]);
    if (error) throw error;
    return GENERAL_CAT_ID;
  };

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
      return [...prev, { key, itemId: item.id, name, variantLabel: label, unitPrice: unitPrice || 0, askPrice: !!item.ask_price, qty: 1 }];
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

  // Kategori CRUD
  const createCategory = async (e) => {
    e.preventDefault();
    if (!supabase || !creatingCat) return;
    if (!creatingCat.name_tr.trim() || !creatingCat.name_en.trim()) {
      setStatusMsg('TR ve EN kategori adları zorunludur.');
      return;
    }

    setSavingCat(true);
    const payload = {
      id: slugifyCategoryId(creatingCat.name_tr),
      name_tr: creatingCat.name_tr.trim(),
      name_en: creatingCat.name_en.trim(),
      col1_tr: (creatingCat.col1_tr || 'Adet').trim(),
      col1_en: (creatingCat.col1_en || 'Each').trim(),
      col2_tr: (creatingCat.col2_tr || '').trim(),
      col2_en: (creatingCat.col2_en || '').trim(),
      sort_order: Number(creatingCat.sort_order) || categories.length + 1,
    };

    const { error } = await supabase.from('menu_categories').insert([payload]);
    setSavingCat(false);

    if (error) {
      setStatusMsg(error.message);
      return;
    }

    setCreatingCat(null);
    await loadData();
    setStatusMsg(`"${payload.name_tr}" kategorisi eklendi. Canlı sitede görünmesi için içine en az 1 ürün eklemelisiniz.`);
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    if (!supabase || !editingCat) return;
    if (!editingCat.name_tr.trim() || !editingCat.name_en.trim()) {
      setStatusMsg('TR ve EN kategori adları zorunludur.');
      return;
    }

    setSavingCat(true);
    const { error } = await supabase
      .from('menu_categories')
      .update({
        name_tr: editingCat.name_tr.trim(),
        name_en: editingCat.name_en.trim(),
        col1_tr: (editingCat.col1_tr || 'Adet').trim(),
        col1_en: (editingCat.col1_en || 'Each').trim(),
        col2_tr: (editingCat.col2_tr || '').trim(),
        col2_en: (editingCat.col2_en || '').trim(),
        sort_order: Number(editingCat.sort_order) || 1,
      })
      .eq('id', editingCat.id);
    setSavingCat(false);

    if (error) {
      setStatusMsg(error.message);
      return;
    }

    setEditingCat(null);
    await loadData();
    setStatusMsg(`"${editingCat.name_tr}" kategorisi güncellendi.`);
  };

  const requestDeleteCategory = (cat) => {
    if (cat.id === GENERAL_CAT_ID) {
      setStatusMsg('"Genel" kategorisi sistem varsayılanıdır ve silinemez.');
      return;
    }
    const itemCount = categoryItemCounts[cat.id] || 0;
    setPendingCatDelete({ cat, itemCount });
  };

  const executeDeleteCategory = async (cat) => {
    if (!supabase || !cat?.id) return;
    setDeletingCatId(cat.id);

    try {
      const remainingItems = items.filter((it) => it.category_id === cat.id);
      if (remainingItems.length > 0) {
        const generalId = await ensureGeneralCategory();
        const { error: moveErr } = await supabase
          .from('menu_items')
          .update({ category_id: generalId })
          .eq('category_id', cat.id);
        if (moveErr) throw moveErr;
      }

      const { error: delErr } = await supabase.from('menu_categories').delete().eq('id', cat.id);
      if (delErr) throw delErr;

      if (activeCat === cat.id) setActiveCat('all');
      setPendingCatDelete(null);
      setLastItemDeletePrompt(null);
      await loadData();
      setStatusMsg(
        remainingItems.length > 0
          ? `"${cat.name_tr}" silindi; ${remainingItems.length} ürün "Genel" kategorisine taşındı.`
          : `"${cat.name_tr}" kategorisi silindi.`
      );
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setDeletingCatId(null);
    }
  };

  // Ürün CRUD
  const createItem = async (e) => {
    e.preventDefault();
    if (!supabase || !creatingItem) return;
    if (!creatingItem.category_id) {
      setStatusMsg('Lütfen bir kategori seçin.');
      return;
    }
    if (!creatingItem.name_tr.trim() || !creatingItem.name_en.trim()) {
      setStatusMsg('TR ve EN ürün adları zorunludur.');
      return;
    }

    setSavingNewItem(true);
    const payload = {
      category_id: creatingItem.category_id,
      name_tr: creatingItem.name_tr.trim(),
      name_en: creatingItem.name_en.trim(),
      description_tr: creatingItem.description_tr || '',
      description_en: creatingItem.description_en || '',
      allergens_tr: creatingItem.allergens_tr || '',
      allergens_en: creatingItem.allergens_en || '',
      servings_tr: creatingItem.servings_tr || '',
      servings_en: creatingItem.servings_en || '',
      storage_tr: creatingItem.storage_tr || '',
      storage_en: creatingItem.storage_en || '',
      price_single: creatingItem.price_single === '' ? null : Number(creatingItem.price_single),
      price_whole: creatingItem.price_whole === '' ? null : Number(creatingItem.price_whole),
      ask_price: !!creatingItem.ask_price,
      is_available: !!creatingItem.is_available,
      sort_order: Number(creatingItem.sort_order) || items.length + 1,
      image_url: '',
      apply_ju_filter: true,
    };

    const { error } = await supabase.from('menu_items').insert([payload]);
    setSavingNewItem(false);

    if (error) {
      setStatusMsg(error.message);
      return;
    }

    setStatusMsg(`${payload.name_tr} menüye eklendi.`);
    setCreatingItem(null);
    await loadData();
  };

  const saveItemDetails = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    const { error } = await supabase
      .from('menu_items')
      .update({
        category_id: editingItem.category_id,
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
        is_available: !!editingItem.is_available,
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

  const deleteItem = async (item) => {
    if (!supabase || !item?.id) return;
    setDeletingId(item.id);

    const catId = item.category_id;
    const remainingInCat = items.filter((it) => it.category_id === catId && it.id !== item.id);
    const parentCat = categories.find((c) => c.id === catId);

    const { error } = await supabase.from('menu_items').delete().eq('id', item.id);
    setDeletingId(null);
    setConfirmDeleteId(null);

    if (error) {
      setStatusMsg(error.message);
      return;
    }

    setBag((prev) => prev.filter((x) => x.itemId !== item.id));
    if (editingItem?.id === item.id) setEditingItem(null);
    await loadData();

    if (parentCat && parentCat.id !== GENERAL_CAT_ID && remainingInCat.length === 0) {
      setLastItemDeletePrompt({ catId: parentCat.id, catName: parentCat.name_tr });
      setStatusMsg(`${item.name_tr} silindi; "${parentCat.name_tr}" kategorisinde ürün kalmadı.`);
    } else {
      setStatusMsg(`${item.name_tr} menüden silindi.`);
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
    const tabs = [
      ['general', 'Logo & Header'],
      ['content', 'Hero & Hikaye'],
      ['order', 'Sipariş & Notlar'],
      ['footer', 'Footer & İletişim'],
      ['categories', 'Kategoriler'],
      ['menu', 'Menü Ürünleri'],
    ];

    return (
      <div className="min-h-screen bg-[#F7F3EE] text-[#2C2623] font-ui">
        <header className="sticky top-0 z-30 bg-[#F7F3EE]/95 border-b border-[#DFD6CC] px-6 py-4 flex justify-between items-center">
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

        <main className="max-w-4xl mx-auto p-6 space-y-6">
          {statusMsg && (
            <div className="border border-[#7A9E7E] bg-[#FAF7F2] px-4 py-2 text-sm flex justify-between">
              <span>{statusMsg}</span>
              <button onClick={() => setStatusMsg('')}><X className="w-4 h-4" /></button>
            </div>
          )}

          {lastItemDeletePrompt && (
            <div className="border border-[#5E2C27] bg-[#FAF7F2] px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong>&ldquo;{lastItemDeletePrompt.catName}&rdquo;</strong> kategorisindeki son ürünü sildin. Kategoriyi de sileyim mi?
                <span className="block text-xs text-[#2C2623]/65">
                  Hayır dersen kategori kalır ama içinde ürün olmadığı için canlı sitede görünmez.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deletingCatId === lastItemDeletePrompt.catId}
                  onClick={() =>
                    executeDeleteCategory({
                      id: lastItemDeletePrompt.catId,
                      name_tr: lastItemDeletePrompt.catName,
                    })
                  }
                  className="bg-[#5E2C27] text-[#F7F3EE] px-3 py-1.5 text-xs"
                >
                  {deletingCatId === lastItemDeletePrompt.catId ? 'Siliniyor...' : 'Evet, Sil'}
                </button>
                <button
                  type="button"
                  onClick={() => setLastItemDeletePrompt(null)}
                  className="border border-[#DFD6CC] px-3 py-1.5 text-xs"
                >
                  Hayır, Kalsın
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-b border-[#DFD6CC] pb-3">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAdminTab(id)}
                className={`px-3.5 py-1.5 text-xs border transition-colors ${
                  adminTab === id
                    ? 'bg-[#5E2C27] border-[#5E2C27] text-[#F7F3EE]'
                    : 'border-[#DFD6CC] bg-[#FAF7F2] text-[#2C2623] hover:border-[#7A9E7E]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {adminTab === 'general' && (
            <form onSubmit={saveSettings} className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-6">
              <div className="space-y-4">
                <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Logo Yönetimi</h2>
                <div className="flex flex-wrap items-center gap-6">
                  <div className="w-32 h-36 border border-[#DFD6CC] bg-[#F7F3EE] flex items-center justify-center p-2">
                    <img
                      src={safeImageSrc(settings.logo_url, '/logo.jpeg')}
                      alt="Logo Önizleme"
                      className={`max-w-full max-h-full object-contain ${settings.logo_filter_enabled ? 'ju-logo-clean' : ''}`}
                    />
                  </div>
                  <div className="space-y-3 flex-1 min-w-[220px]">
                    <label className="cursor-pointer inline-flex items-center gap-2 bg-[#5E2C27] text-[#F7F3EE] px-4 py-2 text-xs">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingLogo ? 'Yükleniyor...' : 'Yeni Logo Yükle (PNG / WEBP / JPG)'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])}
                      />
                    </label>
                    <Field label="Logo URL" value={settings.logo_url} onChange={(v) => setField('logo_url', v)} />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!!settings.logo_filter_enabled}
                        onChange={(e) => setField('logo_filter_enabled', e.target.checked)}
                      />
                      Logoya krem zemin uyum filtresi (multiply) uygula
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-[#DFD6CC]">
                <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Header Alanları</h2>
                <Field label="Marka Başlığı" value={settings.brand_name} onChange={(v) => setField('brand_name', v)} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Menü (TR)" value={settings.nav_menu_tr} onChange={(v) => setField('nav_menu_tr', v)} />
                  <Field label="Menu (EN)" value={settings.nav_menu_en} onChange={(v) => setField('nav_menu_en', v)} />
                  <Field label="Hikayemiz (TR)" value={settings.nav_story_tr} onChange={(v) => setField('nav_story_tr', v)} />
                  <Field label="Story (EN)" value={settings.nav_story_en} onChange={(v) => setField('nav_story_en', v)} />
                  <Field label="Sipariş (TR)" value={settings.nav_order_tr} onChange={(v) => setField('nav_order_tr', v)} />
                  <Field label="Order (EN)" value={settings.nav_order_en} onChange={(v) => setField('nav_order_en', v)} />
                  <Field label="İletişim (TR)" value={settings.nav_contact_tr} onChange={(v) => setField('nav_contact_tr', v)} />
                  <Field label="Contact (EN)" value={settings.nav_contact_en} onChange={(v) => setField('nav_contact_en', v)} />
                </div>
              </div>
              <button className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-sm inline-flex items-center gap-1.5">
                <Save className="w-4 h-4" /> Kaydet
              </button>
            </form>
          )}

          {adminTab === 'content' && (
            <form onSubmit={saveSettings} className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-6">
              <div className="space-y-4">
                <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Hero Bölümü</h2>
                <Field label="Slogan (TR)" value={settings.tagline_tr} onChange={(v) => setField('tagline_tr', v)} />
                <Field label="Tagline (EN)" value={settings.tagline_en} onChange={(v) => setField('tagline_en', v)} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="1. Buton (TR)" value={settings.hero_cta_menu_tr} onChange={(v) => setField('hero_cta_menu_tr', v)} />
                  <Field label="1st Button (EN)" value={settings.hero_cta_menu_en} onChange={(v) => setField('hero_cta_menu_en', v)} />
                  <Field label="2. Buton (TR)" value={settings.hero_cta_order_tr} onChange={(v) => setField('hero_cta_order_tr', v)} />
                  <Field label="2nd Button (EN)" value={settings.hero_cta_order_en} onChange={(v) => setField('hero_cta_order_en', v)} />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-[#DFD6CC]">
                <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Hikayemiz Bölümü</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Başlık (TR)" value={settings.story_title_tr} onChange={(v) => setField('story_title_tr', v)} />
                  <Field label="Title (EN)" value={settings.story_title_en} onChange={(v) => setField('story_title_en', v)} />
                </div>
                <Field label="Hikaye Metni (TR)" value={settings.story_tr} onChange={(v) => setField('story_tr', v)} textarea rows={3} />
                <Field label="Story Text (EN)" value={settings.story_en} onChange={(v) => setField('story_en', v)} textarea rows={3} />
              </div>
              <button className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-sm inline-flex items-center gap-1.5">
                <Save className="w-4 h-4" /> Kaydet
              </button>
            </form>
          )}

          {adminTab === 'order' && (
            <form onSubmit={saveSettings} className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-5">
              <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Sipariş Kanalları &amp; Mutfak Notları</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Bölüm Başlığı (TR)" value={settings.order_title_tr} onChange={(v) => setField('order_title_tr', v)} />
                <Field label="Section Title (EN)" value={settings.order_title_en} onChange={(v) => setField('order_title_en', v)} />
                <Field label="Alt Açıklama (TR)" value={settings.order_sub_tr} onChange={(v) => setField('order_sub_tr', v)} />
                <Field label="Subtitle (EN)" value={settings.order_sub_en} onChange={(v) => setField('order_sub_en', v)} />
                <Field label="Teslim / Ön Sipariş Notu (TR)" value={settings.delivery_note_tr} onChange={(v) => setField('delivery_note_tr', v)} textarea />
                <Field label="Delivery Note (EN)" value={settings.delivery_note_en} onChange={(v) => setField('delivery_note_en', v)} textarea />
                <Field label="Çapraz Bulaşma Notu (TR)" value={settings.cross_contact_tr} onChange={(v) => setField('cross_contact_tr', v)} textarea />
                <Field label="Cross-Contact Note (EN)" value={settings.cross_contact_en} onChange={(v) => setField('cross_contact_en', v)} textarea />
                <Field label="WhatsApp Numarası (905...)" value={settings.phone} onChange={(v) => setField('phone', v)} />
                <Field label="Instagram URL" value={settings.instagram_url} onChange={(v) => setField('instagram_url', v)} />
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#DFD6CC]">
                {[
                  ['yemeksepeti', 'Yemeksepeti'],
                  ['trendyol', 'Trendyol Yemek'],
                  ['getir', 'Getir Yemek'],
                  ['migros', 'Migros Yemek'],
                ].map(([key, label]) => (
                  <div key={key} className="space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={!!settings[`show_${key}`]}
                        onChange={(e) => setField(`show_${key}`, e.target.checked)}
                      />
                      {label} aktif
                    </label>
                    <input
                      placeholder={`${label} URL`}
                      value={settings[`${key}_url`] || ''}
                      onChange={(e) => setField(`${key}_url`, e.target.value)}
                      className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-1.5 text-sm"
                    />
                  </div>
                ))}
              </div>
              <button className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-sm inline-flex items-center gap-1.5">
                <Save className="w-4 h-4" /> Kaydet
              </button>
            </form>
          )}

          {adminTab === 'footer' && (
            <form onSubmit={saveSettings} className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-5">
              <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Footer &amp; İletişim Alanları</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Adres (TR)" value={settings.address_tr} onChange={(v) => setField('address_tr', v)} />
                <Field label="Address (EN)" value={settings.address_en} onChange={(v) => setField('address_en', v)} />
                <Field label="Saatler (TR)" value={settings.hours_tr} onChange={(v) => setField('hours_tr', v)} />
                <Field label="Hours (EN)" value={settings.hours_en} onChange={(v) => setField('hours_en', v)} />
                <Field label="Instagram Etiketi" value={settings.footer_instagram_label} onChange={(v) => setField('footer_instagram_label', v)} />
                <Field label="Instagram URL" value={settings.instagram_url} onChange={(v) => setField('instagram_url', v)} />
                <Field label="Copyright (TR)" value={settings.footer_copyright_tr} onChange={(v) => setField('footer_copyright_tr', v)} />
                <Field label="Copyright (EN)" value={settings.footer_copyright_en} onChange={(v) => setField('footer_copyright_en', v)} />
              </div>
              <label className="flex items-center gap-2 text-sm pt-2 border-t border-[#DFD6CC]">
                <input
                  type="checkbox"
                  checked={!!settings.show_admin_link_in_footer}
                  onChange={(e) => setField('show_admin_link_in_footer', e.target.checked)}
                />
                Footer’da CMS / Admin bağlantısını göster
              </label>
              <button className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-sm inline-flex items-center gap-1.5">
                <Save className="w-4 h-4" /> Kaydet
              </button>
            </form>
          )}

          {adminTab === 'categories' && (
            <section className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Menü Kategorileri</h2>
                  <p className="text-xs text-[#2C2623]/65 mt-0.5">
                    Canlı sitede görünmek için kategoride en az 1 yayında ürün bulunmalıdır.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatingCat(makeEmptyCategory(categories.length + 1))}
                  className="bg-[#5E2C27] text-[#F7F3EE] px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Yeni Kategori
                </button>
              </div>

              <div className="divide-y divide-[#DFD6CC]">
                {categories.map((cat) => {
                  const count = categoryItemCounts[cat.id] || 0;
                  const availCount = items.filter((it) => it.category_id === cat.id && it.is_available).length;
                  const isGeneral = cat.id === GENERAL_CAT_ID;

                  return (
                    <div key={cat.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="font-body-serif text-sm flex items-center gap-2">
                          <span>{cat.name_tr}</span>
                          <span className="text-xs text-[#2C2623]/55">/ {cat.name_en}</span>
                          {availCount === 0 && (
                            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[#DFD6CC] text-[#2C2623]/60">
                              Canlıda Gizli (Ürün Yok)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#2C2623]/60">
                          Sıra: {cat.sort_order ?? '-'} · Toplam {count} ürün ({availCount} yayında)
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingCat({ ...cat })}
                          className="border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-1.5 text-xs hover:border-[#5E2C27] inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Düzenle
                        </button>
                        {!isGeneral && (
                          <button
                            type="button"
                            onClick={() => requestDeleteCategory(cat)}
                            className="border border-[#DFD6CC] text-[#5E2C27] px-2.5 py-1.5 text-xs hover:border-[#5E2C27] inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Sil
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {adminTab === 'menu' && (
            <section className="border border-[#DFD6CC] bg-[#FAF7F2] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">
                  Menü Ürünleri, Alerjenler, Porsiyon &amp; Fotoğraflar
                </h2>
                <button
                  type="button"
                  onClick={() => setCreatingItem(makeEmptyItem(categories[0]?.id || '', items.length + 1))}
                  className="bg-[#5E2C27] text-[#F7F3EE] px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Yeni Ürün Ekle
                </button>
              </div>
              <div className="divide-y divide-[#DFD6CC]">
                {items.map((item) => (
                  <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      {item.image_url ? (
                        <img
                          src={safeImageSrc(item.image_url, '/logo.jpeg')}
                          alt={item.name_tr}
                          className="w-12 h-12 object-cover border border-[#DFD6CC]"
                        />
                      ) : (
                        <div className="w-12 h-12 border border-dashed border-[#DFD6CC]" />
                      )}
                      <div>
                        <div className="font-body-serif text-sm flex items-center gap-2">
                          <span>{item.name_tr}</span>
                          {!item.is_available && (
                            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[#DFD6CC] text-[#2C2623]/60">
                              Gizli
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#2C2623]/60">
                          {categoryNameMap[item.category_id] ? `${categoryNameMap[item.category_id]} · ` : ''}
                          {item.ask_price ? 'Fiyat sorunuz' : `${item.price_single ?? '-'} TL`}
                          {item.allergens_tr ? ` · ${item.allergens_tr}` : ''}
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
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && uploadItemPhoto(item, e.target.files[0], true)}
                        />
                      </label>
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => deleteItem(item)}
                            className="bg-[#5E2C27] text-[#F7F3EE] px-3 py-1.5 text-xs"
                          >
                            {deletingId === item.id ? 'Siliniyor...' : 'Eminim, Sil'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="border border-[#DFD6CC] px-2.5 py-1.5 text-xs"
                          >
                            Vazgeç
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="border border-[#DFD6CC] text-[#5E2C27] px-2.5 py-1.5 text-xs hover:border-[#5E2C27] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Sil
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>

        {/* Kategori Ekle / Düzenle Modalı */}
        {(creatingCat || editingCat) && (() => {
          const isEdit = !!editingCat;
          const form = editingCat || creatingCat;
          const setForm = (next) => (isEdit ? setEditingCat(next) : setCreatingCat(next));

          return (
            <div
              className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
              onClick={() => {
                setCreatingCat(null);
                setEditingCat(null);
              }}
            >
              <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={isEdit ? saveCategory : createCategory}
                className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-3"
              >
                <div className="flex justify-between items-center border-b border-[#DFD6CC] pb-3">
                  <h3 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">
                    {isEdit ? 'Kategori Düzenle' : 'Yeni Kategori Ekle'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingCat(null);
                      setEditingCat(null);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="Ad (TR)" value={form.name_tr} onChange={(v) => setForm({ ...form, name_tr: v })} />
                  <Field label="Name (EN)" value={form.name_en} onChange={(v) => setForm({ ...form, name_en: v })} />
                  <Field label="1. Sütun (TR)" value={form.col1_tr} onChange={(v) => setForm({ ...form, col1_tr: v })} />
                  <Field label="1st Column (EN)" value={form.col1_en} onChange={(v) => setForm({ ...form, col1_en: v })} />
                  <Field label="2. Sütun (TR)" placeholder="Opsiyonel" value={form.col2_tr} onChange={(v) => setForm({ ...form, col2_tr: v })} />
                  <Field label="2nd Column (EN)" placeholder="Optional" value={form.col2_en} onChange={(v) => setForm({ ...form, col2_en: v })} />
                </div>
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Sıra</label>
                  <input
                    type="number"
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={form.sort_order ?? 1}
                    onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingCat(null);
                      setEditingCat(null);
                    }}
                    className="border border-[#DFD6CC] px-4 py-2 text-xs"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    disabled={savingCat}
                    className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> {savingCat ? 'Kaydediliyor...' : 'Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          );
        })()}

        {/* Kategori Silme Onay Modalı */}
        {pendingCatDelete && (
          <div
            className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setPendingCatDelete(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-4"
            >
              <h3 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Kategori Silme Onayı</h3>
              <p className="text-sm text-[#2C2623]/85">
                <strong>&ldquo;{pendingCatDelete.cat.name_tr}&rdquo;</strong> kategorisini silmek istediğine emin misin?
              </p>
              {pendingCatDelete.itemCount > 0 && (
                <div className="border border-[#5E2C27]/40 bg-[#F7F3EE] p-3 text-xs text-[#5E2C27]">
                  Bu kategoride <strong>{pendingCatDelete.itemCount}</strong> ürün bulunuyor. Silindiğinde bu ürünler{' '}
                  <strong>&ldquo;Genel&rdquo;</strong> kategorisine taşınacaktır.
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingCatDelete(null)}
                  className="border border-[#DFD6CC] px-4 py-2 text-xs"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={deletingCatId === pendingCatDelete.cat.id}
                  onClick={() => executeDeleteCategory(pendingCatDelete.cat)}
                  className="bg-[#5E2C27] text-[#F7F3EE] px-4 py-2 text-xs"
                >
                  {deletingCatId === pendingCatDelete.cat.id ? 'İşleniyor...' : 'Onayla ve Sil'}
                </button>
              </div>
            </div>
          </div>
        )}

        {creatingItem && (
          <div
            className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setCreatingItem(null)}
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={createItem}
              className="w-full max-w-lg bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-3 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-[#DFD6CC] pb-3">
                <h3 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Yeni Menü Ürünü Ekle</h3>
                <button type="button" onClick={() => setCreatingItem(null)}><X className="w-4 h-4" /></button>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#2C2623]/65 mb-1">Kategori</label>
                <select
                  value={creatingItem.category_id}
                  onChange={(e) => setCreatingItem({ ...creatingItem, category_id: e.target.value })}
                  className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_tr}</option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Ad (TR)" value={creatingItem.name_tr} onChange={(v) => setCreatingItem({ ...creatingItem, name_tr: v })} />
                <Field label="Name (EN)" value={creatingItem.name_en} onChange={(v) => setCreatingItem({ ...creatingItem, name_en: v })} />
              </div>
              <Field label="Açıklama (TR)" value={creatingItem.description_tr} onChange={(v) => setCreatingItem({ ...creatingItem, description_tr: v })} textarea />
              <Field label="Description (EN)" value={creatingItem.description_en} onChange={(v) => setCreatingItem({ ...creatingItem, description_en: v })} textarea />
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Alerjenler (TR)" placeholder="Gluten, Süt, Antep fıstığı" value={creatingItem.allergens_tr} onChange={(v) => setCreatingItem({ ...creatingItem, allergens_tr: v })} />
                <Field label="Allergens (EN)" placeholder="Gluten, Dairy, Pistachio" value={creatingItem.allergens_en} onChange={(v) => setCreatingItem({ ...creatingItem, allergens_en: v })} />
                <Field label="Porsiyon Rehberi (TR)" placeholder="Bütün: 8–10 kişilik" value={creatingItem.servings_tr} onChange={(v) => setCreatingItem({ ...creatingItem, servings_tr: v })} />
                <Field label="Servings Guide (EN)" placeholder="Whole: 8–10 servings" value={creatingItem.servings_en} onChange={(v) => setCreatingItem({ ...creatingItem, servings_en: v })} />
                <Field label="Saklama Notu (TR)" value={creatingItem.storage_tr} onChange={(v) => setCreatingItem({ ...creatingItem, storage_tr: v })} />
                <Field label="Storage Note (EN)" value={creatingItem.storage_en} onChange={(v) => setCreatingItem({ ...creatingItem, storage_en: v })} />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Tekil Fiyat (TL)</label>
                  <input
                    type="number"
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={creatingItem.price_single}
                    onChange={(e) => setCreatingItem({ ...creatingItem, price_single: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1 text-[#2C2623]/70">Bütün Fiyat (TL)</label>
                  <input
                    type="number"
                    className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                    value={creatingItem.price_whole}
                    onChange={(e) => setCreatingItem({ ...creatingItem, price_whole: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!creatingItem.ask_price}
                    onChange={(e) => setCreatingItem({ ...creatingItem, ask_price: e.target.checked })}
                  />
                  “Fiyat sorunuz” olarak göster
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!creatingItem.is_available}
                    onChange={(e) => setCreatingItem({ ...creatingItem, is_available: e.target.checked })}
                  />
                  Menüde yayında
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreatingItem(null)} className="border border-[#DFD6CC] px-4 py-2 text-xs">İptal</button>
                <button type="submit" disabled={savingNewItem} className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-xs inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> {savingNewItem ? 'Ekleniyor...' : 'Menüye Ekle'}
                </button>
              </div>
            </form>
          </div>
        )}

        {editingItem && (
          <div
            className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setEditingItem(null)}
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveItemDetails}
              className="w-full max-w-lg bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-3 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-[#DFD6CC] pb-3">
                <h3 className="font-display-caps tracking-widest text-sm text-[#5E2C27]">Ürün Düzenle</h3>
                <button type="button" onClick={() => setEditingItem(null)}><X className="w-4 h-4" /></button>
              </div>
              {editingItem.image_url && (
                <div className="flex items-center justify-between border border-[#DFD6CC] bg-[#F7F3EE] p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={safeImageSrc(editingItem.image_url, '/logo.jpeg')}
                      alt={editingItem.name_tr}
                      className="w-12 h-12 object-cover border border-[#DFD6CC]"
                    />
                    <span className="text-xs text-[#2C2623]/75">Mevcut fotoğraf aktif</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItemPhoto(editingItem)}
                    className="border border-[#5E2C27] text-[#5E2C27] px-3 py-1.5 text-xs hover:bg-[#5E2C27] hover:text-[#F7F3EE]"
                  >
                    Fotoğrafı Kaldır
                  </button>
                </div>
              )}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#2C2623]/65 mb-1">Kategori</label>
                <select
                  value={editingItem.category_id || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, category_id: e.target.value })}
                  className="w-full border border-[#DFD6CC] bg-[#F7F3EE] px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_tr}</option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Ad (TR)" value={editingItem.name_tr} onChange={(v) => setEditingItem({ ...editingItem, name_tr: v })} />
                <Field label="Name (EN)" value={editingItem.name_en} onChange={(v) => setEditingItem({ ...editingItem, name_en: v })} />
              </div>
              <Field label="Açıklama (TR)" value={editingItem.description_tr} onChange={(v) => setEditingItem({ ...editingItem, description_tr: v })} textarea />
              <Field label="Description (EN)" value={editingItem.description_en} onChange={(v) => setEditingItem({ ...editingItem, description_en: v })} textarea />
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Alerjenler (TR)" placeholder="Gluten, Süt, Antep fıstığı" value={editingItem.allergens_tr} onChange={(v) => setEditingItem({ ...editingItem, allergens_tr: v })} />
                <Field label="Allergens (EN)" placeholder="Gluten, Dairy, Pistachio" value={editingItem.allergens_en} onChange={(v) => setEditingItem({ ...editingItem, allergens_en: v })} />
                <Field label="Porsiyon Rehberi (TR)" placeholder="Bütün: 8–10 kişilik" value={editingItem.servings_tr} onChange={(v) => setEditingItem({ ...editingItem, servings_tr: v })} />
                <Field label="Servings Guide (EN)" placeholder="Whole: 8–10 servings" value={editingItem.servings_en} onChange={(v) => setEditingItem({ ...editingItem, servings_en: v })} />
                <Field label="Saklama Notu (TR)" value={editingItem.storage_tr} onChange={(v) => setEditingItem({ ...editingItem, storage_tr: v })} />
                <Field label="Storage Note (EN)" value={editingItem.storage_en} onChange={(v) => setEditingItem({ ...editingItem, storage_en: v })} />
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
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!editingItem.ask_price}
                    onChange={(e) => setEditingItem({ ...editingItem, ask_price: e.target.checked })}
                  />
                  “Fiyat sorunuz” olarak göster
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!editingItem.is_available}
                    onChange={(e) => setEditingItem({ ...editingItem, is_available: e.target.checked })}
                  />
                  Menüde yayında
                </label>
              </div>
              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(editingItem.id);
                    setEditingItem(null);
                  }}
                  className="text-xs text-[#5E2C27] underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Ürünü Sil
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditingItem(null)} className="border border-[#DFD6CC] px-4 py-2 text-xs">İptal</button>
                  <button type="submit" className="bg-[#5E2C27] text-[#F7F3EE] px-5 py-2 text-xs inline-flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" /> Kaydet
                  </button>
                </div>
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
            <a href="#menu">{lang === 'tr' ? settings.nav_menu_tr : settings.nav_menu_en}</a>
            <a href="#story">{lang === 'tr' ? settings.nav_story_tr : settings.nav_story_en}</a>
            <a href="#order">{lang === 'tr' ? settings.nav_order_tr : settings.nav_order_en}</a>
            <a href="#contact">{lang === 'tr' ? settings.nav_contact_tr : settings.nav_contact_en}</a>
          </nav>
          <div className="flex items-center gap-2">
            {bagCount > 0 && (
              <button
                type="button"
                onClick={() => setBagOpen(true)}
                className="border border-[#5E2C27] text-[#5E2C27] px-2.5 py-1 text-xs font-ui inline-flex items-center gap-1"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> {bagCount}
              </button>
            )}
            <div className="flex border border-[#DFD6CC] text-xs font-ui">
              <button onClick={() => setLang('tr')} className={`px-2.5 py-1 ${lang === 'tr' ? 'bg-[#5E2C27] text-[#F7F3EE]' : ''}`}>TR</button>
              <button onClick={() => setLang('en')} className={`px-2.5 py-1 ${lang === 'en' ? 'bg-[#5E2C27] text-[#F7F3EE]' : ''}`}>EN</button>
            </div>
          </div>
        </div>
      </header>

      <section id="top" className="max-w-3xl mx-auto px-6 py-20 text-center space-y-6">
        <div className="mx-auto w-56 h-64 flex items-center justify-center">
          <img
            src={safeImageSrc(settings.logo_url, '/logo.jpeg')}
            alt={settings.brand_name}
            onError={(e) => { e.currentTarget.src = '/logo.jpeg'; }}
            className={`w-full h-full object-contain ${settings.logo_filter_enabled ? 'ju-logo-clean' : ''}`}
          />
        </div>
        <p className="font-body-serif italic text-lg text-[#2C2623]/85">
          {lang === 'tr' ? settings.tagline_tr : settings.tagline_en}
        </p>
        <div className="flex justify-center gap-4 text-xs font-ui uppercase tracking-widest">
          <a href="#menu" className="bg-[#5E2C27] text-[#F7F3EE] px-6 py-3">
            {lang === 'tr' ? settings.hero_cta_menu_tr : settings.hero_cta_menu_en}
          </a>
          <button
            type="button"
            onClick={() => setOrderModalItem(false)}
            className="border border-[#7A9E7E] text-[#5E2C27] px-6 py-3 inline-flex items-center gap-2 hover:bg-[#FAF7F2]"
          >
            <ShoppingBag className="w-4 h-4" />
            {lang === 'tr' ? settings.hero_cta_order_tr : settings.hero_cta_order_en}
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
          {visibleCategories.map((c) => (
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
                      <img
                        src={safeImageSrc(it.image_url, '/logo.jpeg')}
                        alt={it.name_tr}
                        className="w-12 h-12 object-cover rounded-sm border border-[#DFD6CC]"
                      />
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

        <p className="text-center text-xs font-ui text-[#2C2623]/60 border-t border-[#DFD6CC] pt-6">
          {lang === 'tr' ? settings.cross_contact_tr : settings.cross_contact_en}
        </p>
      </section>

      <section id="story" className="max-w-2xl mx-auto px-6 py-16 text-center space-y-4 border-t border-[#DFD6CC]">
        <h2 className="font-display-caps tracking-[0.2em] text-sm text-[#5E2C27]">
          {lang === 'tr' ? settings.story_title_tr : settings.story_title_en}
        </h2>
        <p className="font-body-serif leading-relaxed text-[#2C2623]/90">
          {lang === 'tr' ? settings.story_tr : settings.story_en}
        </p>
      </section>

      <section id="order" className="max-w-4xl mx-auto px-6 py-16 border-t border-[#DFD6CC] space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <h2 className="font-display-caps tracking-[0.2em] text-sm text-[#5E2C27]">
            {lang === 'tr' ? settings.order_title_tr : settings.order_title_en}
          </h2>
          <p className="font-body-serif text-sm text-[#2C2623]/75">
            {lang === 'tr' ? settings.order_sub_tr : settings.order_sub_en}
          </p>
          <p className="text-xs font-ui text-[#7A9E7E]">
            {lang === 'tr' ? settings.delivery_note_tr : settings.delivery_note_en}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {platforms.map((p) => (
            <a
              key={p.key}
              href={safeExternalUrl(p.url)}
              target="_blank"
              rel="noopener noreferrer"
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
        <div>
          {lang === 'tr' ? settings.address_tr : settings.address_en} · {lang === 'tr' ? settings.hours_tr : settings.hours_en}
        </div>
        <div className="flex justify-center items-center gap-4">
          {instagramHref && (
            <a href={instagramHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#5E2C27]">
              <Instagram className="w-4 h-4" /> {settings.footer_instagram_label || '@jucakenbake'}
            </a>
          )}
          <span className="text-[#2C2623]/50">
            {lang === 'tr' ? settings.footer_copyright_tr : settings.footer_copyright_en}
          </span>
          {settings.show_admin_link_in_footer && (
            <button onClick={() => navigate('/admin')} className="text-[#2C2623]/50 hover:text-[#5E2C27]">
              CMS
            </button>
          )}
        </div>
      </footer>

      {selectedItem && (() => {
        const { item, cat } = selectedItem;
        const itemName = lang === 'tr' ? item.name_tr : item.name_en;
        const itemDesc = lang === 'tr' ? item.description_tr : item.description_en;
        const allergens = lang === 'tr' ? item.allergens_tr : item.allergens_en;
        const servings = lang === 'tr' ? item.servings_tr : item.servings_en;
        const storage = lang === 'tr' ? item.storage_tr : item.storage_en;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#2C2623]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setSelectedItem(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD6CC] overflow-hidden shadow-xl max-h-[92vh] overflow-y-auto"
            >
              {item.image_url && (
                <div className="w-full h-60 bg-[#F7F3EE] overflow-hidden border-b border-[#DFD6CC]">
                  <img src={safeImageSrc(item.image_url, '/logo.jpeg')} alt={itemName} className="w-full h-full object-cover" />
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
                  <button type="button" onClick={() => setSelectedItem(null)} className="p-1 text-[#2C2623]/60 hover:text-[#5E2C27]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {itemDesc && <p className="font-body-serif text-sm leading-relaxed text-[#2C2623]/85">{itemDesc}</p>}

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

                {(allergens || servings || storage) && (
                  <div className="space-y-1.5 text-xs font-ui text-[#2C2623]/75">
                    {servings && <div><strong className="text-[#5E2C27]">{lang === 'tr' ? 'Porsiyon: ' : 'Servings: '}</strong>{servings}</div>}
                    {allergens && <div><strong className="text-[#5E2C27]">{lang === 'tr' ? 'Alerjenler: ' : 'Allergens: '}</strong>{allergens}</div>}
                    {storage && <div><strong className="text-[#5E2C27]">{lang === 'tr' ? 'Saklama: ' : 'Storage: '}</strong>{storage}</div>}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      addToBag(item, cat, 'single');
                      setSelectedItem(null);
                    }}
                    className="border border-[#7A9E7E] text-[#5E2C27] py-2.5 text-xs font-ui uppercase tracking-wider"
                  >
                    + {lang === 'tr' ? cat.col1_tr || 'Ekle' : cat.col1_en || 'Add'}
                  </button>
                  {cat.col2_tr && item.price_whole ? (
                    <button
                      type="button"
                      onClick={() => {
                        addToBag(item, cat, 'whole');
                        setSelectedItem(null);
                      }}
                      className="border border-[#7A9E7E] text-[#5E2C27] py-2.5 text-xs font-ui uppercase tracking-wider"
                    >
                      + {lang === 'tr' ? cat.col2_tr : cat.col2_en}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(null);
                        setOrderModalItem(item);
                      }}
                      className="bg-[#5E2C27] text-[#F7F3EE] py-2.5 text-xs font-ui uppercase tracking-wider"
                    >
                      {lang === 'tr' ? settings.hero_cta_order_tr : settings.hero_cta_order_en}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {bagOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C2623]/40 flex justify-end" onClick={() => setBagOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#FAF7F2] h-full p-6 flex flex-col justify-between overflow-y-auto border-l border-[#DFD6CC]">
            <div className="space-y-5">
              <div className="flex justify-between items-center border-b border-[#DFD6CC] pb-3">
                <h3 className="font-editorial text-2xl text-[#5E2C27]">
                  {lang === 'tr' ? 'Sipariş Taslağı' : 'Order Draft'}
                </h3>
                <button type="button" onClick={() => setBagOpen(false)}><X className="w-5 h-5" /></button>
              </div>

              {bag.length === 0 ? (
                <p className="text-sm font-body-serif text-[#2C2623]/70">
                  {lang === 'tr' ? 'Menüden herhangi bir ürüne tıklayıp taslağa ekleyebilirsiniz.' : 'Tap any menu item to add it to your draft.'}
                </p>
              ) : (
                <div className="divide-y divide-[#DFD6CC]">
                  {bag.map((x) => (
                    <div key={x.key} className="py-3 flex justify-between items-center gap-3 text-sm font-ui">
                      <div>
                        <div className="font-body-serif">{x.name}</div>
                        <div className="text-xs text-[#2C2623]/60">
                          {x.variantLabel} · {x.askPrice ? (lang === 'tr' ? 'Fiyat sorunuz' : 'Ask') : `${x.unitPrice} TL`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => updateBagQty(x.key, -1)} className="border border-[#DFD6CC] p-1"><Minus className="w-3 h-3" /></button>
                        <span>{x.qty}</span>
                        <button type="button" onClick={() => updateBagQty(x.key, 1)} className="border border-[#DFD6CC] p-1"><Plus className="w-3 h-3" /></button>
                        <button type="button" onClick={() => updateBagQty(x.key, -x.qty)} className="text-[#2C2623]/50 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-[#DFD6CC]">
                <div className="grid grid-cols-2 gap-2">
                  <Field label={lang === 'tr' ? 'Tarih' : 'Date'} placeholder="30 Aralık" value={customDate} onChange={setCustomDate} />
                  <Field label={lang === 'tr' ? 'Kişi Sayısı' : 'Guests'} placeholder="8–10" value={guestCount} onChange={setGuestCount} />
                </div>
                <div className="flex gap-2 text-xs font-ui">
                  <button
                    type="button"
                    onClick={() => setFulfillment('pickup')}
                    className={`flex-1 py-2 border ${fulfillment === 'pickup' ? 'border-[#5E2C27] bg-[#5E2C27] text-[#F7F3EE]' : 'border-[#DFD6CC]'}`}
                  >
                    {lang === 'tr' ? 'Dükkan / Gel-Al' : 'Pick-up'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('courier')}
                    className={`flex-1 py-2 border ${fulfillment === 'courier' ? 'border-[#5E2C27] bg-[#5E2C27] text-[#F7F3EE]' : 'border-[#DFD6CC]'}`}
                  >
                    {lang === 'tr' ? 'Kurye' : 'Courier'}
                  </button>
                </div>
                <Field label={lang === 'tr' ? 'Özel Not' : 'Note'} placeholder={lang === 'tr' ? 'Mum, hediye notu...' : 'Candle, gift note...'} value={customerNote} onChange={setCustomerNote} textarea />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#DFD6CC]">
              {bagTotal > 0 && (
                <div className="flex justify-between text-sm font-ui">
                  <span className="text-[#2C2623]/70">{lang === 'tr' ? 'Tahmini Ara Toplam' : 'Est. Subtotal'}</span>
                  <span className="font-medium tabular-nums">{bagTotal} TL</span>
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyDraft}
                  className="border border-[#7A9E7E] text-[#5E2C27] px-3 py-3 text-xs font-ui inline-flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? (lang === 'tr' ? 'Kopyalandı' : 'Copied') : (lang === 'tr' ? 'Kopyala' : 'Copy')}
                </button>
                {buildWhatsAppUrl(null) && (
                  <a
                    href={buildWhatsAppUrl(null)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-[#5E2C27] text-[#F7F3EE] py-3 text-xs font-ui uppercase tracking-widest flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {lang === 'tr' ? 'WhatsApp’a Gönder' : 'Send on WhatsApp'}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {orderModalItem !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#2C2623]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOrderModalItem(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD6CC] p-6 space-y-5 shadow-xl">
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
              <button type="button" onClick={() => setOrderModalItem(null)} className="p-1 text-[#2C2623]/60 hover:text-[#5E2C27]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {platforms.map((p) => (
                <a
                  key={p.key}
                  href={safeExternalUrl(p.url)}
                  target="_blank"
                  rel="noopener noreferrer"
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
              <button
                type="button"
                onClick={() => {
                  setOrderModalItem(null);
                  setBagOpen(true);
                }}
                className="text-[#5E2C27] underline"
              >
                {lang === 'tr' ? `Taslağı Düzenle (${bagCount})` : `Edit Draft (${bagCount})`}
              </button>
              <a href="#order" onClick={() => setOrderModalItem(null)} className="inline-flex items-center gap-1 text-[#5E2C27] underline">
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
