# RiideV Wire

Portal berita pasar global: **Crypto, Saham, Trading, Forex**. Diterbitkan oleh **riideV**.

- Live (Vercel): <https://riidev-news.vercel.app>
- Mirror GitHub Pages: <https://riidev12.github.io/riidev-news/>

## Fitur

- Kunci akses (gate) sebelum masuk portal. Kunci default: `RIIDEV-WIRE-2026`
- Ticker harga pasar langsung: crypto (CoinGecko) dan forex (ExchangeRate-API)
- Berita global otomatis dari CoinDesk, Cointelegraph, Yahoo Finance, Investing.com, MarketWatch, CNBC, FXStreet
- Filter kategori (Crypto / Saham / Trading / Forex) dan pencarian berita
- Cache berita 4 menit agar respons cepat, tetap tampil saat jaringan lambat
- Desain dark modern, responsif untuk HP dan desktop

## Struktur

```text
.
├── index.html    # Halaman utama + layar kunci
├── styles.css    # Tampilan
├── app.js        # Logika: gate, ticker, feed berita
├── vercel.json   # Konfigurasi Vercel (cache + security headers)
└── README.md
```

## Catatan keamanan

Kunci akses bersifat *client-side* (di dalam `app.js`). Ini hanya menyaring pengunjung biasa, bukan keamanan penuh. Untuk perlindungan sungguhan, gunakan serverless function + environment variable.

## Kontak

- GitHub: <https://github.com/riideV12>
- WhatsApp: <https://wa.me/6285393087071>
