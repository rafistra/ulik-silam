# Rancangan: video gabungan seri (TikTok)

Tanggal: 2026-12-10 · Status: draf, menunggu persetujuan Rafi

## Maksud

Seri di kedua akun (Ulik Silam, misalnya Sehelai Sarung 5 bagian; Ulik Malam, misalnya Tali Pocong 3 episode) tayang bagian per bagian di TikTok dan YouTube Shorts. Setelah seri tamat, Rafi mengunggah **satu video gabungan hanya di TikTok** lalu memasukkannya ke playlist. Sasarannya **penonton baru** yang ingin menonton dari awal sampai tamat sekaligus. YouTube tetap per bagian; tidak ada versi gabungan di sana.

Ini pola tetap untuk seri ke depan, jadi dibangun sebagai fitur repo, bukan rakitan sekali jalan.

## Tujuan

- Satu perintah membuat video gabungan dari proyek-proyek bagian yang sudah tayang, tanpa membuat aset kreatif baru.
- Terasa seperti satu cerita bersambung, bukan lima unggahan ulang yang ditempel (pilihan **B · Bab bersambung**, dipilih Rafi):
  - Label lapisan (Ulik Silam) atau label seri (Ulik Malam) hanya tampil di awal video gabungan.
  - Kartu Ulikan (Ulik Silam) atau kartu penutup (Ulik Malam: Bersambung/Jejak) hanya di akhir bagian terakhir. Bagian lain berakhir dengan pudar ke gelap, musik ikut memudar.
  - Di antara bagian ada **kartu bab** singkat bergaya merek akun, misalnya `BAGIAN 2 DARI 5` / Tujuh Hari / Surabaya, 1979 (Ulik Malam: `EPISODE 2 DARI 3` / judul episode / nama seri).
  - Kalimat pengingat di awal tiap bagian tetap ada (jadi pembuka bab). Isi narasi tidak diubah.
  - Ulik Malam: Teks layar "Sebelumnya: …" di adegan 1 episode 2 dan seterusnya disembunyikan, karena penonton baru saja menonton episode sebelumnya.
- Memakai pipeline yang sudah ada: komposisi bersama `paket/video` dirender per bagian dalam **mode gabungan**, lalu disambung (pendekatan 2, dipilih Rafi).
- Hasil satu berkas MP4 9:16, audio dinormalkan sekali ke −16 LUFS (puncak −1,5 dBTP) seperti render biasa, plus sampul TikTok.

## Bukan tujuan (versi pertama)

- Versi YouTube.
- Mengubah gaya cerita (misalnya POV "kamu" menjadi orang ketiga). Rafi membuka kemungkinan ini untuk nanti; rancangan menyisakan tempatnya (lihat "Perluasan: gaya cerita baru"), tetapi versi pertama hanya membangun mode **asli** (narasi persis seperti yang tayang).
- Musik yang menyambung mulus antarbagian (pendekatan 3, ditolak karena perlu merombak komposisi).
- Tombol render gabungan di katalog. Versi pertama lewat baris perintah; katalog cukup menampilkan proyek gabungan di Papan dan STATUS seperti proyek lain.

## Anti-tujuan (gagal walau secara teknis jalan)

- Video bagian lain berubah. Mode gabungan hanya aktif bila diminta; render biasa harus identik (uji kesamaan pov-produksi 2.6).
- Isi menyimpang dari KONSEP.md yang disetujui (narasi, teks layar, kartu Ulikan dipotong atau ditulis ulang diam-diam).
- Label Rekaan hilang dari video gabungan. Label tetap tampil di awal, sama seperti setiap video (aturan CLAUDE.md: label Rekaan tidak disembunyikan).
- Pembuka 3 detik pertama dibuang untuk judul atau kartu pembuka: bagian 1 langsung dimulai seperti aslinya, karena hook di detik awal menentukan jangkauan TikTok.

## Batasan

