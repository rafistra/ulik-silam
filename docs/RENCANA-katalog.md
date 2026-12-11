# Rencana implementasi revamp katalog

Rujukan: `docs/PRD-katalog-ulik.md` (v1.0, Approved). Prototipe: `https://claude.ai/artifact/5PDhj2WYPLFnHBVM62dH4D`.

## Prinsip

- **Bangun di atas yang ada.** Server (`data.mjs`, `rapikan.mjs`, `cocok.mjs`, `claude.mjs`, `alat.mjs`) dan komponen bagian proyek yang sudah matang (naskah, audio, sampul, Rapikan aset, carousel, identitas) dipakai ulang lewat kerangka baru, bukan ditulis ulang dari nol. Yang ditulis baru: kerangka, routing, kanal, Beranda, Daftar Proyek, kepala proyek, Seri umum, Pengaturan, panel Agen.
- **Token semantik dulu.** `gaya.css` memakai `--color-*` dari §2.2. Nama variabel lama (`--latar`, `--pelita`, …) menjadi alias token semantik, jadi komponen lama langsung ikut tema kanal tanpa diubah satu per satu.
- **Hasil render tidak boleh berubah.** Sebelum dan sesudah pembersihan percabangan kanal, keluaran `urai-konsep` untuk semua proyek dan data `siapkan` dibandingkan (uji kesetaraan).
- **Satu tahap = satu commit**, setelah uji lulus dan katalog dicoba di browser.

## Tahap 1: Dasar

| No | Pekerjaan | Berkas | FR |
|---|---|---|---|
| 1.1 | Berkas kanal `kanal/ulik-silam/kanal.json`, `kanal/ulik-malam/kanal.json` (identitas, tema, taksonomi, sebutan bagian, seri, skill, aturan, kartu penutup, kontrak konsep) | `kanal/*` | KNL-001, 004, 006 |
| 1.2 | Paket `paket/kanal`: baca dan validasi registri, peta token merek → token semantik, CSS tema per kanal × mode, uji | `paket/kanal/index.mjs`, `uji/` | KNL-001, 003 |
| 1.3 | `paket/video/merek.mjs` memakai registri (bukan daftar akun tetap) | `paket/video/merek.mjs` | KNL-007 |
| 1.4 | Server: `/api/kanal`, `/api/tema.css`, `/api/pengaturan` (`pengaturan.local.json`, di-gitignore), `/api/git` (baca-saja), penolakan `Origin` asing untuk tulis, fallback SPA untuk route path | `server/plugin.mjs`, `server/pengaturan.mjs`, `server/git.mjs` | KRG-003, 005, NFR-002 |
| 1.5 | Pasang `@base-ui/react` (nama paket Base UI sekarang; PRD §2.1 disesuaikan) | `aplikasi/katalog/package.json` | §2.1 |
| 1.6 | `gaya.css` baru: token semantik, alias lama, komponen dasar (tombol, pil, kartu, tabel, dialog, toast, banner) | `src/gaya.css` | §2.2, §2.4 |
| 1.7 | Router path + pengalihan alamat hash lama + halaman 404 | `src/rute.js`, `src/main.jsx` | KRG-006 |
| 1.8 | Kerangka: header (tanda, menu, pemilih kanal, cari, pil tugas, pil git, Pengaturan), toast bertumpuk, banner koneksi dan kanal tidak valid, judul tab | `src/kerangka/*` | KRG-001, 002, 004, 007, 008, KNL-002 |
| 1.9 | Konteks kanal dan mode: kanal aktif, tema dipasang sebelum render, `data-kanal` per kartu | `src/kanal.jsx` | KNL-002, 003 |

## Tahap 2: Inti harian

| No | Pekerjaan | Berkas | FR |
|---|---|---|---|
| 2.1 | Gerbang tahap di server (slot, masalah kontrak, aset wajib, render final) dan endpoint `POST /api/proyek/:slug/tahap` | `server/tahap.mjs` | §1.10, PRY-004, DTL-002 |
| 2.2 | Rincian masalah kontrak: kode, baris, bagian, saran per masalah | `paket/urai-konsep/rincian.mjs` | DTL-011 |
| 2.3 | Beranda: slot kerja, antrean (seret + naik/turun, prioritas global), ringkasan tahap, belum ada metrik, terlaris, seri berjalan | `src/halaman/Beranda.jsx` | BRD-001…007 |
| 2.4 | Daftar Proyek: Tabel, Papan, Kisi, saringan di alamat, pindah tahap | `src/halaman/Proyek.jsx` | PRY-001…005 |
| 2.5 | Detail Proyek: kepala bersama, navigasi berkelompok, Langkah berikutnya, Tandai tayang, bagian Ringkasan sampai Metrik (memakai ulang komponen Konsep.jsx), kotak kontrak | `src/halaman/proyek/*` | DTL-001…011 |

## Tahap 3: Produksi dan seri

| No | Pekerjaan | Berkas | FR |
|---|---|---|---|
| 3.1 | Registri tugas bersama (render, alat, Claude) dengan status Menunggu/Berjalan/Selesai/Gagal; satu render sekaligus | `server/tugas.mjs` | KRG-007, PRO-004 |
| 3.2 | Bagian Aset: progres per jenis, alat proyek di tempat (slug otomatis), Rapikan aset | `src/halaman/proyek/Aset.jsx` | PRO-001…003 |
| 3.3 | Bagian Render: tiga kartu render, tolak final bila aset kurang, pratinjau, sampul, Studio | `src/halaman/proyek/Render.jsx` | PRO-004…006 |
| 3.4 | Seri untuk semua kanal: `seri.yaml` umum (`gabungan`, urutan), `part` di proyek.yaml (`episode` lama terbaca), daftar, buat seri, detail, atur bagian, kandidat, video utuh | `server/seri.mjs`, `src/halaman/Seri*.jsx` | SRI-001…006 |

## Tahap 4: Pelengkap

| No | Pekerjaan | Berkas | FR |
|---|---|---|---|
| 4.1 | Agen: `claude -p --output-format stream-json`, izin baca-saja/mengusulkan, salinan sementara, diff, terapkan/urungkan, lanjutkan di terminal | `server/agen.mjs`, `src/halaman/proyek/Agen.jsx` | AGN-001…006 |
| 4.2 | Pustaka di kerangka baru (tab jenis, panel detail, setujui) | `src/halaman/Pustaka.jsx` | PUS-001…003 |
| 4.3 | Alat: hanya alat umum, `?alat=`, impor metrik per kanal | `src/halaman/Alat.jsx`, `server/alat.mjs` | ALT-001, 002 |
| 4.4 | Pengaturan dan Identitas Kanal | `src/halaman/Pengaturan.jsx`, `src/halaman/Identitas.jsx` | PGT-001…004 |
| 4.5 | Bersihkan percabangan kanal di kode inti: `urai-konsep`, `video`, `carousel`, katalog, `scripts/*.py` membaca `kanal.json`; uji kanal contoh dan uji grep | banyak | KNL-005, 007 |
| 4.6 | Hapus halaman lama (Papan, Katalog), perbarui README katalog dan skill `pov-produksi` bila menyebut alamat lama | `README.md`, `.claude/skills/` | — |

## Verifikasi per tahap

- `npm run uji -w aplikasi/katalog`, uji `paket/kanal`, uji `paket/video`
- Uji kesetaraan urai: keluaran `uraiKonsep` semua proyek sebelum dan sesudah (tahap 2.2 dan 4.5)
- `vite build` tanpa galat
- Katalog dibuka di browser: setiap route, kedua kanal, mode gelap dan terang
