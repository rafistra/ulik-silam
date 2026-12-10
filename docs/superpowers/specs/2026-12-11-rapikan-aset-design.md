# Rapikan aset di katalog

Tanggal: 11 Desember 2026. Mockup: https://claude.ai/artifact/MRxeq7sqK1HFvkWSvzX4RC (artboard "Versi 2 · Rapikan folder aset").

## Maksud

Katalog akan menjadi studio tempat Rafi membuat video berikutnya. Langkah pertama yang dibangun adalah langkah yang paling menyita waktu di tahap Aset: merapikan berkas.

Kebiasaan Rafi sekarang:

1. Membuat aset di Gemini, ElevenLabs, dan Suno.
2. Menaruh semuanya ke subfolder yang sesuai jenisnya di folder aset proyek, dengan nama berkas apa adanya. Ilustrasi ke `ilustrasi/`, narasi ke `narasi/`, dan seterusnya.
3. Meminta Claude mencocokkan tiap berkas dengan adegan, babak, cue, atau SFX-nya, lalu mengganti namanya ke nama baku yang dicari komposisi.

Fitur ini mengambil alih langkah 3 di tab Aset. Studio menebak pasangan tiap berkas, Rafi memeriksa dan mengoreksi, lalu semuanya diganti nama dengan satu klik. Untuk berkas yang sulit, terutama ilustrasi yang hanya bisa dikenali dari isinya, Rafi bisa meminta Claude memeriksa langsung dari katalog.

## Tujuan

- Tab Aset menampilkan semua berkas di folder aset yang belum bernama baku, masing-masing dengan pasangan tebakan dan alasannya.
- Tebakan pertama datang dari aturan, seketika dan tanpa kuota. Petunjuknya:
  - nama berkas;
  - teks prompt di manifest atau nama berkas;
  - judul lagu;
  - durasi;
  - urutan pembuatan.
- Tombol "Minta Claude memeriksa" menjalankan Claude Code lewat langganan Rafi.
  - Claude melihat isi gambar dan membandingkannya dengan KONSEP.md dan lembar karakter.
  - Claude hanya memberi tebakan, tidak pernah mengganti nama.
- Rafi bisa mengoreksi tiap pasangan, memilih satu dari beberapa varian, lalu menyimpan sekaligus.
- Rapikan terakhir bisa diurungkan.

## Bukan tujuan (versi pertama)

- **Membuat aset lewat API.** Tidak ada pemanggilan API berbayar: Rafi memilih tetap gratis.
- **Kotak jatuh per adegan.** Ini mockup versi 1. Rafi menaruh berkas ke folder secara berkelompok, bukan satu per satu.
- **Proyek carousel, peta, dan klip Flow.** Yang dicakup hanya `ilustrasi/adegan-NN.*` (gambar dan klip), sampul, dan lembar karakter. Cara merapikan berkas klip asli tetap seperti sekarang.
- **Pemeriksaan konsistensi seluruh ilustrasi sebelum render.** Ini memakai pola Claude yang sama, tapi dibuat sesudah fitur ini jalan.
- **Menyarankan aset dari pustaka.**

## Anti-tujuan (gagal walau secara teknis jalan)

- **Berkas hilang atau tertimpa.** Tidak ada berkas yang dihapus. Berkas baku yang sudah ada dan akan diganti dipindah ke `asli/` lebih dulu. Varian yang tidak dipilih juga dipindah ke `asli/`.
- **Nama diganti diam-diam.** Tidak ada penggantian nama tanpa Rafi menekan Simpan, termasuk hasil dari Claude.
- **Tebakan meyakinkan padahal salah.** Setiap pasangan menyebut alasannya. Tebakan yang lemah atau bertabrakan ditandai "cek" dan tidak ikut tersimpan sebelum dipilih.
- **Folder arsip `pov/` tersentuh.** Proyek lama yang asetnya masih di `pov/<slug>/public/` hanya dibaca. Rapikan menolak menulis ke sana, sesuai aturan pov-produksi.

## Batasan