- Komposisi `VideoUlikSilam` menyimpan setelan, merek, dan daftar adegan sebagai keadaan modul per proyek (`pasangData`, `pasangSetelan`, `pasangMerek`). Karena itu satu render hanya untuk satu proyek; penggabungan dilakukan sesudah render.
- Setiap render memakai folder aset proyeknya sebagai `--public-dir` (Remotion menyalin folder itu; ±0,5 GB per bagian). Folder aset bagian hanya dibaca, tidak ditulis, kecuali simpanan mesin di `$ASET_DIR/_cache/`.
- Bagian lama (misalnya Sehelai Sarung 1–3) akan dirender ulang dengan kode terbaru, jadi tampilannya bisa sedikit berbeda dari yang tayang (contoh yang disengaja: Sumber kartu kini miring). Setiap bagian dicek di titik pentingnya sebelum digabung.
- Durasi gabungan bisa ±10–15 menit; batas unggah TikTok jauh di atas itu. Render ±10 menit per bagian.
- Rafi di Windows; ffmpeg lewat `paket/video/ffmpeg.mjs`.

## Pendekatan yang dipertimbangkan

1. **Tempel video yang sudah tayang (ffmpeg saja).** Tercepat, tetapi label lapisan/seri sudah tercetak di awal tiap bagian sehingga B tidak tercapai, dan tidak bisa ganti gaya narasi. Ditolak.
2. **Render ulang tiap bagian dalam mode gabungan, lalu sambung.** Memenuhi B, memakai komposisi yang ada dengan sedikit bendera, dan membuka jalan untuk narasi pengganti per bagian. Biaya: waktu render setara semua bagian, perubahan kode sedang. **Dipilih Rafi.**
3. **Satu komposisi besar berisi semua bagian.** Paling mulus, tetapi perlu merombak keadaan modul dan berisiko mengubah semua video. Ditolak.

## Rancangan

### Proyek gabungan

Video gabungan adalah proyek tersendiri, mengikuti preseden Carousel (format lain dengan berkas isinya sendiri):

- `proyek/gabungan-<slug-seri>/proyek.yaml`, misalnya `proyek/gabungan-sehelai-sarung/`:
  - `format: Gabungan`, `akun` (sama dengan semua bagian), `judul`, `slug`, `tahap`, `platform: ["TikTok"]`, `render`, `tanggal_render`, `tautan`, `metrik`, `sampul` seperti proyek biasa.
  - `bagian`: daftar slug proyek bagian **berurutan**, misalnya `[pov-3600-detik, pov-7-hari, pov-satu-malam, pov-satu-musim, pov-20-tahun]`. Ini sumber kebenaran keanggotaan dan urutan; tidak perlu `seri.yaml` untuk Ulik Silam.
- `proyek/gabungan-<slug-seri>/GABUNGAN.md`: isi yang dibaca mesin dan bahan unggah:
  - Tabel kartu bab: nomor, teks baris utama (judul bagian), baris kedua (tempat dan tahun). Kartu bab bagian 1 tidak ditampilkan (lihat di bawah), tetapi barisnya tetap ada untuk daftar bab di caption.
  - Judul TikTok, caption (dengan daftar bab; untuk lapisan Rekaan wajib menyebut kisahnya rekaan), hashtag.
  - Judul sampul (nama seri), kata kunci sampul (Ulik Malam), dan latar sampul (Ulik Silam).
  - Isinya ditulis bersama Rafi saat menyiapkan gabungan (diambil dari `SERI.md`/`seri.yaml` dan judul tiap bagian), bukan dikarang di produksi.
- `STATUS.md` dan Papan katalog menampilkan proyek gabungan seperti proyek lain (tahap Aset → Rakit & render → Tayang). Proyek gabungan tidak dihitung dalam batas 2 proyek di tahap Aset dan Rakit & render, karena tidak ada aset kreatif baru yang dibuat (keputusan bisa diubah Rafi).

### Mode gabungan di komposisi

`siapkan(slug, { gabungan })` menerima `gabungan = { posisi: 'awal' | 'tengah' | 'akhir' | 'tunggal' }` dan menaruhnya di `data.gabungan`. Tanpa opsi ini, data dan render persis seperti sekarang.

Di `Video.tsx` dan `lini.ts`:

| Unsur | awal | tengah | akhir |
| --- | --- | --- | --- |
| Label lapisan / label seri di adegan 1 | tampil | tidak | tidak |
| Ulik Malam: Teks layar "Sebelumnya: …" di adegan 1 | (tidak ada) | disembunyikan | disembunyikan |
| Kartu Ulikan / kartu penutup | tidak | tidak | tampil |
| Penutup bagian | pudar ke `latar` | pudar ke `latar` | kartu seperti biasa |

