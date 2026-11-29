# Ulik Malam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repo ulik-silam bisa memproduksi video akun Ulik Malam dengan merek, sampul, label seri, kartu penutup, adegan bunyi kunci, dan dialog tokohnya sendiri, tanpa mengubah hasil render proyek Ulik Silam.

**Architecture:** Kolom `akun` di `proyek.yaml` (dan `seri/` untuk rencana seri) memilih merek (`merek/<akun>/`) dan varian komponen. `urai-konsep` mengenali kontrak Ulik Malam; `paket/video` memasang token merek per akun lewat `pasangMerek`; komponen varian (`LabelSeri`, `KartuPenutup`, sampul seri) dipilih di `Video.tsx` dan `Sampul.tsx`; alat baru merakit dialog; katalog dan skrip memilah per akun.

**Tech Stack:** Remotion 4 (React/TS), Node ESM, Vite + React (katalog), Python 3 (skrip).

**Spec:** `docs/superpowers/specs/2026-11-30-ulik-malam-design.md`

## Global Constraints

- Proyek tanpa `akun` = `ulik-silam`. Render proyek Ulik Silam harus identik dengan sebelum perubahan.
- Nilai merek Ulik Malam diambil dari sistem desain Ulik Malam (tokens.json), tidak ditulis ulang dari ingatan.
- Ulik Malam: tanpa label lapisan di video dan sampul; tanpa logo di sampul; satu merah (`bara-teks`) per layar.
- Durasi episode Ulik Malam 1:00–1:30 termasuk kartu penutup 3,5 detik.
- Kanvas 1080 × 1920; zona aman sama untuk kedua akun.
- Jangan commit file berat; aset tetap di `$ASET_DIR`.

## Review Focus

- Proyek lama dengan `merek: pra-repo` atau `null` dan proyek di `arsip_lama`: jalur merek dan font tetap ketemu setelah `merek/` dipindah.
- KONSEP.md Ulik Silam yang punya `## Catatan genre` tanpa `Lapisan` masih jatuh ke "Sejarah"; KONSEP.md Ulik Malam tidak.
- Adegan ber-Narasi `-` tidak membuat `potong-narasi` salah memetakan paragraf ke adegan berikutnya.
- Dialog di tengah kalimat narator ditolak validasi, bukan dirakit salah.
- Live binding `let` di `merek.ts`: semua komponen membaca token saat render, bukan menyalinnya di tingkat modul.
- `npm run render -- <slug> --sampul` untuk proyek Ulik Malam menghasilkan dua sampul (TikTok, YouTube) tanpa logo.

---

### Task 0: Pindahkan skill dan siapkan cabang

**Files:** `docs/skill-baru/ulik-malam-konsep/SKILL.md` → `.claude/skills/ulik-malam-konsep/SKILL.md`, `_to_delete/uji-ulik-malam-konsep.tmp`

- [ ] `git pull`; buat cabang `ulik-malam`.
- [ ] Pindahkan SKILL.md ke `.claude/skills/ulik-malam-konsep/` (folder kosongnya sudah ada); hapus `docs/skill-baru/` dan berkas di `_to_delete/` (minta izin hapus bila perlu).
- [ ] Rekam garis dasar: `npm run urai -- --semua > /tmp/urai-sebelum.txt`; render tiga proyek acuan (spec, Pemeriksaan keberhasilan 1) dan simpan frame 0, 30%, 60%, 90%, serta sampul TikTok/YouTube sebagai pembanding.

### Task 1: Merek per akun

**Files:** `merek/` → `merek/ulik-silam/`, `merek/ulik-malam/*` (baru), `paket/video/alat/lib.mjs`, `paket/video/siapkan.mjs`, `paket/carousel/siapkan.mjs`, `paket/carousel/src/token.js`, `aplikasi/katalog/server/data.mjs`, `CLAUDE.md`, `README.md`, `merek/*/README.md`

