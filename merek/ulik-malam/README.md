# Paket merek Ulik Malam

Salinan beku dari sistem desain Ulik Malam (`https://claude.ai/artifact/Wzc74inS8u33Kv3hJMNnJf`). Sistem desain adalah sumber utama; folder ini adalah salinan yang dipakai produksi di semua device. Versi salinan dicatat di `VERSION`. Merek Ulik Silam ada di `merek/ulik-silam/`; token, huruf, dan logo kedua akun tidak dicampur.

| Isi | Keterangan |
| --- | --- |
| `tokens.json` | Token warna (tema Pekat dan Kabut), huruf, spasi, zona aman, radius, efek (`pendar-mata`, `redup-jejak`, `tepi-gelap`, `derau`) |
| `font/` | IM Fell English (400, 400 italic), Oswald (500, 600), dan Archivo (500, 700, 700 italic, 800), woff2 subset Latin, lisensi OFL |
| `identitas.json` | Teks identitas: tagline, filosofi, suara, jenis cerita, batas seram, aturan seri, aturan logo, aturan tetap, status sinkron |
| `logo/nyala-pucat-tulang.svg` | Tanda Nyala Pucat untuk latar gelap dan video (di sistem desain: `ulik-malam-mark-tulang.svg`) |
| `logo/nyala-pucat-pekat.svg` | Tanda dengan api gelap untuk latar terang (`ulik-malam-mark-pekat.svg`) |
| `logo/wordmark-tulang.svg` | Wordmark untuk latar gelap (`ulik-malam-wordmark-tulang.svg`) |
| `logo/wordmark-pekat.svg` | Wordmark untuk latar terang (`ulik-malam-wordmark-pekat.svg`) |
| `logo/avatar.svg` | Foto profil 1080 × 1080, aman dipotong lingkaran (`ulik-malam-avatar.svg`) |

## Aturan

- Jangan mengubah file di sini secara langsung. Ubah sistem desain dulu, lalu sinkronkan dan naikkan `VERSION` (juga `sistemDesain` di `identitas.json`).
- Wordmark tidak pernah diketik ulang dengan font.
- Logo tidak tampil di sampul; hanya di kartu Jejak dan Bersambung dan sebagai foto profil.
- Setiap proyek mencatat versi merek yang dipakainya, supaya video lama bisa dirender ulang dengan tampilan aslinya.