- **Pudar akhir** menggantikan kartu: `total = kartuMulai + PUDAR_GABUNGAN` (bawaan 30 frame = 1 dtk). Ilustrasi/klip adegan terakhir tetap bergerak dan memudar ke `latar`; musik cue terakhir sudah memudar 1 dtk di `lini.total`, jadi ikut otomatis. SFX dipotong di `total`.
- Ulik Malam, posisi akhir: kartu Jejak (episode terakhir) tampil seperti biasa; kartu Bersambung di episode lain tidak pernah tampil di gabungan.
- **Masuk bagian 2 dan seterusnya** (posisi tengah dan akhir): adegan 1 masuk dari `latar` selama 0,4 dtk (bukan potongan langsung), supaya sambungan kartu bab → bagian tidak berkedip. Bagian 1 tetap mulai persis seperti yang tayang. *(Keputusan Claude, bisa diubah Rafi.)*
- **Lapisan berbeda antarbagian:** label hanya di awal berlaku bila semua bagian berlapisan sama. Bila lapisan sebuah bagian berbeda dari bagian sebelumnya, label lapisannya tampil lagi di adegan 1 bagian itu, supaya label Rekaan tidak pernah hilang. *(Keputusan Claude, bisa diubah Rafi.)*
- Setelan per bagian (`setelan.json`) tetap dipakai apa adanya.

### Kartu bab

Komposisi baru `KartuBab` (Remotion, 1080 × 1920, 30 fps), dirender sekali per sambungan:

- Durasi bawaan 2,0 dtk: masuk 0,3 dtk dari `latar`, tahan, keluar 0,3 dtk ke `latar`. Tanpa suara (sambungan sudah diapit pudar musik); bisa diubah lewat konstanta.
- Isi bertumpuk rata kiri, ditengahkan tegak di zona aman (kiri 72, kanan 180, atas 200, bawah 460), di atas `latar` polos, tanpa logo. Sesuai mockup yang disetujui Rafi (artifact "Mockup sampul dan kartu bab video gabungan seri"):
  - Ulik Silam: penanda `BAGIAN N DARI M` (gaya `label`, `pelita`), judul bagian dalam gaya `judulSampul` (Cormorant Garamond 600, 104 px, `tinta`; biasanya sama dengan judul sampul bagian itu), tempat dan tahun (`keterangan`, `tintaRedup`).
  - Ulik Malam: garis bara 96 × 4, `EPISODE N DARI M` (gaya `label`, `tinta`), judul episode dalam gaya `judulSampul` (Oswald kapital 124 px, `tinta`, tanpa kata merah), nama seri (`keterangan`, `tintaRedup`). Tanpa logo (logo Ulik Malam hanya di kartu Bersambung dan Jejak).
- Token hanya dari `merek/<akun>/` lewat `src/lib/merek.ts`; tidak ada nilai baru yang ditanam.
- Kartu bab hanya disisipkan **sebelum bagian 2 dan seterusnya**. Bagian 1 langsung dimulai.

### Alat `gabung`

`npm run gabung -- <slug-gabungan>` (skrip `paket/video/gabung.mjs`):

1. Baca `proyek.yaml` dan `GABUNGAN.md` proyek gabungan; cek semua bagian ada, akunnya sama, dan asetnya lengkap (`--cek` setiap bagian). `--cek` pada `gabung` hanya melaporkan.
2. Render tiap bagian dengan mode gabungan ke `$ASET_DIR/proyek/<slug-gabungan>/render/bagian/<NN>-<slug-bagian>-mentah.mp4` (tanpa normalisasi). Bagian yang berkas segmennya lebih baru dari aset dan kode terakhir boleh dilewati dengan `--lanjut`, supaya render yang terputus tidak diulang dari nol.
3. Render kartu bab ke `.../render/bagian/bab-<NN>.mp4` (dengan trek audio senyap 48 kHz stereo agar penyambungan rapi).
4. Normalkan audio **tiap segmen bagian** ke −16 LUFS (puncak −1,5 dBTP) seperti setiap bagian saat tayang, karena satu penguatan untuk seluruh video tidak meratakan kenyaringan antarbagian. Lalu sambung semua segmen berurutan dengan ffmpeg (concat dengan encode ulang video h264 CRF 18 dan audio, karena parameter segmen bisa berbeda), dan ukur hasil akhirnya: integrated ±1 LU dari −16 dan puncak ≤ −1,5 dBTP, bila tidak, satu lintasan loudnorm terakhir. *(Keputusan Claude, bisa diubah Rafi.)* Hasil: `.../render/<slug-gabungan>-<tanggal>-<versi>.mp4` plus `-mentah.mp4`.
5. Cetak ringkasan: durasi total, titik mulai tiap bab (untuk caption), ukuran berkas.