**Interfaces:**
- Produces: `dirMerek(akun = 'ulik-silam'): string` (jalur absolut `merek/<akun>`); `AKUN_SAH = ['ulik-silam', 'ulik-malam']`.

- [ ] `git mv` seluruh isi `merek/` ke `merek/ulik-silam/`.
- [ ] Ganti semua jalur `merek/...` langsung dengan `dirMerek(...)` (cari dengan `grep -rn "'merek'" paket aplikasi scripts`).
- [ ] Isi `merek/ulik-malam/`: `tokens.json` dari sistem desain Ulik Malam (`project/tokens.json`), logo dari grup aset Logos (nama: `nyala-pucat-tulang.svg`, `nyala-pucat-pekat.svg`, `wordmark-tulang.svg`, `wordmark-pekat.svg`, `avatar.svg`), font woff2 dari @fontsource (IM Fell English 400 normal dan italic, Oswald 500 dan 600, Archivo 500/700/800) + lisensi OFL, `identitas.json`, `VERSION` (`merek: 2026-11-30`, `sistem-desain: <versi artifact>`), `README.md`.
- [ ] `CLAUDE.md`: langkah sinkron merek per akun (dua URL sistem desain).
- [ ] Verifikasi: tiga proyek acuan Ulik Silam dirender ulang, frame dan sampul identik dengan garis dasar Task 0; katalog halaman Identitas tetap tampil.

### Task 2: Kolom akun di proyek dan skrip

**Files:** `scripts/buat-status.py`, `scripts/impor-ide.py`, `scripts/impor-lama.py`, `aplikasi/katalog/server/data.mjs` (validasi PATCH), `proyek/README.md`

**Interfaces:**
- Produces: `proyek.yaml` kolom `akun` (opsional; `ulik-silam` | `ulik-malam`).

- [ ] `buat-status.py`: kelompokkan per akun (dua tabel); batas 2 proyek tahap Aset/Rakit dihitung gabungan.
- [ ] `impor-ide.py`, `impor-lama.py`: isi `akun` dari baris `Akun` KONSEP.md (`Ulik Malam` → `ulik-malam`).
- [ ] Katalog server: kolom `akun` dibaca dan dikirim di daftar proyek; tidak bisa diubah lewat PATCH (diubah di yaml).
- [ ] Verifikasi: `python3 scripts/buat-status.py` menghasilkan STATUS.md yang isinya sama untuk proyek lama (hanya judul kelompok baru).

### Task 3: Pengurai KONSEP.md untuk Ulik Malam

**Files:** `paket/urai-konsep/index.mjs`, `paket/urai-konsep/cli.mjs`, contoh uji `paket/urai-konsep/contoh/malam-kos-putri-2-ketukan.md` (baru)

**Interfaces:**
- Produces di hasil `uraiKonsep`: `akun`, `seri: { nama, episode, total } | null`, `jenisCerita`, `kataKunci`, `kartuPenutup: { jenis: 'Bersambung' | 'Jejak', teks, sumber } | null`, `promptSampul`, per adegan `bunyiKunci: boolean`, `penampakan: 'tanda' | 'sekilas' | 'jelas' | null`, `dialog: { tokoh, teks, posisi: 'awal' | 'akhir' | 'penuh' }[]`, `dialogTokoh: { adegan, tokoh, kalimat, arahan }[]`, `voiceTokoh: Record<string, string>`.