- **Lingkungan:** katalog lokal di laptop Windows Rafi, dengan Node 24. Folder aset ada di `$ASET_DIR/proyek/<slug>/`, bawaannya `aset/` di repo.
- **Nama baku** mengikuti pov-produksi 2.3 dan pencarian di `aplikasi/katalog/server/data.mjs` (`asetProyek`) serta `paket/video/siapkan.mjs`:
  - `ilustrasi/adegan-NN.<png|jpg|webp|mp4|webm|mov|m4v>`
  - `ilustrasi/sampul.*`
  - `ilustrasi/lembar-<slug-tokoh>.*` (lihat Keputusan rinci 4)
  - `narasi/babak-N(-a|-b).*` atau `narasi/adegan-NN.*`
  - `narasi/dialog/adegan-NN-K.*` (Ulik Malam)
  - `musik/cue-N-<nama-cue-kebab>.*`
  - `sfx/sfx-NN-<bunyi-kebab>.*`
- **Ekstensi bebas**, jadi ekstensi asli dipertahankan.
- **Claude Code terpasang** (`claude`, versi 2.1.x) dan masuk dengan langganan Rafi. Pemanggilan Claude memakai kuota langganan itu; tidak ada kunci API.
- **Kedua akun** (Ulik Silam dan Ulik Malam) didukung. Aturan dialog dan adegan bunyi kunci hanya berlaku untuk Ulik Malam.

## Pendekatan yang dipertimbangkan

| Pendekatan | Isi | Untung rugi | Keputusan |
| --- | --- | --- | --- |
| A. API generator | Studio memanggil Gemini dan ElevenLabs lewat API, menyimpan hasil dengan nama baku | Paling cepat, mengurangi pengulangan gambar; berbayar per gambar | Ditolak: Rafi ingin gratis |
| B. Meja kerja per adegan | Tiap adegan punya prompt, acuan untuk diseret ke Gemini, dan kotak jatuh | Gratis, nama otomatis; tetap satu per satu | Ditolak: tidak cocok dengan kebiasaan menaruh berkelompok (mockup versi 1) |
| C. Rapikan folder: aturan + Claude Code | Studio memindai folder, menebak dengan aturan, Claude Code membantu yang sulit, Rafi memeriksa lalu menyimpan | Gratis (kuota langganan), cocok dengan kebiasaan; tebakan urutan bisa meleset tanpa Claude | **Dipilih** |

## Rancangan

### Alur di tab Aset

1. Rafi menaruh berkas ke subfolder yang sesuai jenisnya, dengan nama apa adanya.
2. Tab Aset menampilkan kotak "Rapikan folder aset": "N berkas belum bernama baku", lengkap dengan dua tombol, Simpan dan Pindai ulang.
3. **Ilustrasi** tampil sebagai kartu gambar. Isi tiap kartu:
   - gambar mini;
   - nama asli;
   - pilihan pasangan;
   - tanda yakin, tebakan, atau cek, beserta alasannya;
   - nama baku tujuan.
   Klik gambar membuka pembanding: gambar itu berdampingan dengan lembar karakter tokoh adegan tersebut serta adegan sebelum dan sesudahnya.
4. **Narasi, dialog, musik, dan SFX** tampil dalam tabel dengan kolom: tombol putar, nama asli, durasi, pilihan pasangan, dan alasan.
5. **Varian.** Kalau beberapa berkas mengarah ke slot yang sama, semuanya dikelompokkan sebagai varian, dan Rafi memilih satu. Varian lainnya akan dipindah ke `asli/`.
6. Tombol "Minta Claude memeriksa" (lihat bagian di bawah).
7. **Simpan** menerapkan semua pasangan yang dicentang, lalu tab Aset memuat ulang kelengkapan dan pratinjau.
   - Kalau ada narasi per babak yang berubah, muncul pengingat untuk menjalankan alat Potong narasi.
   - Kalau ada dialog Ulik Malam yang berubah, pengingatnya untuk Rakit dialog.
8. **Urungkan rapikan terakhir** mengembalikan setiap berkas ke nama dan tempat semula.

### Pindai