Pilihan lain: `--bagian=3` untuk merender ulang satu bagian saja, `--sampul` untuk sampul TikTok.

### Sampul

Sampul TikTok memakai komposisi `Sampul` yang ada dengan gambar salah satu bagian (`sampul: {"bagian": "<slug>", "adegan": n, "tiktok": {...}}` di proyek.yaml gabungan; bawaan bagian 1 dengan adegan dan posisi sampulnya). Rafi memilih **sampul "seri lengkap"** (opsi A di mockup), bukan sampul bagian 1 apa adanya, supaya penonton baru langsung tahu ceritanya tuntas dalam satu video:

- **Ulik Silam:** label lapisan seperti biasa (label Rekaan tetap tampil); baris di atas judul `SERI LENGKAP · M BAGIAN` (gaya `label`, `pelita`) lalu `· <latar>` (`keterangan`, `tintaRedup`); judul = nama seri (misalnya "Sehelai Sarung"); tanda logo seperti biasa.
- **Ulik Malam:** label seri diganti `SERI LENGKAP · M EPISODE`; judul = nama seri kapital (misalnya "TALI POCONG") dengan satu kata kunci `bara-teks` (misalnya POCONG); tanpa logo, tanpa label lapisan.
- Karena itu mode gabungan juga harus menimpa penanda bagian/seri, latar, judul, dan kata kunci di komposisi `Sampul`. Nilainya dari `GABUNGAN.md` (judul sampul, kata kunci, latar) dan jumlah `bagian`.
- Label di dalam video tidak berubah: Ulik Silam tetap label lapisan, Ulik Malam tetap `NAMA SERI - EPISODE 1` di awal, sejalan dengan kartu bab `EPISODE 2 DARI M` sesudahnya.

### Perluasan: gaya cerita baru (tidak dibangun di versi pertama)

Bila nanti Rafi ingin narasi orang ketiga:

- Teks narasi pengganti per bagian dan adegan ditulis lewat skill genre (misalnya `narasi-sejarah`) di `GABUNGAN.md`, bagian `## Narasi pengganti`, dengan nomor `bagian.adegan`.
- Rekaman pengganti di `$ASET_DIR/proyek/<slug-gabungan>/narasi/bagian-NN/adegan-NN.<ext>`.
- Mode gabungan menerima `narasi: 'pengganti'`: subtitle dari teks pengganti, rekaman dari folder gabungan (disalin ke simpanan render bagian sebelum render, karena `--public-dir` satu folder). Gambar, SFX, musik, setelan tetap dari bagian.

Rancangan versi pertama tidak boleh menutup jalan ini: data narasi per adegan harus bisa ditimpa dari luar `KONSEP.md` bagian.

### Pemeriksaan sebelum tayang

- Uji kesamaan pov-produksi 2.6 (Kayan part 2: durasi 5.306 frame, still tidak berubah) karena `paket/video` diubah; render biasa satu proyek Ulik Silam dan satu Ulik Malam tidak berubah.
- Di video gabungan: label hanya di awal; setiap sambungan pudar → kartu bab → bagian berikut tanpa kedip atau letupan audio; kartu Ulikan/Jejak hanya di akhir; kenyaringan rata antarbagian.
- Ditonton di ponsel sebelum unggah, seperti video biasa.

### Dokumentasi

- `pov-produksi`: bagian baru "Gabungan seri" (kapan dibuat, `GABUNGAN.md`, perintah `gabung`, pemeriksaan). Ingatkan Rafi mengunggah ulang skill ke claude.ai.
- `README.md` repo: satu baris perintah `gabung`.
- `SERI.md`/`seri.yaml`: catat slug proyek gabungan setelah tayang.

## Diserahkan ke pembangun

- Nama berkas, struktur kode, dan cara meneruskan `gabungan` dari `gabung.mjs` ke `render.mjs`/Remotion props.
- Detail tata letak kartu bab dalam batas token merek.
- Cara mendeteksi segmen yang sudah mutakhir untuk `--lanjut`.
- Format persis tabel di `GABUNGAN.md` dan pengurainya.