- [ ] Kenali akun dari judul `# Konsep Ulik Malam:` atau baris `Akun`.
- [ ] Cabang Ulik Malam: `Lapisan` tidak wajib dan tidak diisi otomatis; `Jenis cerita`, `Seri`, `Episode`, `Kata kunci` wajib; `Kata kunci` harus ada di `Judul`.
- [ ] Bagian wajib: `## Kartu penutup` menggantikan `## Kartu Ulikan`; aturan Bersambung/Jejak vs posisi episode.
- [ ] Penanda `**Bunyi kunci**` (wajib Narasi `-` dan Teks layar) dan `**Penampakan**`; keduanya dibuang dari `visual`.
- [ ] Dialog `Nama: "kalimat"` di kolom Narasi: dipisah dari narasi narator, tidak dihitung kata; dialog di tengah narasi narator = masalah.
- [ ] `### Dialog tokoh` dan `**Voice <Tokoh>:**`; cocokkan dengan dialog di naskah.
- [ ] `**Sampul · Adegan dasar:**` + blok kode = `promptSampul`; wajib diakhiri penutup prompt.
- [ ] Perkiraan durasi Ulik Malam: kpm 125/130, ditambah durasi adegan bunyi kunci.
- [ ] Peringatan caption: baris pertama tidak menyatakan jenis cerita; "kisah nyata" di judul/caption padahal jenisnya bukan Kisah Nyata.
- [ ] Tulis contoh uji KONSEP.md Ulik Malam (dari skill) di `paket/urai-konsep/contoh/`.
- [ ] Verifikasi: `npm run urai -- --semua` identik dengan `/tmp/urai-sebelum.txt`; `npm run urai -- paket/urai-konsep/contoh/malam-kos-putri-2-ketukan.md` lolos tanpa masalah; versi rusak contoh (Kata kunci tidak di Judul, Bersambung di episode terakhir, dialog di tengah) memunculkan masalah yang tepat.

### Task 4: Token merek, font, dan data proyek per akun

**Files:** `paket/video/src/lib/merek.ts`, `paket/video/src/lib/font.ts`, `paket/video/src/data/proyek.ts`, `paket/video/src/data/pasang.ts`, `paket/video/siapkan.mjs`, `paket/video/src/data/setelan.ts`

**Interfaces:**
- Consumes: hasil Task 3.
- Produces: `pasangMerek(akun)`; ekspor `let` `WARNA`, `HURUF`, `TIPE`, `ZONA`, `ADEGAN`, `KARTU`, `AKUN`; `DataProyek` + `akun`, `seri`, `jenisCerita`, `kataKunci`, `kartuPenutup`; `daftarFont(akun)`.

- [ ] Pisahkan token sekarang menjadi `MEREK_SILAM` (nilai tidak berubah) dan tambah `MEREK_MALAM` dari `merek/ulik-malam/tokens.json` (latar `#0C0D10`, latarNaik `#16181C`, garis `#2E3238`, tinta `#E4E1D9`, tintaRedup `#9C9A93`, aksen kata kunci `#E8574C`, bara `#C8312B`, kelam `#1B1F26`, bayang `#0C0D10B8`; TIPE: subtitle Archivo 700 56/72, label Archivo 800 28/34 ls 0,2em, labelSeri Archivo 800 32/38, kutipan IM Fell English italic 56/66, judulSampul Oswald 500 124/124 kapital, isi Archivo 500 42/58, keterangan Archivo 500 30/40).
- [ ] `pasangMerek(akun)` dipanggil pertama di `pasangData`; pastikan tidak ada komponen yang menyalin token ke konstanta tingkat modul.
- [ ] `font.ts`: daftar font per akun; `siapkan.mjs` `salinMerek` menyalin font dan logo dari `dirMerek(akun)`.
- [ ] `siapkan.mjs`: baca `akun` dari `proyek.yaml` (cadangan: hasil urai), isi `DataProyek` baru.
- [ ] Bawaan efek Ulik Malam: `BUTIRAN_FILM` 1 dan vinyet tepi gelap (`EFEK_ADEGAN` global `vinyet-tepi` atau komponen `TepiGelap` di `Video.tsx`), bisa ditimpa `setelan.json`.
- [ ] Verifikasi: `npx tsc --noEmit` lolos; proyek acuan Ulik Silam identik dengan garis dasar.

### Task 5: Komponen varian Ulik Malam

