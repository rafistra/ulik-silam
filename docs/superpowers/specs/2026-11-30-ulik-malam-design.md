# Ulik Malam di repo ulik-silam: satu pipeline, dua merek

Tanggal: 2026-11-30 · Rancangan, menunggu persetujuan Rafi.

## Mengapa

Rafi membuka akun kedua, **Ulik Malam** (cerita seram Nusantara dalam bentuk seri), di samping Ulik Silam. Isi, gaya bercerita, dan tampilannya berbeda, tetapi cara produksinya sama: KONSEP.md → aset (Gemini, ElevenLabs, Suno) → Remotion → render. Membuat repo kedua berarti `paket/video`, katalog, dan skrip bercabang dan setiap perbaikan dikerjakan dua kali. Repo ini sudah dibangun dengan satu komposisi bersama; yang khas Ulik Silam hanya lapisan merek dan beberapa komponen.

Sumber kebenaran Ulik Malam:

- Sistem desain **Ulik Malam** (artifact Design System `https://claude.ai/artifact/Wzc74inS8u33Kv3hJMNnJf`): README (warna, huruf, logo, seri, sampul, kartu) dan `CERITA.md` (cerita, ilustrasi, narasi, musik).
- Skill **ulik-malam-konsep** (salinan di `docs/skill-baru/ulik-malam-konsep/SKILL.md`): kontrak KONSEP.md v1.5 + ekstensi Ulik Malam.
- Kanvas eksplorasi "Alternatif Logo Ulik Malam": halaman "Fokus · Penanda A" (contoh sampul, video, grid) dan "Katalog Ulik Malam" (contoh halaman Seri dan Papan).

## Tujuan

- Satu repo, satu pipeline. Setiap proyek punya kolom `akun` (`ulik-silam` atau `ulik-malam`).
- Proyek Ulik Malam dirender dengan merek Ulik Malam: token Pekat, huruf IM Fell English + Oswald + Archivo, logo Nyala Pucat, sampul seri, label seri, kartu Bersambung/Jejak, tepi gelap dan derau film.
- KONSEP.md dari skill ulik-malam-konsep lolos validasi dan bisa diproduksi dengan pov-produksi.
- Dua kebutuhan baru Ulik Malam didukung: **adegan bunyi kunci** (adegan tanpa narasi) dan **dialog tokoh** (rekaman per kalimat dengan voice berbeda).
- Katalog, STATUS.md, dan impor metrik bisa dipilah per akun.

## Bukan tujuan

- Carousel Ulik Malam (menyusul).
- Mengubah tampilan atau isi video Ulik Silam. Semua proyek lama harus terender identik.
- Memecah pustaka aset. Pustaka tetap satu; musik dan SFX horor bisa dipakai kedua akun.

## Prinsip

- **Bawaan = Ulik Silam.** Proyek tanpa kolom `akun` dianggap `ulik-silam`, jadi 81 proyek lama tidak perlu disentuh.
- **Akun dipilih sekali per render.** `siapkan.mjs` membaca akun dari `proyek.yaml` (atau baris `Akun` KONSEP.md), lalu memasang merek dan komponen yang sesuai. Komponen tidak membaca akun di banyak tempat; perbedaan dikumpulkan di modul merek dan di beberapa komponen varian.
- **Data dulu, komponen kemudian.** Perbedaan yang berupa nilai (warna, huruf, ukuran, jeda, efek bawaan) masuk token merek; hanya perbedaan bentuk (sampul, kartu, label) yang menjadi komponen varian.

## Desain

### 1. Merek per akun (`merek/`)

```
merek/
  ulik-silam/   (isi merek/ sekarang dipindah ke sini, tanpa perubahan)
  ulik-malam/   tokens.json, identitas.json, VERSION, README.md, font/, logo/
```

