# Ulik Silam

Repo kerja akun **Ulik Silam** (TikTok, YouTube Shorts, Instagram) dan akun saudaranya **Ulik Malam** (TikTok, YouTube Shorts): skill Claude, paket merek, pustaka aset, dan proyek produksi video serta carousel.

> Masa lalu, dari matamu.

## Isi repo

| Folder / file | Isi |
| --- | --- |
| `CLAUDE.md` | Aturan kerja yang dibaca Claude Code di setiap sesi |
| `STATUS.md` | Papan produksi: tahap dan status setiap proyek, dikelompokkan per akun |
| `.claude/skills/` | Skill kedua akun (konsep per genre, konsep Ulik Malam, produksi, carousel) |
| `merek/<akun>/` | Salinan beku sistem desain per akun (`ulik-silam`, `ulik-malam`): token, font, logo, templat |
| `pustaka/` | Kartu aset yang bisa dipakai ulang (tanpa file berat) |
| `proyek/<slug>/` | Satu folder per video atau carousel |
| `seri/<slug-seri>/` | Rencana seri Ulik Malam (`SERI.md`, `seri.yaml`) |

## Dua akun

Satu repo dan satu pipeline untuk dua akun:

| | Ulik Silam | Ulik Malam |
| --- | --- | --- |
| Isi | Sejarah, mitos, legenda, dan rekaan sejarah Nusantara | Cerita seram Nusantara dalam bentuk seri (legenda, urban legend, kisah nyata, rekaan) |
| Skill konsep | `pov-sejarah`, `pov-mitos-legenda`, `pov-rekaan`, `narasi-sejarah`, `narasi-mitos-legenda`, `daftar-sejarah`, `carousel-ulik-silam` | `ulik-malam-konsep` (rencana seri di `seri/`, lalu KONSEP.md per episode) |
| Merek | `merek/ulik-silam/` | `merek/ulik-malam/` |
| Video | Label lapisan, kartu Ulikan | Label seri, kartu Bersambung atau Jejak, adegan bunyi kunci, dialog tokoh, sampul tanpa logo |

- Akun proyek dicatat di kolom `akun` di `proyek/<slug>/proyek.yaml` (`ulik-silam` atau `ulik-malam`). Proyek tanpa kolom ini milik Ulik Silam. Slug Ulik Malam diawali `malam-`.
- Produksi kedua akun memakai skill `pov-produksi` dan komposisi `paket/video` yang sama; merek dan komponen dipilih otomatis dari akun proyek.
- Katalog, `STATUS.md`, dan impor metrik (`--akun`) bisa dipilah per akun. Pustaka tetap satu untuk kedua akun.
- Sistem desain: Ulik Silam `https://claude.ai/artifact/VAzJGVmAGbxEvFpyD7jt6W`, Ulik Malam `https://claude.ai/artifact/Wzc74inS8u33Kv3hJMNnJf`.

File berat (ilustrasi, narasi, musik, foto arsip, render) **tidak** masuk repo. Semuanya disimpan di folder `aset/` di dalam repo ini (diabaikan git) dengan struktur folder yang sama. Lokasinya bisa dipindah lewat `ASET_DIR` di `.env`. Karena tidak ikut git, folder `aset/` perlu disalin manual bila pindah device.

## Mulai di device baru

1. `git clone` repo ini.
2. Salin `.env.example` menjadi `.env` (bawaan `ASET_DIR=aset`), lalu salin folder `aset/` dari device lama bila perlu.
3. Masuk ke proyek yang mau dikerjakan, lalu jalankan `npm install` (Node 20+).

## Katalog lokal

```
npm install        # sekali per device (Node 20+)
npm run katalog    # membuka http://127.0.0.1:4174
```

