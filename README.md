# Ju Cake & Bake — Web Uygulaması ve CMS

Ankara merkezli butik pastane **Ju Cake & Bake** için geliştirilmiş iki dilli (TR/EN) vitrin uygulaması, sipariş taslağı akışı ve `/admin` yönetim paneli (CMS).

## Bağlantılar

* **Repo (GitHub):** https://github.com/cumhury/JuCakeNBake
* **Canlı Yayın (Vercel):** https://jucakenbake.vercel.app
* **Veritabanı ve Dosyalar (Supabase):** https://ratwkivsginbgncypfer.supabase.co

## Teknoloji Yığını

* **Frontend:** React, Vite, Tailwind CSS, `lucide-react`
* **Veritabanı ve Kimlik Doğrulama:** Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth
* **Dosya Depolama:** Supabase Storage (`menu_photos` bucket — logo ve ürün görselleri)
* **İstemci Yardımcıları:** Görsel filtreleme/sıkıştırma (`src/lib/juFilter.js`), dosya ve URL doğrulama (`src/lib/security.js`)
* **Yayın ve CDN:** Vercel (`vercel.json` üzerinden SPA `rewrites`, güvenlik başlıkları ve `/index.html` önbellek politikası)

## Proje Yapısı

```text
├── src/
│   ├── App.jsx            # Vitrin, TR/EN geçişi, sipariş taslağı ve /admin CMS
│   └── lib/
│       ├── supabase.js    # Supabase istemci kurulumu
│       ├── juFilter.js    # Görsel filtre ve sıkıştırma
│       └── security.js    # Yükleme, dış link ve görsel URL doğrulama
└── vercel.json            # Rewrite, security headers ve cache-control