- `merek/ulik-malam/` diisi dari sistem desain Ulik Malam: `tokens.json`, logo (`nyala-pucat-tulang.svg`, `nyala-pucat-pekat.svg`, `wordmark-tulang.svg`, `wordmark-pekat.svg`, `avatar.svg`), font woff2 dari @fontsource (IM Fell English 400 normal dan italic, Oswald 500 dan 600, Archivo 500, 700, 800) beserta lisensi OFL.
- `identitas.json` Ulik Malam memuat tagline, handle `ulik.malam`, jenis cerita (pengganti lapisan), aturan suara, batas seram, aturan seri, dan `sistemDesain` (url, versi, tanggal cek), sama polanya dengan Ulik Silam.
- Satu fungsi `dirMerek(akun)` (di `paket/video/alat/lib.mjs` dan dipakai katalog) menggantikan semua jalur `merek/...` yang ditulis langsung.
- `CLAUDE.md`: langkah "bandingkan `merek/VERSION`" berlaku per akun, dengan URL sistem desain masing-masing.

### 2. Akun di proyek

- `proyek/<slug>/proyek.yaml`: kolom baru `akun: ulik-malam` (tidak ada = `ulik-silam`).
- Kolom `merek` tetap mencatat versi merek yang dipakai, sekarang versi merek akunnya.
- `scripts/impor-ide.py` dan `impor-lama.py` mengisi `akun` dari baris `Akun` KONSEP.md bila ada.
- `scripts/buat-status.py`: STATUS.md dikelompokkan per akun (dua tabel), batas "2 proyek di tahap Aset dan Rakit" tetap dihitung gabungan.
- Slug Ulik Malam diawali `malam-` (dari skill), sehingga mudah dibedakan di folder.

### 3. Pengurai KONSEP.md (`paket/urai-konsep`)

Akun dikenali dari judul dokumen `# Konsep Ulik Malam:` atau baris ringkasan `Akun`. Untuk Ulik Malam:

- Judul `# Konsep Ulik Malam: <Seri> - Episode <n>` diterima.
- `Lapisan` tidak diwajibkan dan tidak diisi otomatis (tidak jatuh ke "Sejarah"). Baris `Jenis cerita` wajib: `Legenda`, `Urban Legend`, `Kisah Nyata`, atau `Rekaan`.
- Baris wajib tambahan: `Seri`, `Episode` (`<n> dari <N>`), `Kata kunci` (harus tertulis di `Judul`). Baris `Warna seri`, `Motif bunyi`, `Template` dibaca bila ada.
- `## Kartu penutup` menggantikan `## Kartu Ulikan` di urutan bagian wajib: `**Jenis:** Bersambung | Jejak`, `**Teks:**`, `**Sumber:**` (wajib untuk Jejak). Bersambung tidak boleh di episode terakhir; Jejak tidak boleh di episode yang belum terakhir.
- Penanda baru di kolom visual: `**Bunyi kunci**` (bersama `**Momen hening**`) dan `**Penampakan**`. Adegan `**Bunyi kunci**` wajib ber-Narasi `-` dan punya Teks layar.
- Dialog di kolom Narasi berformat `Nama: "kalimat"`; dibaca sebagai `dialog: [{ tokoh, teks, posisi }]` per adegan dan tidak dihitung sebagai kata narator.
- `### Dialog tokoh` dibaca (tabel `| Adegan | Tokoh | Kalimat | Arahan suara |` dan baris `**Voice <Tokoh>:**`); kalimatnya harus cocok dengan dialog di naskah.
- `**Sampul · Adegan dasar:**` + blok kode dibaca sebagai `promptSampul`.
- Perkiraan durasi Ulik Malam memakai kpm 125–130 dan menambah durasi adegan bunyi kunci dari kolom Waktu.
- Peringatan: baris pertama caption tidak menyatakan jenis cerita; kata "kisah nyata" muncul di caption atau judul padahal jenisnya bukan Kisah Nyata.
- Proyek Ulik Silam tidak berubah perilakunya (uji: `npm run urai -- --semua` hasilnya sama dengan sebelum perubahan).

### 4. Komposisi video (`paket/video`)

**Token merek.** `src/lib/merek.ts` menjadi dua set token (`MEREK_SILAM`, `MEREK_MALAM`) dengan bentuk sama (`WARNA`, `HURUF`, `TIPE`, `ZONA`, `ADEGAN`, `KARTU`, dan seterusnya) dan `pasangMerek(akun)` yang mengganti ekspor `let` seperti pola `pasangSetelan`. `pasangData()` memanggil `pasangMerek` lebih dulu. Ulik Malam: latar `#0C0D10`, tinta `#E4E1D9`, aksen kata kunci `#E8574C` (bara-teks), garis `#2E3238`, tanpa `pelita`.