- **Folder yang dipindai** hanya tingkat teratas `ilustrasi/`, `narasi/`, `narasi/dialog/`, `musik/`, dan `sfx/`. Subfolder lain (`asli/`, `lembar/`, `acuan/`, `potongan/`, `elevenlabs/`, `dialog/narator/`) tidak dipindai.
- **Berkas liar** adalah berkas gambar, video, atau audio yang namanya tidak cocok dengan pola baku folder itu.
- **Selain itu diabaikan:** berkas `.json`, `.waktu.json`, `.words.json`, dan berkas tersembunyi.
- **Slot** diambil dari KONSEP.md lewat pengurai yang sama dengan siapkan, beserta keadaannya (sudah ada atau kurang):
  - adegan dan sampul;
  - lembar karakter dari tabel lembar karakter di konsep;
  - babak atau adegan narasi;
  - dialog `N-K` dengan teksnya;
  - cue beserta nama dan target durasinya;
  - SFX beserta nomor, bunyi, dan teks prompt Inggris-nya.
- **Adegan tanpa rekaman narasi** dikecualikan dari slot narasi: adegan bunyi kunci dan adegan yang isinya hanya dialog.

### Aturan cocok (tanpa Claude)

Setiap pasangan diberi tingkat keyakinan:
- **yakin:** ada petunjuk tegas;
- **tebakan:** dari urutan atau durasi;
- **cek:** ada bentrok, durasi janggal, atau tidak ada petunjuk.

Pasangan yakin dan tebakan sudah dicentang. Pasangan cek tidak dicentang sampai Rafi memilihnya.

| Folder | Petunjuk tegas (yakin) | Tebakan |
| --- | --- | --- |
| ilustrasi | Nomor adegan di nama (`adegan 7`, `07`, `scene-7`); kata `sampul`/`cover`; nama tokoh lembar karakter di nama | Urutan waktu dibuat (mtime) dipasangkan ke slot adegan yang masih kurang, berurutan |
| narasi | Manifest generator di folder yang sama (mis. `manifest.json` dengan `prompt`) atau teks di nama berkas cocok dengan teks narasi babak/adegan; awalan nomor (`vo_07_…`) | Urutan waktu ke slot yang kurang, lalu dicocokkan dengan perkiraan durasi dari jumlah kata (130–135 kpm) |
| narasi/dialog | Teks di nama/manifest cocok dengan kalimat dialog; nama tokoh + urutan | Urutan waktu dalam adegan |
| musik | Judul lagu (nama berkas Suno) mirip nama cue | Durasi terdekat dengan target cue |
| sfx | Kata-kata di nama berkas (ElevenLabs memakai teks prompt) tumpang tindih dengan prompt SFX atau nama bunyi, dengan selisih jelas dari kandidat kedua | — (tanpa petunjuk = cek) |

Tanda "cek" juga diberikan dalam keadaan berikut:
- urutan waktu bertentangan dengan petunjuk lain, misalnya gambar dibuat lebih dulu dari adegan sebelumnya yang sudah yakin;
- durasi narasi menyimpang lebih dari 40% dari perkiraan;
- slot tujuan sudah berisi berkas baku, sehingga penggantian harus disetujui.

### Minta Claude memeriksa

- **Cakupan:** berkas yang bertanda cek, atau pilihan Rafi: semua ilustrasi, atau berkas yang dicentang.
- **Cara jalan:** server katalog menjalankan Claude Code tanpa layar di akar repo, sebagai tugas latar dengan progres lewat `/api/peristiwa` yang sudah ada:
  ```
  claude -p <prompt> --output-format json --allowedTools Read,Glob
  ```
  Alatnya hanya baca, tanpa Edit, Write, maupun Bash.
- **Isi prompt** dibuat server:
  - slug dan path KONSEP.md;
  - daftar slot beserta deskripsi visual atau teksnya;
  - path berkas liar yang diperiksa;
  - path lembar karakter dan adegan yang sudah ada sebagai pembanding;
  - instruksi menjawab hanya JSON `[{ "berkas", "slot", "keyakinan": "yakin|tebakan|cek", "alasan", "catatan" }]`.
