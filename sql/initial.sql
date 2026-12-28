-- 1. Site Ayarları
create table if not exists public.site_settings (
  id int primary key default 1,
  brand_name text not null default 'Ju Cake & Bake',
  tagline_tr text not null default 'Ankara’da sade, sıcak ve mimari dokunuşlu butik pastane.',
  tagline_en text not null default 'Minimal, architectural boutique patisserie in Ankara.',
  story_tr text not null default 'İç mimarlık geçmişinden pasta şefliği eğitimine uzanan yolculuğumuzda, yaklaşık 5 yıl evden özel siparişler hazırladıktan sonra Ankara’daki dükkanımızı açtık.',
  story_en text not null default 'Transitioning from interior architecture to pastry training, we spent roughly 5 years crafting custom bakes from home before opening our Ankara shop.',
  vision_tr text not null default 'Her dilimde sakinlik, dengeli reçeteler ve zamansız sunum.',
  vision_en text not null default 'Calm elegance, balanced recipes, and timeless presentation in every slice.',
  address_tr text not null default 'Ankara, Türkiye (Adres CMS’ten güncellenecek)',
  address_en text not null default 'Ankara, Türkiye (Address editable in CMS)',
  hours_tr text not null default 'Salı – Pazar: 10:00 – 20:00',
  hours_en text not null default 'Tue – Sun: 10:00 – 20:00',
  phone text not null default '+90 500 000 00 00',
  whatsapp_message_tr text not null default 'Merhaba, Ju Cake & Bake’ten sipariş vermek istiyorum.',
  whatsapp_message_en text not null default 'Hello, I would like to place an order from Ju Cake & Bake.',
  instagram_url text not null default 'https://www.instagram.com/jucakenbake',
  yemeksepeti_url text not null default '',
  trendyol_url text not null default '',
  getir_url text not null default '',
  migros_url text not null default '',
  show_yemeksepeti boolean not null default false,
  show_trendyol boolean not null default false,
  show_getir boolean not null default false,
  show_migros boolean not null default false,
  show_admin_link_in_footer boolean not null default true,
  logo_url text not null default '/logo.jpeg',
  logo_filter_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 2. Menü Kategorileri
create table if not exists public.menu_categories (
  id text primary key,
  name_tr text not null,
  name_en text not null,
  col1_tr text not null default 'Adet',
  col1_en text not null default 'Each',
  col2_tr text not null default '',
  col2_en text not null default '',
  sort_order int not null default 0
);

-- 3. Menü Ürünleri
create table if not exists public.menu_items (
  id text primary key,
  category_id text not null references public.menu_categories(id) on delete cascade,
  name_tr text not null,
  name_en text not null,
  description_tr text not null default '',
  description_en text not null default '',
  price_single int,
  price_whole int,
  ask_price boolean not null default false,
  image_url text not null default '',
  apply_ju_filter boolean not null default true,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order int not null default 0
);

-- Tohum Kategoriler
insert into public.menu_categories (id, name_tr, name_en, col1_tr, col1_en, col2_tr, col2_en, sort_order) values
  ('sandvicler', 'TUZLULAR — Sandviçler', 'SAVORIES — Sandwiches', 'Adet', 'Each', '', '', 1),
  ('pogacalar', 'TUZLULAR — Poğaçalar', 'SAVORIES — Pastries & Muffins', 'Adet', 'Each', '', '', 2),
  ('tatlilar', 'TATLILAR', 'DESSERTS & CAKES', 'Dilim', 'Slice', 'Bütün', 'Whole', 3),
  ('tartlar', 'TARTLAR', 'TARTS', '10 cm', '10 cm', 'Bütün (28 cm)', 'Whole (28 cm)', 4),
  ('cheesecakeler', 'CHEESECAKELER', 'CHEESECAKES', 'Dilim', 'Slice', 'Bütün', 'Whole', 5),
  ('tiramisu', 'TİRAMİSU', 'TIRAMISU', 'Porsiyon', 'Portion', 'Bütün', 'Whole', 6),
  ('kurabiyeler', 'KURABİYELER', 'COOKIES', 'Adet', 'Each', '', '', 7)
on conflict (id) do nothing;

-- Tohum Ürünler
insert into public.menu_items (id, category_id, name_tr, name_en, price_single, price_whole, ask_price, sort_order) values
  ('s1', 'sandvicler', 'Kuru Domatesli Sandviç', 'Sun-Dried Tomato Sandwich', 270, null, false, 1),
  ('s2', 'sandvicler', 'Avokadolu Sandviç', 'Avocado Sandwich', 300, null, false, 2),
  ('p1', 'pogacalar', 'Dereotlu Mısır Unlu Muffin', 'Dill & Cornmeal Muffin', 85, null, false, 1),
  ('p2', 'pogacalar', 'Lor Peynirli Tereyağlı Poğaça', 'Curd Cheese Butter Poğaça', 120, null, false, 2),
  ('p3', 'pogacalar', 'Mayasız Poğaça', 'Baking-Powder Poğaça', 75, null, false, 3),
  ('p4', 'pogacalar', 'Ispanaklı Tulum Peynirli Muffin', 'Spinach & Tulum Cheese Muffin', 85, null, false, 4),
  ('t1', 'tatlilar', 'Cevizli Tarçınlı Kek', 'Walnut & Cinnamon Cake', 290, 2900, false, 1),
  ('t2', 'tatlilar', 'Limonlu Kek', 'Lemon Cake', 250, 2500, false, 2),
  ('t3', 'tatlilar', 'Banana Bread', 'Banana Bread', 300, 3000, false, 3),
  ('t4', 'tatlilar', 'Nemli Kakaolu Kek', 'Moist Cocoa Cake', 180, 1800, false, 4),
  ('t5', 'tatlilar', 'Brownie', 'Brownie', 200, 1600, false, 5),
  ('tr1', 'tartlar', 'Antep Fıstık Kremalı Tart', 'Pistachio Cream Tart', 1200, 2400, false, 1),
  ('tr2', 'tartlar', 'Badem Kremalı Tart', 'Almond Cream Tart', 800, 1600, false, 2),
  ('tr3', 'tartlar', 'Tuzlu Karamelli Çikolatalı Tart', 'Salted Caramel Chocolate Tart', 950, 1900, false, 3),
  ('tr4', 'tartlar', 'Limon Kremalı Tart', 'Lemon Cream Tart', 950, 1900, false, 4),
  ('c1', 'cheesecakeler', 'Frambuazlı Cheesecake', 'Raspberry Cheesecake', 375, 3000, false, 1),
  ('c2', 'cheesecakeler', 'Balkabaklı Cheesecake', 'Pumpkin Cheesecake', 400, 3200, false, 2),
  ('c3', 'cheesecakeler', 'San Sebastian Cheesecake', 'San Sebastian Cheesecake', 450, 3600, false, 3),
  ('tm1', 'tiramisu', 'Klasik Tiramisu', 'Classic Tiramisu', 460, 1850, false, 1),
  ('tm2', 'tiramisu', 'Crunch Tiramisu', 'Crunch Tiramisu', 480, 2000, false, 2),
  ('tm3', 'tiramisu', 'Antep Fıstıklı Tiramisu', 'Pistachio Tiramisu', 550, 2400, false, 3),
  ('k1', 'kurabiyeler', 'Tarçınlı Kurabiye', 'Cinnamon Cookie', null, null, true, 1),
  ('k2', 'kurabiyeler', 'Biscotti Kurabiye', 'Biscotti Cookie', null, null, true, 2),
  ('k3', 'kurabiyeler', 'Parça Çikolatalı Kurabiye', 'Chocolate Chip Cookie', null, null, true, 3),
  ('k4', 'kurabiyeler', 'Antep Fıstıklı Kurabiye', 'Pistachio Cookie', null, null, true, 4),
  ('k5', 'kurabiyeler', 'Brownie Kurabiye', 'Brownie Cookie', null, null, true, 5)
on conflict (id) do nothing;

-- RLS: Herkes okuyabilsin, sadece giriş yapmış admin yazabilsin
alter table public.site_settings enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;

create policy "public read settings" on public.site_settings for select using (true);
create policy "auth write settings" on public.site_settings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "public read categories" on public.menu_categories for select using (true);
create policy "auth write categories" on public.menu_categories for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "public read items" on public.menu_items for select using (true);
create policy "auth write items" on public.menu_items for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Storage (menu_photos): Herkes görebilsin, giriş yapmış admin yükleyebilsin
create policy "public read menu_photos" on storage.objects
  for select using (bucket_id = 'menu_photos');

create policy "auth upload menu_photos" on storage.objects
  for insert with check (bucket_id = 'menu_photos' and auth.role() = 'authenticated');

create policy "auth update menu_photos" on storage.objects
  for update using (bucket_id = 'menu_photos' and auth.role() = 'authenticated');