**Font.** `src/lib/font.ts` memuat daftar font per akun. `siapkan.mjs` (`salinMerek`) menyalin font dan logo dari `merek/<akun>/`.

**Bawaan efek per akun.** Ulik Malam: vinyet tepi gelap selalu menyala (`tepi-gelap` 0,85) dan `BUTIRAN_FILM` bawaan 1 (setara `derau` 0,06). Setelan proyek tetap bisa menimpanya.

**Komponen varian Ulik Malam:**

| Komponen | Ulik Silam (tetap) | Ulik Malam (baru) |
| --- | --- | --- |
| Label awal video | `LabelLapisan` | `LabelSeri`: `NAMA SERI - EPISODE N` (gaya `label`, tinta), 3 detik, tanpa label lapisan |
| Teks layar | Cormorant italic | IM Fell English italic (`kutipan`); "Sebelumnya: ..." di adegan 1 |
| Subtitle | kata kunci `pelita` | kata kunci `bara-teks`; dialog tampil `Nama: "kalimat"` dengan nama dalam `tinta-redup` |
| Kartu akhir | `KartuUlikan` | `KartuPenutup` jenis Bersambung (`BERSAMBUNG - EPISODE N+1`, kalimat pengait, nama seri) atau Jejak (JEJAK, teks, sumber, nama seri); garis bara 96 × 4, tanpa kotak, tanda Nyala Pucat 120 px dengan pendar |
| Sampul | label lapisan + Cormorant + logo | label seri (`label-seri`) + judul Oswald kapital 124/124, maks. 3 baris, kata kunci `bara-teks`, tanpa logo dan tanpa label lapisan |
| Tanda | Mata Nyala | Nyala Pucat |

Komponen dipilih di `Video.tsx` dan `Sampul.tsx` lewat `AKUN` dari data proyek, satu percabangan per komponen.

**Data proyek.** `DataProyek` ditambah `akun`, `seri` (`{ nama, episode, total }`), `jenisCerita`, `kataKunci`, `kartuPenutup` (`{ jenis, teks, sumber }`). `bagianSeri` lama (Part n) tetap untuk Ulik Silam.

### 5. Adegan bunyi kunci (adegan tanpa narasi)

Pilihan:

- **A. Adegan tersendiri tanpa narasi (dipilih).** Sesuai skill: adegan bertanda `**Bunyi kunci**`, Narasi `-`, Teks layar berisi kata bunyi. Durasi adegan = panjang SFX bunyi kunci di tabel Efek suara (dibatasi 1,5–4 detik; cadangan: rentang kolom Waktu). Tanpa subtitle; Teks layar tampil selama adegan; musik turun seperti adegan hening.
- B. Sisipan di tengah narasi (`SISIP_JEDA` yang sudah ada). Tidak butuh adegan baru, tetapi posisinya harus diatur tangan per proyek dan teks bunyi belum bisa tampil selama jeda.

Perubahan untuk A: `siapkan.mjs` tidak menuntut rekaman narasi untuk adegan ber-Narasi `-`; `lini.ts` memakai durasi SFX; alat `potong-narasi` melewati adegan ber-Narasi `-` saat memetakan paragraf ke adegan (skill diperbarui: blok `### Narasi lengkap (ElevenLabs)` tidak memuat baris pengganti untuk adegan ini). `SISIP_JEDA` tetap tersedia untuk kasus khusus.

### 6. Dialog tokoh

- Narator merekam per babak seperti biasa; kalimat dialog **tidak** ada di blok narator.
- Setiap kalimat dialog direkam terpisah dengan voice tokohnya, disimpan `narasi/dialog/adegan-<nn>-<k>.mp3` (k = urutan dialog di adegan itu).
- Alat baru `npm run alat -- dialog <slug>`: untuk adegan yang memuat dialog, menyusun `narasi/potongan/adegan-<nn>.wav` dari potongan narator dan rekaman dialog sesuai urutan di kolom Narasi, dengan jeda 0,3 detik, lalu menyamakan kerasnya (−24 LUFS seperti potongan narator).
- Aturan skill: dialog berada di awal atau akhir narasi adegan, atau menjadi isi adegan sendiri, agar potongan narator tidak perlu dibelah. Dialog di tengah kalimat narator ditolak validasi.
- Subtitle: potongan dialog menjadi potongan subtitle sendiri, waktunya dari panjang rekaman dialog.