Halaman katalog: **Beranda** (langkah berikutnya, antrean, metrik jatuh tempo), **Proyek** (kisi, papan per tahap, atau tabel; alamat `/proyek`), **Detail proyek** per tahap (`/proyek/<slug>/<bagian>`: ringkasan dan kotak kontrak, naskah, lembar karakter, audio, verifikasi, aset, render, kartu penutup, caption, metrik), **Seri** (`/seri`, bagian berurutan dan video utuh), **Pustaka**, **Alat** (alat umum dan panel tugas), **Pengaturan**, dan **Identitas kanal** (`/kanal/<id>`). Alamat hash lama (`#/papan`, `#/konsep/<slug>`, ...) dialihkan otomatis. Panel **Agen** di detail proyek dan seri menjalankan `claude -p` dalam mode baca-saja atau usulan; usulan baru menulis repo setelah diterapkan. Semua perbedaan antarkanal dibaca dari `kanal/<id>/kanal.json` dan `merek/<id>/` (lihat `paket/kanal`); kanal baru cukup menambah kedua folder itu. Katalog membaca KONSEP.md lewat `paket/urai-konsep` dan CAROUSEL.md lewat `paket/urai-carousel`, mengambil berkas dari `$ASET_DIR` dan folder proyek lama (`arsip_lama`), dan memuat ulang sendiri saat berkas berubah. Yang ditulis katalog sendiri: `tahap`, `prioritas`, `catatan`, `sampul`, serta `seri` dan `part` di `proyek.yaml` (lalu `STATUS.md` dibuat ulang bila Python tersedia), `seri/<slug>/seri.yaml`, `status` kartu pustaka, dan pengaturan lokal di `aplikasi/katalog/pengaturan.local.json`. Alat menjalankan skrip repo yang terdaftar di `aplikasi/katalog/server/alat.mjs`; skrip yang menulis berkas punya tombol Pratinjau terpisah. Commit tetap manual.

Bagian Aset menampilkan kotak **Rapikan folder aset** bila folder aset proyek video punya berkas bernama tidak baku; saran nama muncul otomatis dan baru disimpan setelah Rafi memeriksanya.

`npm run urai -- --semua` memeriksa semua KONSEP.md dengan pengurai yang sama.

## Video (komposisi Remotion bersama)

Semua video dirender dari satu komposisi, `paket/video` (VideoUlikSilam, Sampul, LembarIkon), yang diambil dari proyek Kayan part 2. Isi video berasal dari KONSEP.md, setelan per video dari `proyek/<slug>/setelan.json` (opsional; kuncinya sama dengan `paket/video/src/data/setelan.ts`), dan berkas dari `$ASET_DIR/proyek/<slug>/` atau folder proyek lama.

| Perintah | Fungsi |
| --- | --- |
| `npm run render -- <slug>` | Render video ke `$ASET_DIR/proyek/<slug>/render/<slug>-<tanggal>-<versi>.mp4` (audio dinormalkan ke −16 LUFS) |
| `npm run render -- <slug> --sampul` | Render sampul PNG TikTok dan YouTube (`--sampul=tiktok` atau `--sampul=youtube` untuk satu saja); sampul Ulik Malam tanpa logo |
| `npm run render -- <slug> --studio` | Buka Remotion Studio dengan data proyek itu |
| `npm run render -- <slug> --cek` | Cek kelengkapan aset |
| `npm run gabung -- <slug-gabungan> [--cek] [--lanjut] [--bagian=N] [--sampul]` | Video gabungan seri untuk TikTok dari proyek-proyek bagian (kartu judul di tiap bagian, audio −16 LUFS); lihat pov-produksi, "Gabungan seri" |
| `npm run alat -- potong <slug>` | Potong rekaman babak ElevenLabs menjadi narasi per adegan |
| `npm run alat -- dialog <slug> [--pratinjau]` | Ulik Malam: rakit rekaman dialog `narasi/dialog/adegan-NN-K.*` dengan potongan narator adegannya (jalankan lagi setiap kali `potong` diulang) |
| `npm run alat -- peta-dasar <slug>` / `peta-warna <slug>` | Data dan palet peta animasi |

Tombol Render, Render sampul, dan Buka di Remotion Studio juga ada di tab Render katalog. Render pertama di device baru mengunduh Chrome Headless Shell dari Remotion.