**Files:** `paket/video/src/komponen/LabelSeri.tsx` (baru), `paket/video/src/komponen/KartuPenutup.tsx` (baru), `paket/video/src/komponen/Subtitle.tsx`, `paket/video/src/komponen/TeksLayar.tsx`, `paket/video/src/komponen/Tanda.tsx`, `paket/video/src/Video.tsx`, `paket/video/src/Sampul.tsx`, `paket/video/src/lib/lini.ts`

**Interfaces:**
- Consumes: `AKUN`, `SERI`, `KARTU_PENUTUP`, `KATA_KUNCI` dari Task 4.
- Produces: `<LabelSeri opacity />`, `<KartuPenutup />`, varian sampul di `Sampul` saat `AKUN === 'ulik-malam'`.

- [ ] `LabelSeri`: `NAMA SERI - EPISODE N` di bawah `aman-atas`, rata `aman-kiri`, 3 detik pudar masuk/keluar (pakai pewaktuan `LabelLapisan`).
- [ ] `Video.tsx`: Ulik Malam memakai `LabelSeri` (tanpa `LabelLapisan`) dan `KartuPenutup` (tanpa `KartuUlikan`); durasi kartu tetap 3,5 detik.
- [ ] `KartuPenutup`: Bersambung (`BERSAMBUNG - EPISODE N+1` bara-teks, kalimat pengait `isi`, nama seri `label` tinta-redup) atau Jejak (JEJAK, teks, sumber `keterangan`, nama seri); garis bara 96 × 4; atas 600 px; tanda Nyala Pucat 120 px dengan pendar, 520 px dari bawah; latar adegan terakhir diredupkan 0,8 + blur 8 px; tanpa kotak.
- [ ] `Subtitle`: kata kunci memakai warna aksen merek; potongan dialog tampil `Nama:` (tinta-redup) + `"kalimat"`.
- [ ] `TeksLayar`: gaya `kutipan` merek aktif.
- [ ] `Tanda`: logo dari `dirMerek(akun)` (Nyala Pucat untuk Ulik Malam).
- [ ] `Sampul` Ulik Malam: label seri (`labelSeri`) tepat di atas judul (jarak 18 px); judul Oswald kapital 124/124, maks. 3 baris, bawah 520 px; kata kunci diwarnai aksen; tanpa `LabelLapisan`, tanpa `Tanda`; posisi aman untuk potongan 3:4 TikTok di kedua platform.
- [ ] Verifikasi: proyek contoh Ulik Malam (aset tiruan: ilustrasi polos, narasi sintetis `ffmpeg -f lavfi sine`) dirender; bandingkan visual dengan kanvas "Fokus · Penanda A" (sampul, label seri, kartu Bersambung); proyek acuan Ulik Silam identik.

### Task 6: Adegan bunyi kunci (tanpa narasi)

**Files:** `paket/video/siapkan.mjs`, `paket/video/src/lib/lini.ts`, `paket/video/src/Video.tsx`, `paket/video/alat/potong-narasi.mjs`

**Interfaces:**
- Consumes: `bunyiKunci` per adegan (Task 3).
- Produces: adegan tanpa rekaman narasi dengan durasi dari SFX.

- [ ] `siapkan.mjs`: adegan ber-Narasi `-` tidak masuk `kurang.narasi`; durasinya = panjang SFX bunyi kunci adegan itu (ffprobe), dibatasi 1,5–4 detik, cadangan rentang kolom Waktu.
- [ ] `lini.ts`: adegan tanpa narasi memakai durasi itu plus `jedaHening`; musik turun seperti adegan hening.
- [ ] `Video.tsx`: tanpa subtitle; Teks layar tampil sepanjang adegan.
- [ ] `potong-narasi.mjs`: lewati adegan ber-Narasi `-` saat memetakan paragraf babak ke nomor adegan.
- [ ] Verifikasi: contoh dengan adegan bunyi kunci di tengah babak; potongan narator adegan sesudahnya tepat (dicek dengan teks transkripsi atau panjang potongan); render menampilkan `tok... tok... tok...` tanpa subtitle.