### 7. Katalog (`aplikasi/katalog`)

Satu katalog untuk kedua akun. Contoh tampilan yang sudah disetujui ada di kanvas "Alternatif Logo Ulik Malam", halaman **Katalog Ulik Malam** (papan "Katalog · Halaman seri" dan "Katalog · Papan (akun Ulik Malam)").

**Pemilih akun dan tema.**

- Header memuat pemilih **Semua · Ulik Silam · Ulik Malam**; pilihan disimpan di `localStorage` dan alamat (`?akun=`).
- Tema katalog mengikuti akun: `gaya.css` menimpa variabel warna dan huruf lewat `[data-akun="ulik-malam"]` (Pekat; Archivo untuk antarmuka, Oswald untuk judul, IM Fell English untuk nama aplikasi). Semua dan Ulik Silam memakai tema sekarang.
- Menu baru **Seri** (hanya tampil bila akun Ulik Malam atau Semua).

**Papan produksi.**

- Kolom tahap tetap (`Bank ide`, `Brief`, `Naskah terverifikasi`, `Aset`, `Rakit & render`, `Tayang`, `Evaluasi`).
- Kartu proyek Ulik Malam: sampul mini (potongan 3:4), `NAMA SERI · EP n/N`, judul Oswald kapital, pil jenis cerita, pilihan tahap. Kartu Ulik Silam tidak berubah; di "Semua", setiap kartu diberi lencana akun.
- Saringan seri di kanan atas (akun Ulik Malam).
- Kolom `Aset` dan `Rakit & render` menampilkan batas gabungan kedua akun (`gabungan kedua akun: n/2`).
- Ide seri yang belum punya proyek episode tampil sebagai kartu di `Bank ide` (dibaca dari `seri/`).

**Katalog konsep.** Saringan `Akun`; untuk Ulik Malam, `Lapisan` diganti `Jenis cerita`, ditambah `Seri` dan tampilan "per seri" (episode dikelompokkan dan diurut nomor episode).

**Halaman Seri (baru).** `#/seri` (daftar seri) dan `#/seri/<slug-seri>`:

- Kepala: nama seri, pil jenis cerita, template, jumlah episode, sudut pandang, contoh warna suasana, motif bunyi; tombol "Buka SERI.md" dan "Episode baru" (membuat `proyek/<slug>/proyek.yaml` tahap Bank ide dengan `akun` dan `seri`).
- Tabel episode: nomor, judul dengan kata kunci merah, tahap, durasi render, tingkat penampakan, kartu penutup, tayangan TikTok.
- Rencana seri: aturan inti, lalu per episode babak, isi, cliffhanger, detail tersembunyi, dan tingkat penampakan (titik membesar).
- Grid profil: sampul semua episode (render terakhir atau pratinjau komponen) dalam potongan 3:4, terbaru di kiri.
- Konsistensi antarepisode: deskripsi tokoh baku sama, motif bunyi ada di setiap episode, penampakan sesuai rencana, kartu Bersambung/Jejak sesuai urutan, warna suasana seragam di prompt, kata kunci berbeda.
- Deskripsi playlist dan hashtag seri.

**Halaman konsep (per episode, Ulik Malam).**

| Tab | Perubahan |
| --- | --- |
| Ringkasan | Blok Seri: nama seri (tautan ke halaman Seri), episode, jenis cerita, kata kunci, template |
| Naskah | Lencana adegan **Bunyi kunci**, **Penampakan**, **Dialog**; **peta kail** sebagai garis waktu dengan tanda bila ada rentang lebih dari 15 detik tanpa kail |
| Audio | Dialog tokoh dan status rekaman per kalimat; motif bunyi |
| Ulikan dan caption | Menjadi **Kartu penutup dan caption**: pratinjau Bersambung/Jejak; cek baris pertama caption menyatakan jenis cerita |
| Verifikasi | Pakem dan sumber sesuai jenis cerita |
| Aset | Folder `narasi/dialog/` dan prompt sampul dasar |
| Render | Video dan sampul dengan komponen Ulik Malam; garis potong 3:4 tetap untuk TikTok |