- **Validasi jawaban:** server memastikan setiap `berkas` ada di daftar dan setiap `slot` valid; yang lain dibuang. Hasilnya menggantikan tebakan aturan untuk berkas itu, dengan tanda "Claude" dan alasan dari Claude.
  - **Catatan** dari Claude ditampilkan di kartu, misalnya "warna sarung berbeda dari lembar".
- **Batas:** waktu habis 5 menit, ada tombol Batal, dan satu pemeriksaan per proyek dalam satu waktu.
- **Galat:** kalau `claude` tidak ditemukan, belum masuk, atau kuota habis, tombolnya nonaktif atau tugasnya gagal dengan pesan jelas. Tebakan aturan tetap utuh.

### Simpan dan urungkan

- **Pemeriksaan sebelum memindah:** server memeriksa seluruh rencana lebih dulu.
  - Setiap sumber masih ada.
  - Tidak ada dua berkas ke tujuan yang sama, kecuali varian yang memang dipilih satu.
  - Tujuan berada di folder aset proyek di `$ASET_DIR`, bukan di `pov/`.
  - Kalau ada satu saja yang gagal, tidak ada yang dipindah.
- **Urutan pemindahan:**
  1. Berkas baku lama yang akan diganti dipindah ke `<folder>/asli/<nama>-lama-<tanggal>.<ext>`.
  2. Varian yang tidak dipilih dipindah ke `<folder>/asli/` dengan nama aslinya; bila bentrok, diberi akhiran angka.
  3. Berkas terpilih diganti nama ke nama baku.
- **Catatan rapikan:** setiap pemindahan ditulis ke `$ASET_DIR/proyek/<slug>/_rapikan/terakhir.json` (dari, ke, waktu).
- **Urungkan** membalik catatan itu, asalkan berkas tujuannya belum berubah sejak disimpan.

### Tempat kode

- `aplikasi/katalog/server/rapikan.mjs`: pindai, rencana, simpan, urungkan, dan tugas Claude.
- `aplikasi/katalog/server/cocok.mjs`: aturan cocok sebagai fungsi murni, diuji dengan `node --test` memakai daftar nama berkas contoh dari proyek nyata (Gemini, ElevenLabs, Suno, jjcore).
- **Endpoint di `plugin.mjs`:**
  - `GET /api/proyek/:slug/rapikan`
  - `POST /api/proyek/:slug/rapikan`
  - `POST /api/proyek/:slug/rapikan/claude`
  - `POST /api/proyek/:slug/rapikan/urungkan`
- **Tampilan** di komponen `Aset` di `aplikasi/katalog/src/halaman/Konsep.jsx`, atau komponen baru yang dipanggil dari sana. Gambar dan audio diputar lewat rute `/media` yang sudah ada.

### Dokumentasi

- **pov-produksi 2.3:** satu paragraf bahwa nama berkas boleh apa adanya di folder yang benar, lalu dirapikan di tab Aset.
- **README:** satu baris tentang fitur Rapikan.

## Keputusan rinci (diambil Claude saat pemeriksaan pembangun; Rafi boleh mengubah)

1. **Hanya proyek video.** Endpoint rapikan menolak proyek carousel dan gabungan dengan pesan "Rapikan belum mendukung jenis proyek ini". `slide-NN` tidak pernah ditebak ke adegan.
2. **Konsep tidak terbaca.** Kalau KONSEP.md gagal diurai atau tidak punya adegan, pindai tetap jalan. Semua berkas tampil sebagai cek tanpa tujuan, dan Simpan nonaktif sampai konsep terbaca. Tidak ada pemindahan tanpa slot yang tervalidasi.
3. **Berkas turunan narasi dan dialog ikut dipindah.** Bila narasi baku lama diganti, berkas turunannya ikut dipindah ke `asli/` bersama berkas lama dan tercatat di log urungkan:
   - `narasi/babak-N(-a|-b).waktu.json`, `.words.json`;
   - potongan `narasi/potongan/adegan-NN.wav` untuk adegan di babak itu.

   Hal yang sama berlaku untuk dialog: `narasi/dialog/waktu.json` dan cadangan narator dari Rakit dialog. Sesudah Simpan muncul tombol "Jalankan Potong narasi" atau "Jalankan Rakit dialog". Alatnya tidak dijalankan otomatis. Tidak ada `.waktu.json` basi yang tertinggal dengan nama cocok.