### Task 7: Dialog tokoh

**Files:** `paket/video/alat/dialog.mjs` (baru), `paket/video/alat.mjs`, `paket/video/siapkan.mjs`, `paket/video/src/lib/subtitle.ts`, `aplikasi/katalog/server/alat.mjs`

**Interfaces:**
- Consumes: `dialog` per adegan, `dialogTokoh`, `voiceTokoh` (Task 3).
- Produces: `npm run alat -- dialog <slug>`; berkas `narasi/potongan/adegan-<nn>.wav` yang memuat narator + dialog; `siapkan` memeriksa `narasi/dialog/adegan-<nn>-<k>.*`.

- [ ] `dialog.mjs`: untuk adegan berdialog, rakit potongan narator dan rekaman dialog sesuai `posisi` (awal/akhir/penuh) dengan jeda 0,3 detik; samakan ke −24 LUFS; simpan cadangan potongan narator asli.
- [ ] `siapkan.mjs`: rekaman dialog yang belum ada masuk `kurang.narasi` dengan nama berkas yang diharapkan.
- [ ] `subtitle.ts`: dialog menjadi potongan sendiri; waktunya dari panjang rekaman dialog (disimpan alat di `narasi/dialog/waktu.json`).
- [ ] Katalog: tombol "Rakit dialog" di halaman Alat (dengan Pratinjau).
- [ ] Verifikasi: contoh dengan satu dialog di akhir adegan dan satu adegan dialog penuh; subtitle `Bu Kos: "Jangan dibuka."` muncul tepat saat suaranya terdengar.

### Task 8: Katalog per akun (tahap 1)

**Files:** `aplikasi/katalog/src/main.jsx`, `aplikasi/katalog/src/halaman/Papan.jsx`, `Katalog.jsx`, `Konsep.jsx`, `Identitas.jsx`, `Alat.jsx`, `bersama.jsx`, `aplikasi/katalog/server/data.mjs`, `aplikasi/katalog/server/plugin.mjs`

**Interfaces:**
- Consumes: `akun`, `seri`, `episode` dari `proyek.yaml`; hasil urai Task 3.
- Produces: `/api/proyek` + `akun`, `seri`, `episode`, `jenisCerita`, `kataKunci`; `/api/merek?akun=`; status akun di `localStorage` dan `?akun=`.

Acuan tampilan: kanvas "Alternatif Logo Ulik Malam", halaman Katalog Ulik Malam, papan "Katalog · Papan (akun Ulik Malam)".

- [ ] Pemilih akun di header (Semua · Ulik Silam · Ulik Malam), disimpan di `localStorage` dan alamat.
- [ ] Papan: kartu Ulik Malam (sampul mini 3:4, `NAMA SERI · EP n/N`, judul Oswald, pil jenis cerita, pilihan tahap); lencana akun di "Semua"; saringan seri; batas gabungan di `Aset` dan `Rakit & render`.
- [ ] Katalog: saringan Akun, Jenis cerita, Seri; tampilan per seri.
- [ ] Konsep: blok Seri di Ringkasan; lencana Bunyi kunci/Penampakan/Dialog di Naskah; dialog di Audio; tab "Kartu penutup dan caption"; Aset dengan `narasi/dialog/`; Render memakai merek akun.
- [ ] Identitas: pemilih akun, membaca `merek/<akun>/`.
- [ ] Alat: "Rakit dialog".
- [ ] Verifikasi: `npm run katalog`; proyek Ulik Silam tampil seperti sebelumnya; proyek contoh Ulik Malam tampil sesuai acuan; tanpa galat konsol.

### Task 8b: Seri dan katalog tahap 2

**Files:** `seri/README.md` (baru), `seri/kos-putri/SERI.md` dan `seri.yaml` (contoh), `aplikasi/katalog/src/halaman/Seri.jsx` (baru), `aplikasi/katalog/src/gaya.css`, `aplikasi/katalog/src/halaman/Konsep.jsx`, `Pustaka.jsx`, `aplikasi/katalog/server/data.mjs`, `scripts/buat-status.py`