**Pustaka.** Tetap satu; saringan "dipakai di akun" (dihitung dari proyek yang memakai aset itu).

**Alat.** "Rakit dialog" ditambahkan; alat lain memakai merek akun proyek.

**Identitas.** Pemilih akun; untuk Ulik Malam menampilkan token, logo Nyala Pucat, aturan seri dan sampul, ringkasan aturan cerita, dan status sinkron dengan sistem desain Ulik Malam.

**Tahap pengerjaan.** Tahap 1 (wajib untuk episode pertama): pemilih akun, saringan, lencana, kartu Papan Ulik Malam, tab konsep yang berubah, Render, Identitas, Alat. Tahap 2: halaman Seri, peta kail visual, tema per akun, saringan Pustaka.

### 7a. Rencana seri di repo (`seri/`)

```
seri/<slug-seri>/
  SERI.md     rencana seri dari Tahap S skill ulik-malam-konsep
  seri.yaml   nama, slug, jenis, template, jumlah, sudut pandang, warna, motif bunyi, tokoh baku, status
```

- `proyek.yaml` episode memuat `seri: <slug-seri>` dan `episode: n`.
- Katalog membaca `seri/` untuk halaman Seri dan kartu ide di Papan; skrip `buat-status.py` menampilkan seri di STATUS.md (bagian Ulik Malam).
- Skill ulik-malam-konsep menyimpan hasil Tahap S ke `seri/<slug-seri>/` bila bekerja di repo (Claude Code), atau menyerahkan `SERI.md` di chat.

### 8. Metrik

`scripts/impor-metrik.py` menerima `--akun` (bawaan `ulik-silam`) dan hanya memetakan video ke proyek akun itu; ekspor TikTok dan YouTube Studio diambil per akun. `data/metrik/<tanggal>/` diberi subfolder per akun untuk impor berikutnya.

### 9. Skill dan dokumentasi

- Pindahkan `docs/skill-baru/ulik-malam-konsep/SKILL.md` ke `.claude/skills/ulik-malam-konsep/SKILL.md`, lalu hapus salinan di `docs/` (dan folder kosong `.claude/skills/ulik-malam-konsep` yang sudah dibuat).
- `ulik-malam-konsep`: sesuaikan bagian bunyi kunci (tanpa baris pengganti di blok ElevenLabs) dan dialog (hanya di awal atau akhir narasi adegan, atau adegan sendiri).
- `pov-produksi`: kenali `akun`; daftar periksa Ulik Malam (tanpa label lapisan, kartu penutup sesuai posisi episode, bunyi kunci, dialog, sampul seri); langkah "Rakit dialog".
- `CLAUDE.md` dan `README.md`: struktur `merek/<akun>/`, kolom `akun`, preferensi tetap per akun (Ulik Malam: tanpa merah jenuh di ilustrasi, tanpa logo di sampul, satu merah per layar).

## Pemeriksaan keberhasilan

1. Semua proyek Ulik Silam: `npm run urai -- --semua` sama dengan sebelum perubahan; tiga proyek acuan (`pov-kuyang-malam-persalinan`, `pov-buruh-minyak-sangasanga`, `narasi-perpindahan-kayan-miau-baru-part-2`) dirender ulang dan dibandingkan frame demi frame di beberapa titik (perbedaan piksel 0).
2. Proyek contoh `malam-kos-putri-2-ketukan` (KONSEP.md uji dari skill, aset tiruan) lolos validasi, terender dengan label seri, satu adegan bunyi kunci, satu dialog, dan kartu Bersambung; sampul TikTok dan YouTube terender sesuai kanvas "Fokus · Penanda A".
3. Katalog: pemilih akun, Papan dan halaman Seri sesuai contoh di kanvas, halaman Identitas Ulik Malam, dan tab Render berjalan.

## Diputuskan Claude (perlu dikonfirmasi Rafi)

- Merek dipindah ke `merek/ulik-silam/` (bukan dibiarkan di akar) supaya simetris; risikonya hanya jalur, diuji lewat pemeriksaan keberhasilan 1.
- Bunyi kunci memakai adegan tersendiri (pilihan A), sesuai skill.
- Dialog dibatasi di awal atau akhir narasi adegan.
- Carousel Ulik Malam ditunda.
