# RiideV Wire

Portal berita pasar global: **Crypto, Saham, Trading, Forex**. Diterbitkan oleh **riideV**.

- Live (Vercel): <https://riidev-news.vercel.app>
- Mirror GitHub Pages: <https://riidev12.github.io/riidev-news/>

## Fitur

- Kunci akses (gate) sebelum masuk portal. Kunci default: `RIIDEV-WIRE-2026`
- Ticker harga pasar langsung: crypto (CoinGecko) dan forex (ExchangeRate-API)
- Berita global otomatis dari CoinDesk, Cointelegraph, Yahoo Finance, Investing.com, MarketWatch, CNBC, FXStreet
- Berita Indonesia dari CNBC Indonesia, ANTARA, Katadata, dan Tempo Bisnis
- Filter kategori (Indonesia / Crypto / Saham / Trading / Forex) dan pencarian berita
- Halaman detail berita (ringkasan singkat + tautan ke sumber asli)
- Mode gelap/terang (dark/light) yang tersimpan di perangkat
- Fokus berita populer: maksimal 24 berita terbaru, ringkasan singkat
- Cache berita 4 menit agar respons cepat, tetap tampil saat jaringan lambat
- Desain dark modern, responsif untuk HP dan desktop

## Struktur

```text
.
├── index.html    # Halaman utama + layar kunci
├── detail.html   # Halaman detail berita
├── styles.css    # Tampilan (dark + light)
├── app.js        # Logika: gate, ticker, tema, feed berita
├── detail.js     # Logika halaman detail
├── vercel.json   # Konfigurasi Vercel (cache + security headers)
└── README.md
```

## Catatan keamanan

Kunci akses bersifat *client-side* (di dalam `app.js`). Ini hanya menyaring pengunjung biasa, bukan keamanan penuh. Untuk perlindungan sungguhan, gunakan serverless function + environment variable.

## Kontak

- GitHub: <https://github.com/riideV12>
- WhatsApp: <https://wa.me/6285393087071>