**Interfaces:**
- Produces: `seri/<slug-seri>/seri.yaml` (`nama`, `slug`, `jenis`, `template`, `jumlah`, `sudutPandang`, `warna`, `motifBunyi`, `tokohBaku`, `status`); `/api/seri`, `/api/seri/<slug>`; halaman `#/seri` dan `#/seri/<slug>`.

Acuan tampilan: papan "Katalog · Halaman seri".

- [ ] Struktur `seri/` dan contoh Kos Putri; `proyek.yaml` episode memuat `seri` dan `episode`.
- [ ] Halaman Seri: kepala seri, tabel episode, rencana seri, grid profil 3:4, konsistensi antarepisode, deskripsi playlist; tombol "Episode baru" membuat `proyek.yaml` tahap Bank ide.
- [ ] Papan: ide seri tanpa episode tampil di `Bank ide`.
- [ ] Peta kail visual di tab Naskah (tanda bila rentang lebih dari 15 detik tanpa kail).
- [ ] Tema katalog per akun lewat `[data-akun="ulik-malam"]` di `gaya.css` (font Ulik Malam dari `/media/merek/ulik-malam/font`).
- [ ] Pustaka: saringan "dipakai di akun".
- [ ] `buat-status.py`: bagian Ulik Malam menampilkan seri dan episode.
- [ ] Verifikasi: halaman Seri Kos Putri tampil sesuai acuan; pemeriksaan konsistensi menandai kartu penutup yang salah pada contoh yang sengaja dirusak.

### Task 9: Metrik per akun

**Files:** `scripts/impor-metrik.py`, `data/metrik/pemetaan.json`

- [ ] Argumen `--akun` (bawaan `ulik-silam`); hanya proyek akun itu yang dipetakan.
- [ ] Ekspor disimpan `data/metrik/<tanggal>/<akun>/`.
- [ ] Verifikasi: impor ulang ekspor 2026-11-28 dengan `--akun ulik-silam` menghasilkan `proyek.yaml` yang sama.

### Task 10: Skill dan dokumentasi

**Files:** `.claude/skills/ulik-malam-konsep/SKILL.md`, `.claude/skills/pov-produksi/SKILL.md`, `CLAUDE.md`, `README.md`

- [ ] `ulik-malam-konsep`: bunyi kunci tanpa baris pengganti di `### Narasi lengkap (ElevenLabs)`; dialog hanya di awal/akhir narasi adegan atau adegan sendiri; sebut alat `dialog`; Tahap S menyimpan rencana ke `seri/<slug-seri>/` (SERI.md + seri.yaml) bila bekerja di repo.
- [ ] `pov-produksi`: kenali `akun`; daftar periksa Ulik Malam; langkah rekam dialog per kalimat (`narasi/dialog/adegan-<nn>-<k>.mp3`) dan "Rakit dialog"; sampul tanpa logo.
- [ ] `CLAUDE.md`: struktur `merek/<akun>/`, kolom `akun`, preferensi tetap Ulik Malam, dua URL sistem desain.
- [ ] `README.md`: bagian "Dua akun" singkat.
- [ ] Unggah versi skill yang sama ke claude.ai (aturan repo: repo dulu, lalu akun).

### Task 11: Uji menyeluruh dan serah terima

- [ ] Garis dasar Ulik Silam: urai identik, tiga proyek acuan identik (video dan sampul).
- [ ] Proyek contoh `malam-kos-putri-2-ketukan`: urai lolos, render video dan dua sampul, katalog lengkap (Papan, Seri, halaman konsep) sesuai acuan di kanvas.
- [ ] `python3 scripts/buat-status.py`; perbarui STATUS.md.
- [ ] Commit per task dengan pesan singkat Bahasa Indonesia (tanpa baris atribusi, sesuai CLAUDE.md), push cabang, buka PR ke `main`.