### Carousel

`paket/carousel` merender carousel dari `proyek/<slug>/CAROUSEL.md` (diurai `paket/urai-carousel`) dengan templat yang sama dengan pratinjau katalog, lewat Remotion. Ilustrasi dibaca dari `$ASET_DIR/proyek/<slug>/ilustrasi/slide-XX.*` dan foto dari `arsip/slide-XX.*`.

| Perintah | Fungsi |
| --- | --- |
| `npm run carousel -- <slug>` | Render final ke `render/tiktok/NN.png` (1080 × 1920) dan `render/instagram/NN.png` (1080 × 1350), masing-masing dengan `lembar-kontak.png` |
| `npm run carousel -- <slug> --draf` | Render draf bertanda DRAF ke `render/draf/<platform>/`, walau berkas atau lisensi belum lengkap |
| `npm run carousel -- <slug> --cek` | Periksa kesiapan render final (kontrak, berkas, lisensi foto) |
| `--platform=tiktok` atau `--platform=instagram` | Render satu platform saja |

Render final ditolak selama ada berkas yang kurang; status lisensi foto tidak diperiksa. Tombol Render final dan Render draf juga ada di tab Render halaman carousel di katalog.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `python3 scripts/impor-lama.py <folder-pov>` | Menyalin KONSEP.md dan konsep.json dari proyek lama ke `proyek/`, dan membuat `proyek.yaml` bila belum ada. Folder lama tidak diubah |
| `python3 scripts/impor-ide.py <folder-ide> [--prioritas a,b] [--tulis]` | Memasukkan KONSEP.md yang belum diproduksi ke `proyek/<slug>/` dengan tahap Naskah terverifikasi (proyek yang sudah ada dilewati). Tanpa `--tulis` hanya menampilkan rencana. Ide baru tanpa konsep cukup dibuatkan `proyek.yaml` dengan tahap Bank ide |
| `python3 scripts/panen-pustaka.py <slug> --tulis` | Membuat kartu draf pustaka (tokoh, musik, SFX) dari KONSEP.md proyek |
| `python3 scripts/salin-pustaka.py --tulis` | Menyalin berkas pustaka dari proyek asal ke `$ASET_DIR/pustaka/` |
| `python3 scripts/buat-status.py` | Membuat ulang `STATUS.md` dari semua `proyek.yaml` |
| `python3 scripts/impor-metrik.py [--akun ulik-malam] --youtube <csv> --tiktok <csv> --tiktok-studio <tsv> --periode-yt <awal..akhir> [--arsipkan] --tulis` | Mengisi tanggal tayang, tautan, `metrik_tiktok`, dan `metrik_shorts` di `proyek.yaml` dari ekspor YouTube Studio dan TikTok Studio. `--akun` (bawaan `ulik-silam`) membatasi pencocokan ke proyek akun itu (`akun` di `proyek.yaml`; tanpa kolom = `ulik-silam`), jadi ekspor diambil per akun. Ekspor disimpan di `data/metrik/<tanggal>/<akun>/` (`youtube-konten.csv`, `tiktok-konten.csv`, `tiktok-studio-daftar.tsv`; `--arsipkan` menyalinnya ke sana) dan bisa diimpor ulang dengan `--tanggal <tanggal>`; folder lama tanpa subfolder akun (2026-11-22, 2026-11-28) dibaca sebagai `ulik-silam`. Ekspor TikTok hanya memuat 15 video teratas, jadi video lain diambil dari daftar Posts TikTok Studio (`--tiktok-studio`, TSV). Judul yang berubah saat diunggah dipetakan di `data/metrik/pemetaan.json` (satu peta untuk semua akun; entri hanya dipakai bila slug-nya milik akun yang diimpor) |

## Kebiasaan kerja

- Sebelum mulai: `git pull`.
- Setelah selesai: `git add`, `git commit`, `git push`.
- Satu proyek hanya dikerjakan di satu device dalam satu waktu.
- Skill diubah di repo ini lebih dulu, lalu versi yang sama diunggah ke claude.ai.
