# Aturan kerja Ulik Silam

Komunikasi dengan Rafi dalam Bahasa Indonesia. Prompt untuk generator AI (Gemini, Suno, ElevenLabs SFX) ditulis dalam bahasa Inggris.

## Sebelum mulai

1. Jalankan `git pull` dan beri tahu Rafi bila ada konflik.
2. Baca `STATUS.md` untuk tahu proyek mana yang sedang dikerjakan.
3. Bila alat Artifact tersedia di sesi ini, bandingkan merek setiap akun dengan sistem desainnya: `merek/ulik-silam/VERSION` dengan sistem desain Ulik Silam (`https://claude.ai/artifact/VAzJGVmAGbxEvFpyD7jt6W`) dan `merek/ulik-malam/VERSION` dengan sistem desain Ulik Malam (`https://claude.ai/artifact/Wzc74inS8u33Kv3hJMNnJf`). Bila berbeda, beri peringatan dan tawarkan sinkronisasi; jangan diam-diam memakai salah satunya.

## Sumber kebenaran

- **Isi** (narasi, fakta, prompt, caption): `proyek/<slug>/KONSEP.md` atau `CAROUSEL.md`. Tidak ditulis ulang saat produksi.
- **Tampilan**: `merek/<akun>/` (`merek/ulik-silam/`, `merek/ulik-malam/`; salinan beku sistem desain tiap akun). Token, warna, huruf, dan logo hanya diambil dari sini; jangan hard-code nilai lain.
- **Aset pakai ulang**: `pustaka/`. Sebelum menulis prompt atau riset busana baru, cek dulu apakah tokoh, busana, latar, musik, atau SFX-nya sudah ada di pustaka.
- **Aturan genre dan produksi**: skill di `.claude/skills/`. Di repo ini selalu pakai versi project ini (misalnya `pov-sejarah`), bukan skill akun claude.ai yang bernama sama (misalnya `pov-sejarah:pov-sejarah`); versi akun hanya untuk Claude Chat dan bisa tertinggal. Skill diubah di sini lebih dulu, lalu diunggah ulang ke claude.ai.
- **Skill antislop** (`antislop` dan `antislop-*`, dari `miqdadbadjuber/anti-slop`): hanya untuk antarmuka katalog (`aplikasi/katalog`), halaman web, dan komentar kode. Tidak dipakai untuk naskah, teks layar, kartu Ulikan, judul, caption, prompt generator, carousel, sampul, maupun tampilan video (`paket/video`); semua itu mengikuti skill genre, `pov-produksi`, dan `merek/<akun>/`. Bila aturannya berbenturan dengan `merek/` atau CLAUDE.md, yang berlaku `merek/` dan CLAUDE.md. Isinya tidak diubah di sini; perbarui dengan memasang ulang dari repo asalnya.

## Batas kerja

- Paling banyak 2 proyek sekaligus di tahap Aset dan Rakit & render, dihitung gabungan kedua akun (lihat `STATUS.md`).
- Tahap setiap proyek disimpan di `proyek/<slug>/proyek.yaml`. `STATUS.md` dibuat ulang dari semua `proyek.yaml` dengan `python3 scripts/buat-status.py` (Windows: `py -3` bila `python3` hanya alias Microsoft Store); jangan diedit manual.
- Repo ini dipakai dua akun, Ulik Silam dan Ulik Malam. Kolom `akun` di `proyek.yaml` (`ulik-silam` atau `ulik-malam`; tidak ada = `ulik-silam`) menentukan merek `merek/<akun>/` yang dipakai render. Proyek Ulik Malam berslug `malam-...` dan mencatat `seri` dan `episode`; rencana serinya di `seri/<slug-seri>/` (`SERI.md`, `seri.yaml`).
- Skill per akun: Ulik Silam memakai skill genre (`pov-sejarah`, `pov-mitos-legenda`, `pov-rekaan`, `narasi-sejarah`, `narasi-mitos-legenda`, `daftar-sejarah`, `carousel-ulik-silam`); Ulik Malam memakai `ulik-malam-konsep`. Produksi video kedua akun memakai `pov-produksi`.
- Proyek Remotion lama (sebelum repo) tetap di folder `pov/` sebagai arsip. Path aslinya dicatat di `proyek.yaml` (`arsip_lama`).

## Aset berat

File berat ada di `$ASET_DIR` (lihat `.env`; bawaan folder `aset/` di repo ini, diabaikan git), dengan struktur folder sama: `$ASET_DIR/proyek/<slug>/...` dan `$ASET_DIR/pustaka/...`. Jangan commit file gambar, audio, video, atau hasil render ke repo.

## Preferensi tetap

Kedua akun:

- Gaya ilustrasi: detailed vector art (Gemini), rasio 9:16.
- Motif batik parang tidak dipakai di ilustrasi; batik lain boleh bila sesuai riset.
- Pembuka nyala tidak dipakai lagi di video (sejak Oktober 2026).

Ulik Silam:

- Label lapisan Rekaan tidak boleh disembunyikan atau dikecilkan.
- Setiap video baru dibuka dengan hook (adegan 1), lalu kartu judul 2 detik, baru cerita (`KARTU_JUDUL` di `setelan.json`; aturannya di skill `pov-produksi`).

Ulik Malam:

- Ilustrasi tanpa merah jenuh; benda pusat ditonjolkan dengan cahaya, bukan warna merah.
- Satu merah per layar (kata kunci subtitle, kata kunci judul sampul, atau penanda kartu penutup).
- Sampul tanpa logo; logo hanya di kartu Bersambung dan Jejak dan sebagai foto profil.
- Tanpa label lapisan di video maupun sampul; label seri dan kartu penutup menggantikannya.

## Setelah selesai

1. Perbarui `STATUS.md` (tahap, tanggal, langkah berikutnya).
2. Tawarkan aset baru yang sudah disetujui untuk masuk `pustaka/`.
3. Commit dengan pesan singkat dalam Bahasa Indonesia, lalu push. Jangan tambahkan baris `Co-Authored-By` atau atribusi Claude Code di commit maupun PR.