4. **Lembar karakter.** Nama baku tujuannya `ilustrasi/lembar-<slug-tokoh>.<ext>`, yang dibaca katalog (`data.mjs`, tab Lembar). Pembanding juga membaca lembar lama di `ilustrasi/lembar/<nama>.*` bila namanya cocok dengan tokoh, supaya proyek lama tetap punya acuan. Folder `ilustrasi/lembar/` sendiri tidak dipindai dan tidak diubah.
5. **Satu slot berisi satu jenis berkas.** Untuk ilustrasi adegan, gambar (`png/jpg/webp`) dan klip (`mp4/webm/mov/m4v`) adalah dua jenis yang memang boleh berdampingan; klip didahulukan dan gambar disimpan sebagai cadangan. Mengganti gambar hanya memindah gambar baku lama, apa pun ekstensinya, dan klip tidak tersentuh, begitu juga sebaliknya. Untuk narasi, musik, dan SFX, semua berkas baku lama di slot itu dipindah ke `asli/`, apa pun ekstensinya.
6. **Berkas baku yang ada ikut jadi varian.** Kalau berkas liar mengarah ke slot yang sudah terisi, kartu variannya memuat berkas yang sekarang (bertanda "sekarang") di samping yang baru, dan yang terpilih bawaannya tetap berkas sekarang. Penggantian baru terjadi bila Rafi memilih berkas baru.
7. **Berkas tanpa tujuan.** Tiap berkas liar punya pilihan "Biarkan" (bawaan untuk cek tanpa petunjuk) dan "Pindahkan ke asli/". Berkas yang dibiarkan dicatat di `_rapikan/abaikan.json`, tidak dihitung lagi di kotak Rapikan, dan muncul lagi hanya bila diubah. Hitungan "belum bernama baku" bisa mencapai nol.
8. **Riwayat rapikan.** Setiap Simpan menulis `_rapikan/<waktu>.json`. Urungkan membalik rapikan terbaru yang belum diurungkan, satu per satu ke belakang, selama berkas tujuannya belum berubah. Catatan lama seperti `ganti-nama-<tanggal>.json` dibiarkan saja.
9. **Claude Code di Windows.** Server memanggil `claude` (lewat `claude.cmd` di win32, seperti npx di render.mjs) dengan pilihan berikut:
   - `-p`, `--output-format json`, dan `--allowedTools Read,Glob`. Di mode `-p` alat lain ditolak, jadi tidak ada `git pull`, penulisan, atau Bash.
   - `--add-dir <folder aset proyek>`, bila `$ASET_DIR` berada di luar akar repo.

   Prompt menegaskan bahwa ini tugas baca saja dan jawabannya hanya JSON. Bila jawaban tidak bisa diurai sebagai JSON, tugas gagal dengan pesan jelas dan tidak ada tebakan yang berubah.
10. **Claude dipanggil per kelompok enam berkas.** Setiap kelompok menjadi satu `claude -p` berisi berkasnya ditambah pembanding yang relevan. Progres ditampilkan per kelompok, dan hasil kelompok yang selesai langsung dipakai. Batas waktunya 3 menit per kelompok. Bila satu kelompok gagal atau habis waktu, kelompok lain tetap jalan.

## Diserahkan ke pembangun

- **Skor kemiripan teks** (judul cue, prompt SFX, teks narasi), dengan ambang yakin dan cek. Normalisasi minimal: huruf kecil, buang tanda baca dan tag `[calm]`, lalu gunakan token.
- **Tampilan detail** mengikuti gaya katalog yang ada (`gaya.css`) dan mockup versi 2.
- **Isi persis prompt Claude**, asalkan memenuhi kontrak JSON dan alat hanya baca.
