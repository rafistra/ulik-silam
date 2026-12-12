# PRD — Katalog Ulik

| | |
|---|---|
| **Versi** | 1.9 |
| **Tanggal** | 12 Desember 2026 |
| **Penyusun** | Rafi, disusun bersama Claude Code |
| **Status** | Approved |
| **Pemilik Produk** | Rafi, pengelola kanal Ulik Silam dan Ulik Malam |

---

# 1. PENDAHULUAN

## 1.1 Latar Belakang

Katalog adalah aplikasi lokal (`aplikasi/katalog`, React 19 + Vite, dibuka dengan `npm run katalog` di `http://127.0.0.1:4174`) untuk mengelola produksi video 9:16 dua akun: Ulik Silam (sejarah, legenda, mitos, rekaan) dan Ulik Malam (horor bersambung). Katalog membaca `proyek/<slug>/KONSEP.md` atau `CAROUSEL.md` lewat `paket/urai-konsep` dan `paket/urai-carousel`, mengambil berkas aset dari `$ASET_DIR`, menjalankan skrip repo dari halaman Alat, dan menulis sebagian kecil isi `proyek.yaml`. Per 11 Desember 2026 ada 91 proyek: 1 Bank ide, 28 Naskah terverifikasi, 0 Aset, 1 Rakit & render, 61 Tayang.

Katalog tumbuh per fitur dan alurnya tidak lagi mengikuti cara kerja sehari-hari. Papan kanban tujuh kolom didominasi dua kolom panjang (Tayang dan Naskah terverifikasi), sehingga proyek yang sedang dikerjakan tenggelam. Papan dan Katalog sama-sama daftar proyek. Halaman konsep punya delapan tab yang sama di setiap tahap, dan alat yang relevan dengan tahap tersebar di panel pemutar, tab Aset, Rapikan aset, dan halaman Alat yang meminta slug dipilih ulang. Kolom `prioritas` kosong di ke-28 proyek Naskah terverifikasi, jadi tidak ada antrean produksi yang jelas.

Perbedaan kedua akun ditulis langsung di kode: sekitar 150 percabangan `akun === 'ulik-malam'`, `adalahMalam`, atau `malam` tersebar di sekitar 20 berkas, terbanyak di `paket/urai-konsep/index.mjs`, `Identitas.jsx`, `komponen.jsx`, `Papan.jsx`, `Konsep.jsx`, dan `scripts/buat-status.py`. Menambah akun ketiga berarti menambah cabang di semua berkas itu.

Seri hanya didukung penuh untuk Ulik Malam (`seri/<slug>/seri.yaml`, `episode` di `proyek.yaml`). Seri Ulik Silam tercatat setengah jalan: Sehelai Sarung hanya punya `SERI.md`, urutan kelima bagiannya hanya tercatat di `bagian` proyek gabungan, Nyai Part 1 dan 2 tidak punya `seri`, dan Mahasiswa 1998 Part 1 dengan Ibu Korban Part 2 memakai nilai `seri` yang berbeda. PRD ini menyusun ulang katalog dari awal (alur, tampilan, dan arsitektur) dengan kanal sebagai paket data yang bisa bertambah, seri untuk semua kanal, dan halaman yang mengikuti tahap produksi. Prototipe visual: `https://claude.ai/artifact/5PDhj2WYPLFnHBVM62dH4D`.

## 1.2 Tujuan Produk

| No | Tujuan | Indikator Keberhasilan |
|---|---|---|
| 1 | Kanal baru bisa ditambahkan tanpa mengubah kode inti | Kanal contoh ketiga (`kanal/contoh/`) tampil di semua halaman dengan 0 baris perubahan di `aplikasi/katalog/src`, `paket/`, dan `scripts/`; diuji otomatis di setiap rilis |
| 2 | Kode inti bebas percabangan per akun | 0 kemunculan literal `ulik-malam` atau `ulik-silam` di kode inti di luar berkas uji dan `kanal/` (dicek dengan `grep` di uji) |
| 3 | Pekerjaan berikutnya selalu terlihat | Dari Beranda ke tombol aksi tahap berikutnya sebuah proyek aktif paling banyak 2 klik |
| 4 | Data lama tetap terbaca | 91 proyek yang ada saat rilis terbaca tanpa mengedit `proyek.yaml` secara manual; perbedaan jumlah per tahap dengan `STATUS.md` = 0 |
| 5 | Semua kisah bersambung tercatat sebagai seri | 100% proyek yang judulnya memuat "Part n" atau tercantum di `bagian` proyek gabungan terhubung ke satu seri dalam 1 minggu setelah rilis |

## 1.3 Peran Pengguna

| Peran | Kode | Deskripsi | Tipe |
|---|---|---|---|
| **Pengelola** | PGL | Rafi. Membuka katalog di komputer sendiri tanpa login dan punya semua wewenang yang diberikan katalog. | Default |
| **Claude Code** | CLD | Agen yang dijalankan katalog dari panel Agen, dari brainstorming seri atau proyek baru, dan dari pemeriksaan otomatis (Rapikan aset). Membaca berkas proyek dan kanal; dalam izin "Boleh mengusulkan perubahan" menghasilkan usulan perubahan berkas yang baru ditulis setelah PGL menyetujuinya. | Otomatis |

> **Catatan:** Katalog hanya berjalan di `127.0.0.1` dan tidak punya akun atau login. CLD tidak punya antarmuka sendiri; ia menerima tugas dari katalog dan hasilnya tampil di panel Agen. CLD tidak pernah menulis berkas secara langsung dan tidak pernah menjalankan git saat dipanggil katalog.

## 1.4 Level Akses Konten

Karena katalog satu pengguna, level akses di sini mengatur **siapa yang boleh menulis** tiap jenis berkas, bukan siapa yang boleh melihat.

| Level | Siapa yang bisa akses | Tampil di listing |
|---|---|---|
| **Sumber** | Dibaca katalog dan CLD. Katalog tidak menulisnya langsung; berkas ini hanya berubah lewat skill di Claude, editor teks, atau usulan agen yang disetujui (level **Usulan agen**). Berkas: `KONSEP.md`, `CAROUSEL.md`, `SERI.md`, `merek/<kanal>/`, `kanal/<kanal>/kanal.json`. | Ya; isinya ditampilkan apa adanya |
| **Data katalog** | Ditulis katalog atas aksi PGL. Berkas: kolom `tahap`, `prioritas`, `catatan`, `sampul`, `seri`, `part`, `tautan`, `tanggal_tayang`, `render`, `tanggal_render`, `metrik_tiktok`, `metrik_shorts` di `proyek.yaml` (nilai `episode` lama dibaca sebagai `part`); proyek baru dari Buat Seri; `seri/<slug>/seri.yaml`; `status` kartu pustaka; `pengaturan.local.json`. | Ya |
| **Usulan agen** | Ditulis katalog hanya setelah PGL menekan "Terapkan" pada usulan CLD, atau "Buat seri" / "Buat proyek" pada draf brainstorming (FR-AGN-010) untuk dokumen yang ditulis CLD di folder kerja draf. Cakupan: berkas di dalam `proyek/<slug>/` dan `seri/<slug>/` milik proyek atau seri tempat panel dibuka, termasuk berkas Sumber di folder itu. Di luar cakupan ini usulan ditolak. | Ya; sebagai diff di panel Agen sebelum diterapkan |
| **Hasil alat** | Ditulis skrip repo yang dijalankan PGL dari katalog. Berkas: `STATUS.md`, berkas di `$ASET_DIR` (render, potongan narasi, data peta, salinan pustaka). | Ya; ditampilkan sebagai hasil, tidak bisa diedit di katalog |

> Tabel ini satu-satunya sumber aturan tulis. FR yang menulis berkas di modul mana pun merujuk ke level di tabel ini, tidak mendefinisikan ulang. Katalog tidak pernah menjalankan `git commit`, `git push`, atau perintah git yang menulis.

## 1.5 Business Requirements

| Kode BR | Kebutuhan Bisnis | Latar Belakang | Prio |
|---|---|---|---|
| **BR-001** | Kanal adalah paket data: identitas, merek, kosakata, aturan, dan skill tiap kanal dibaca dari berkas, sehingga kanal baru cukup menambah folder. | Diskusi 11 Desember 2026: Ulik Silam dan Ulik Malam dianggap modul yang akan bertambah; sekitar 150 percabangan per akun di kode sekarang. | Tinggi |
| **BR-002** | Setiap kanal boleh punya ciri khas (taksonomi, sebutan bagian seri, kartu penutup, aturan tampilan) tanpa mengubah alur bersama. | Diskusi 11 Desember 2026; aturan per akun di `CLAUDE.md`. | Tinggi |
| **BR-003** | Paling banyak 2 proyek sekaligus di tahap Aset dan Rakit & render, dihitung gabungan semua kanal; proyek format Gabungan tidak dihitung. | `CLAUDE.md` bagian Batas kerja; `BATAS` di `server/data.mjs`. | Tinggi |
| **BR-004** | Isi (narasi, fakta, prompt, caption) hanya bersumber dari `KONSEP.md` atau `CAROUSEL.md`; tampilan hanya dari `merek/<kanal>/`; katalog tidak menulis keduanya kecuali menerapkan usulan agen yang disetujui PGL. | `CLAUDE.md` bagian Sumber kebenaran. | Tinggi |
| **BR-005** | Commit dan push tetap manual oleh PGL. | `CLAUDE.md`; README katalog. | Tinggi |
| **BR-006** | `STATUS.md` dibuat ulang dari semua `proyek.yaml` dan tidak diedit manual. | `CLAUDE.md` bagian Batas kerja. | Tinggi |
| **BR-007** | Seri berlaku untuk semua kanal: satu kisah terdiri dari beberapa bagian, setiap bagian tetap proyek sendiri dengan tahapnya sendiri. | Permintaan 11 Desember 2026; seri Ulik Silam belum tercatat konsisten. | Tinggi |
| **BR-008** | Data lama terbaca tanpa migrasi manual; kolom `akun` di `proyek.yaml` tetap dipakai dan nilainya menjadi id kanal (tidak ada = `ulik-silam`). | 91 proyek dan arsip `pov/` yang sudah ada. | Tinggi |
| **BR-009** | Aset berat hanya di `$ASET_DIR` dan tidak pernah masuk repo. | `CLAUDE.md` bagian Aset berat. | Tinggi |
| **BR-010** | Aset pakai ulang (tokoh, busana, latar, musik, SFX) disimpan di satu pustaka untuk semua kanal. | `CLAUDE.md`; `pustaka/`. | Sedang |
| **BR-011** | Kinerja video yang sudah tayang tercatat (tautan dan views TikTok dan YouTube Shorts). | Kolom `metrik` dan `tautan` di `proyek.yaml`; skrip `impor-metrik`. | Sedang |
| **BR-012** | Claude Code yang dijalankan katalog tidak menulis berkas sendiri: setiap perubahan berupa usulan yang ditinjau dan disetujui PGL, dan tidak pernah menjalankan git. | `server/claude.mjs`; commit "Claude baca-saja"; diskusi 11 Desember 2026. | Tinggi |
| **BR-013** | Label lapisan Rekaan di kanal Ulik Silam tidak boleh disembunyikan atau dikecilkan, termasuk di pratinjau katalog. | `CLAUDE.md` bagian Preferensi tetap. | Tinggi |
| **BR-014** | PGL bisa bekerja dengan agen AI dari dalam katalog dengan konteks proyek terisi otomatis, tanpa terminal di dalam katalog. | Diskusi 11 Desember 2026: terminal penuh dinilai berisiko dan tidak tahu konteks; panel agen per proyek dipilih. | Sedang |
| **BR-015** | Ide seri dan proyek baru bisa dikembangkan bersama agen di katalog mengikuti skill genre sampai `KONSEP.md` lengkap, sebelum seri atau proyeknya dibuat di repo. | Permintaan 12 Desember 2026: brainstorming dilakukan di katalog, form terisi dari hasil agen. | Sedang |

> Kolom **Ref BR** di tabel FR merujuk kode di tabel ini. FR tanpa Ref BR lahir dari kebutuhan teknis atau UX, dan itu wajar.

## 1.6 Daftar Modul

| Bab | Modul | Kode | Ringkasan | Prio |
|---|---|---|---|---|
| 3 | Kerangka Aplikasi | KRG | Header, navigasi, pemilih kanal, pencarian global, indikator perubahan belum di-commit, panel tugas, muat ulang otomatis, dan pengalihan alamat lama | Tinggi |
| 4 | Kanal | KNL | Registri kanal dari `kanal/<id>/kanal.json`, tema per kanal, kosakata, aturan tampilan, dan titik sambung komponen khas kanal | Tinggi |
| 5 | Beranda | BRD | Slot kerja, antrean produksi, ringkasan tahap, video tanpa metrik, dan video terlaris | Tinggi |
| 6 | Daftar Proyek | PRY | Semua proyek dalam tampilan tabel, papan, atau kisi, dengan saringan, urutan, dan pemindahan tahap | Tinggi |
| 7 | Detail Proyek | DTL | Halaman satu proyek: kepala bersama, langkah berikutnya sesuai tahap, dan bagian Konsep, Produksi, Publikasi | Tinggi |
| 8 | Produksi | PRO | Pemeriksaan aset, Rapikan aset dengan Claude, potong narasi, data peta, panen pustaka, render video dan sampul, dan Remotion Studio | Tinggi |
| 9 | Agen | AGN | Panel agen per proyek dan seri: tugas sesuai tahap, perintah bebas, izin baca-saja atau mengusulkan, diff yang disetujui sebelum ditulis; brainstorming seri dan proyek baru sampai `KONSEP.md` | Sedang |
| 10 | Seri | SRI | Daftar seri, buat seri, halaman seri dengan bagian berurutan, kandidat seri, dan video gabungan | Tinggi |
| 11 | Pustaka | PUS | Kartu aset pakai ulang lintas kanal dengan status persetujuan | Sedang |
| 12 | Alat | ALT | Menjalankan skrip repo yang tidak terikat satu proyek (impor metrik, impor ide, validasi semua konsep, salin pustaka, STATUS.md) | Sedang |
| 13 | Pengaturan & Identitas | PGT | Mode tampilan, kanal bawaan, daftar kanal terdaftar, lokasi aset, dan halaman identitas tiap kanal | Sedang |

## 1.7 Peta Halaman & Route

Routing memakai path (History API) dengan fallback ke `index.html` dari server Vite. Alamat hash lama (`#/papan`, `#/katalog`, `#/konsep/<slug>/<tab>`, `#/seri/<slug>`, `#/pustaka`, `#/alat`, `#/identitas`) dialihkan otomatis (FR-KRG). Kanal aktif dibawa sebagai parameter `?kanal=<id>` atau `?kanal=semua`. Nilai `:bagian`: `ringkasan`, `naskah`, `lembar`, `verifikasi`, `audio`, `aset`, `render`, `penutup`, `caption`, `metrik`; proyek carousel memakai `slide` dan `prompt` sebagai pengganti `naskah` dan `audio`. Prototipe semua halaman: `https://claude.ai/artifact/5PDhj2WYPLFnHBVM62dH4D`.

| Route | Halaman | Akses | Modul |
|---|---|---|---|
| `/` | Beranda | PGL | BRD |
| `/proyek` | Daftar Proyek | PGL | PRY |
| `/proyek/baru` | Ide Baru (brainstorming proyek) | PGL | AGN |
| `/proyek/:slug` | Detail Proyek | PGL | DTL |
| `/proyek/:slug/:bagian` | Detail Proyek, bagian tertentu | PGL | DTL |
| `/proyek/:slug/agen` | Detail Proyek dengan panel Agen terbuka | PGL | AGN |
| `/seri` | Daftar Seri | PGL | SRI |
| `/seri/baru` | Buat Seri (brainstorming atau form manual) | PGL | SRI |
| `/seri/:slug` | Detail Seri | PGL | SRI |
| `/pustaka` | Pustaka | PGL | PUS |
| `/alat` | Alat | PGL | ALT |
| `/pengaturan` | Pengaturan | PGL | PGT |
| `/kanal/:id` | Identitas Kanal | PGL | PGT |

## 1.8 Glosarium

| Istilah | Definisi |
|---|---|
| Kanal | Satu akun konten (misalnya Ulik Silam, Ulik Malam) yang didefinisikan oleh `kanal/<id>/kanal.json` dan `merek/<id>/`. |
| Kode inti | Semua kode katalog, `paket/`, dan `scripts/` yang berlaku untuk setiap kanal. |
| Titik sambung | Tempat di kode inti yang memuat komponen khas kanal bila kanal mendaftarkannya, dan memakai komponen bawaan bila tidak. |
| Proyek | Satu video atau carousel di `proyek/<slug>/`, dengan `proyek.yaml` dan `KONSEP.md` atau `CAROUSEL.md`. |
| Tahap | Posisi proyek di alur produksi: Bank ide, Brief, Naskah terverifikasi, Aset, Rakit & render, Tayang, Evaluasi. |
| Slot kerja | Satu dari 2 tempat untuk proyek di tahap Aset atau Rakit & render, dihitung gabungan semua kanal. |
| Antrean produksi | Proyek di tahap Naskah terverifikasi, diurutkan menurut `prioritas`. |
| Seri | Satu kisah yang terdiri dari beberapa bagian, dicatat di `seri/<slug>/seri.yaml`. |
| Bagian | Satu proyek di dalam seri, bernomor urut. Kanal menentukan sebutannya (Part di Ulik Silam, Episode di Ulik Malam). |
| Video gabungan | Proyek berformat Gabungan yang menyambung semua bagian satu seri menjadi satu video. |
| Lapisan / Jenis cerita | Taksonomi isi kanal: lapisan di Ulik Silam (Sejarah, Legenda, Mitos, Rekaan), jenis cerita di Ulik Malam (Legenda, Urban Legend, Kisah Nyata, Rekaan). |
| Panel Agen | Panel samping di Detail Proyek atau Detail Seri tempat PGL memberi tugas kepada CLD dan meninjau usulannya. |
| Draf brainstorming | Percakapan CLD dengan PGL untuk seri atau proyek yang belum dibuat, beserta folder kerjanya di luar repo; disimpan di `IDE_DIR` (bawaan `~/.local/share/katalog-ulik/ide/`). |
| Usulan | Perubahan berkas yang disusun CLD dan ditampilkan sebagai diff; baru ditulis setelah PGL menekan "Terapkan". |
| Kartu penutup | Kartu di akhir video: Ulikan di Ulik Silam; Bersambung atau Jejak di Ulik Malam. |
| Masalah kontrak | Ketidaksesuaian `KONSEP.md` dengan format yang diharapkan pengurai, dilaporkan `paket/urai-konsep`. |
| `$ASET_DIR` | Folder aset berat di luar git, diatur di `.env` (bawaan `aset/`). |

## 1.9 Di Luar Ruang Lingkup

Hal-hal berikut **tidak** dikerjakan pada versi ini:

- Terminal atau shell bebas di dalam katalog. Pekerjaan agen yang panjang dilanjutkan di terminal lewat "Lanjutkan di terminal" (BR-014).
- Login, banyak pengguna, dan hosting di internet. Katalog tetap aplikasi lokal satu pengguna.
- Editor `KONSEP.md`, `CAROUSEL.md`, dan `SERI.md` di katalog. Isi tetap ditulis lewat skill di Claude; satu-satunya jalur tulis dari katalog adalah usulan agen yang disetujui (BR-004, AGN).
- Menjalankan `git commit` atau `git push` dari katalog. Katalog hanya menampilkan status git (BR-005).
- Mengunggah video ke TikTok atau YouTube, dan menarik metrik langsung lewat API platform. Metrik tetap diimpor dari berkas ekspor.
- Membuat gambar lewat Gemini dari dalam katalog (Gemini tetap di luar). Ilustrasi dan klip dibuat di Google Flow dengan akun Google sendiri; katalog hanya menyalin prompt dan mengambil hasil unduhan (FR-DTL-015). Layanan pihak ketiga yang mengendalikan Flow (misalnya useapi.net) tidak dipakai karena berbayar. Katalog tidak mengendalikan antarmuka Flow (klik, isi prompt, atau Generate otomatis). Narasi, musik, dan SFX boleh dibuat lewat jjcore (FR-DTL-012); ElevenLabs dan Suno langsung tetap di luar.
- Memindahkan proyek dari satu kanal ke kanal lain.
- Mengubah komposisi Remotion di `paket/video`, kecuali titik sambung kartu penutup per kanal (PRO).
- Mengedit token merek dari katalog. Token tetap diperbarui dengan menyinkronkan sistem desain ke `merek/<kanal>/`.

## 1.10 Alur Utama

Alur di bagian ini menjadi rujukan semua modul. Langkah bertanda **(luar)** dikerjakan di luar katalog: di Claude lewat skill, di generator (Gemini, ElevenLabs, Suno), di TikTok dan YouTube, atau di terminal. Katalog mendeteksi hasilnya lewat perubahan berkas (`/api/peristiwa`).

### Alur A: Dari ide sampai naskah siap produksi

1. PGL menyusun konsep dengan skill genre kanal, di Claude **(luar)** atau lewat "Ide baru" di katalog (`/proyek/baru`, FR-AGN-008). Skill menulis `proyek/<slug>/KONSEP.md` dan `proyek.yaml` dengan tahap Bank ide, lalu Brief, lalu Naskah terverifikasi; lewat katalog, keduanya baru ditulis saat PGL menekan "Buat proyek".
2. Katalog menampilkan proyek baru di Daftar Proyek dan, bila tahapnya Naskah terverifikasi, di **Antrean produksi** Beranda. Masalah kontrak dari `paket/urai-konsep` tampil di kartu proyek.
3. PGL mengatur urutan antrean dengan menyeret baris atau dengan tombol naik dan turun. Katalog menulis `prioritas` 1, 2, 3, … ke `proyek.yaml` sesuai urutan baru.

### Alur B: Produksi satu proyek (alur harian)

1. PGL membuka Beranda (`/`) dan melihat **Slot kerja** (terpakai dari 2).
2. Jika ada slot kosong → PGL memilih proyek teratas di antrean → Detail Proyek terbuka dengan kartu **Langkah berikutnya** tahap Naskah terverifikasi.
3. PGL menekan "Mulai produksi". Katalog memeriksa gerbang ke Aset (tabel aturan perpindahan di bawah). Jika lolos → tahap menjadi Aset, `STATUS.md` dibuat ulang, dan bagian Produksi › Aset terbuka.
4. **(luar)** PGL membuat ilustrasi, narasi, musik, dan SFX, lalu menaruh berkasnya di `$ASET_DIR/proyek/<slug>/`.
5. Katalog memperbarui progres aset tanpa muat ulang. Jika nama atau folder berkas tidak sesuai → PGL menjalankan **Rapikan aset**, CLD memberi usulan baca-saja, dan PGL menerapkan atau mengabaikan usulan per berkas. Bila narasi masih satu berkas per babak → PGL menjalankan **Potong narasi**.
6. Saat semua aset wajib lengkap, kartu Langkah berikutnya menampilkan "Lanjut ke Rakit & render".
7. Di Rakit & render, PGL menjalankan "Render draf", memeriksa hasilnya di pratinjau, lalu "Render final" dan "Render sampul".
8. **(luar)** PGL mengunggah video ke TikTok dan YouTube Shorts.
9. PGL menekan "Tandai tayang" dan mengisi tautan TikTok dan Shorts. Tahap menjadi Tayang dan slot kerja kembali kosong.
10. Paling cepat 7 hari setelah tayang, Beranda menampilkan proyek itu di **Belum ada metrik**. PGL mengimpor berkas ekspor TikTok Studio dan YouTube Studio. Setelah metrik terisi, PGL boleh memindahkan proyek ke Evaluasi.

### Alur C: Seri

1. PGL membuka `/seri/baru` dan memulai brainstorming dengan agen dari ide awal (FR-AGN-007), atau memilih "Isi form manual tanpa agen". Dengan brainstorming, agen mengikuti skill sampai `SERI.md` dan `KONSEP.md` bagian siap, dan form seri terisi dari hasilnya. PGL memeriksa form: kanal, nama seri, skill atau jenis cerita, dan jumlah bagian (batas minimum dan maksimum dari kanal).
2. Katalog menulis `seri/<slug>/seri.yaml`, `SERI.md` (dari draf, atau kosong bertemplat), dan satu `proyek.yaml` per bagian dengan `seri` dan `part` terisi. Bagian yang punya `KONSEP.md` dari draf dinaikkan tahapnya lewat gerbang tahap (FR-AGN-010); lainnya di Bank ide.
3. Setiap bagian menjalani Alur A dan Alur B sendiri-sendiri. Halaman seri (`/seri/<slug>`) menampilkan progres semua bagian.
4. PGL boleh menambah bagian (proyek baru atau proyek yang sudah ada) dan mengubah urutan bagian selama bagian yang dipindah belum Tayang.
5. Seri direncanakan menjadi satu video utuh sejak dibuat (bawaan). Setelah semua bagian punya render final (tidak harus sudah tayang), halaman seri menawarkan "Buat video gabungan", yang membuat proyek format Gabungan berisi daftar bagian sesuai urutan. Proyek ini menjalani Alur B mulai dari Rakit & render dan tidak memakai slot kerja (BR-003).
6. Proyek lama yang jelas bersambung tampil di **Belum tercatat sebagai seri** di `/seri`. PGL menekan "Jadikan seri" untuk membuat `seri.yaml` dan mengisi `seri` dan `part` di proyek-proyek itu.

### Alur D: Berpindah kanal

1. Pemilih kanal di header berisi "Semua kanal" dan satu pilihan per kanal yang terdaftar. Pilihan terakhir disimpan di `pengaturan.local.json`.
2. Beranda, Daftar Proyek, Seri, dan Pustaka menyaring isi sesuai kanal aktif. Slot kerja selalu menghitung gabungan semua kanal.
3. Saat PGL membuka Detail Proyek atau Detail Seri, tema halaman mengikuti kanal proyek atau seri itu, apa pun kanal aktifnya. Pemilih kanal tidak berubah.
4. **(luar)** Kanal baru ditambahkan dengan membuat `kanal/<id>/kanal.json` dan `merek/<id>/`. Katalog memuat ulang registri dan kanal itu muncul di pemilih. Jika `kanal.json` tidak valid → banner error di semua halaman menyebut berkas dan kunci yang salah, dan kanal itu tidak dimuat.

### Alur E: Menyimpan perubahan ke git

1. Setiap penulisan oleh katalog menampilkan toast berisi berkas yang ditulis.
2. Indikator di header menampilkan jumlah berkas di repo yang berubah tapi belum di-commit (dari `git status --porcelain`, baca-saja).
3. PGL membuka indikator → panel berisi daftar berkas dan perintah commit yang bisa disalin. **(luar)** PGL menjalankan commit dan push sendiri (BR-005).

### Alur F: Bekerja dengan agen

1. Dari Detail Proyek, PGL menekan "Agen". Panel terbuka di sisi kanan (`/proyek/<slug>/agen`) dengan konteks terisi: slug, kanal, tahap, skill kanal, path `KONSEP.md`, dan folder aset.
2. PGL memilih izin: "Baca-saja" (bawaan) atau "Boleh mengusulkan perubahan".
3. PGL memilih tugas yang disarankan untuk tahap itu, atau menulis perintah sendiri, lalu menekan "Kirim".
4. Langkah kerja CLD tampil berurutan di panel selama berjalan. PGL boleh menekan "Hentikan" kapan saja.
5. Jika izin "Baca-saja" → hasil berupa jawaban teks. Jika izin "Boleh mengusulkan perubahan" dan CLD mengusulkan perubahan → setiap berkas tampil sebagai diff dengan tombol "Terapkan" dan "Tolak".
6. "Terapkan" menulis berkas (level **Usulan agen** §1.4), menampilkan toast, dan menyediakan "Urungkan" selama panel terbuka. Commit tetap lewat Alur E.
7. Untuk pekerjaan panjang, PGL menekan "Lanjutkan di terminal"; katalog menyalin perintah `claude` beserta konteksnya ke clipboard.

### Aturan perpindahan tahap

Perpindahan maju lewat tombol di kartu Langkah berikutnya memeriksa gerbang. Perpindahan lewat kontrol tahap di Daftar Proyek (termasuk mundur dan melompat) diizinkan dengan konfirmasi bila gerbang tujuan tidak lolos, kecuali dua gerbang yang selalu menolak: slot kerja penuh dan masalah kontrak saat masuk Aset.

| Dari → Ke | Gerbang | Jika gerbang tidak lolos |
|---|---|---|
| Bank ide → Brief → Naskah terverifikasi | Tidak ada; biasanya ditulis skill | — |
| Naskah terverifikasi → Aset | Slot kerja < 2 (BR-003); 0 masalah kontrak | Slot penuh → ditolak dengan pesan yang menyebut 2 proyek di slot. Ada masalah kontrak → ditolak; katalog menampilkan setiap masalah beserta lokasi baris, penjelasan, dan cara memperbaikinya (FR-DTL-011), dan menawarkan "Perbaiki dengan agen". Peringatan dan penyesuaian tidak menahan |
| Aset → Rakit & render | Semua ilustrasi dan narasi wajib ada | Dialog konfirmasi yang menyebut jumlah berkas kurang; render final tetap ditolak selama ada berkas kurang |
| Rakit & render → Tayang | Ada render final; tautan TikTok atau Shorts terisi | Tombol "Tandai tayang" disabled sampai render final ada; dialog meminta tautan |
| Tayang → Evaluasi | Metrik terisi | Dialog konfirmasi "Pindah tanpa metrik" |
| Tahap mana pun → tahap sebelumnya | Tidak ada | Dialog konfirmasi; proyek yang turun dari Aset atau Rakit & render melepas slotnya |

---

# 2. ARSITEKTUR & KETENTUAN UMUM

## 2.1 Stack & Lingkungan

| Aspek | Ketentuan |
|---|---|
| Frontend | React 19 + Vite 7, JavaScript (ESM), CSS biasa dengan CSS variable |
| Library komponen | Base UI (`@base-ui/react` 1.9; nama paket lama `@base-ui-components/react` sudah diganti), tanpa gaya bawaan — memberi perilaku aksesibel (dialog, menu, tab, select) sementara semua gaya berasal dari token kanal. |
| Pemutar video | `@remotion/player` 4.0.535 dengan komposisi bersama dari `paket/video` |
| Backend | Plugin middleware Vite di Node.js ≥ 20 (`aplikasi/katalog/server/`), API JSON di `/api/*`, berkas di `/media/*`, perubahan berkas didorong lewat Server-Sent Events `/api/peristiwa` |
| Basis Data | Tidak ada. Data dibaca dari berkas repo (`proyek.yaml`, `seri.yaml`, `kanal.json`, `KONSEP.md`) dan `$ASET_DIR` |
| Agen | Claude Code CLI mode headless (`claude -p --output-format stream-json`), dijalankan server katalog tanpa shell dengan prompt lewat stdin, memakai login Claude Code milik PGL (tanpa API key). Izin lewat flag: Baca-saja = `--allowedTools Read,Glob,Grep`; Boleh mengusulkan = dijalankan di salinan sementara `proyek/<slug>/` dengan `Edit,Write` tambahan, lalu katalog membandingkan salinan dengan asli menjadi diff. Bash, web, dan git selalu dilarang (`--disallowedTools`). Percakapan lanjutan memakai `claude --resume`. Memperluas `server/claude.mjs`. |
| Registri kanal | Paket baru `paket/kanal` yang membaca `kanal/<id>/kanal.json`; berkas JSON agar juga terbaca `scripts/*.py` |
| Autentikasi | Tidak ada; server hanya mendengarkan `127.0.0.1` |
| Hosting | Lokal, `npm run katalog` di `http://127.0.0.1:4174` |
| Uji | `node --test` untuk server dan paket; uji kanal contoh ketiga (tujuan 1 dan 2 §1.2) |

## 2.2 Ketentuan Desain & Design Token

| Aspek | Ketentuan |
|---|---|
| Sumber desain | Token merek tiap kanal di `merek/<kanal>/tokens.json`, salinan beku sistem desain Ulik Silam dan Ulik Malam. §2.2 hanya memetakan token merek ke token semantik aplikasi; nilai di tabel di bawah disalin untuk pengecekan kontras dan tidak boleh di-hard-code di kode. Pemetaan tiap kanal tertulis di `kanal/<kanal>/kanal.json` kunci `tema`. |
| Tema aktif | Mengikuti kanal aktif. Saat kanal aktif `semua`, kerangka memakai tema kanal bawaan (`ulik-silam`), dan setiap kartu proyek memakai tema kanalnya sendiri. |
| Mode gelap | Didukung. Pilihan di `/pengaturan`: "Gelap", "Terang", atau "Ikuti sistem" (`prefers-color-scheme`). Bawaan "Gelap". Pilihan disimpan di `pengaturan.local.json`. Gelap = tema Malam (Ulik Silam) atau Pekat (Ulik Malam); Terang = tema Lontar (Ulik Silam) atau Kabut (Ulik Malam). |
| Header | Statis (tidak sticky); berisi tanda kanal, navigasi utama, pemilih kanal, kolom cari, indikator perubahan belum di-commit |
| Grid kartu | Kisi `auto-fill` dengan lebar minimum kartu 280px: 4 kolom di 1440px, 2 di tablet, 1 di ponsel |

**Warna — kanal Ulik Silam** (Gelap = tema Malam, Terang = tema Lontar)

| Token | Terang | Gelap | Pemakaian |
|---|---|---|---|
| `--color-primary` | #e8a33d | #e8a33d | Isian tombol primer, penanda aktif (`pelita`) |
| `--color-primary-hover` | #d4922f | #efe3c8 | Hover tombol primer |
| `--color-on-primary` | #14110f | #14110f | Teks di atas `--color-primary` (`on-pelita`) |
| `--color-accent` | #8a5208 | #e8a33d | Amber sebagai teks: tautan, label ULIKAN (`pelita-teks`) |
| `--color-success` | #2f6b2a | #8fc58a | Status berhasil, toast sukses (nilai usulan, disetujui 11-12-2026; tidak ada di merek) |
| `--color-warning` | #8a5208 | #e8a33d | Peringatan, slot hampir penuh |
| `--color-danger` | #a3301f | #f2907e | Error, masalah kontrak, aksi destruktif (nilai usulan, disetujui 11-12-2026; tidak ada di merek) |
| `--color-info` | #3d5872 | #86a6c4 | Informasi netral |
| `--color-bg` | #f3ead7 | #14110f | Latar halaman (`latar`) |
| `--color-surface` | #fbf6ea | #211913 | Kartu, panel, dialog (`latar-naik`) |
| `--color-border` | #b9a27c | #4a3828 | Garis pemisah dekoratif (`garis`) |
| `--color-text` | #1f1712 | #efe3c8 | Teks utama (`tinta`) |
| `--color-text-muted` | #5e4e3e | #b5a486 | Teks sekunder (`tinta-redup`) |
| `--color-layer-sejarah` | #8a5208 | #e8a33d | Label lapisan Sejarah (`lapis-sejarah`) |
| `--color-layer-legenda` | #4a5d30 | #9db57a | Label lapisan Legenda |
| `--color-layer-mitos` | #9a3b27 | #e07a60 | Label lapisan Mitos |
| `--color-layer-rekaan` | #3d5872 | #86a6c4 | Label lapisan Rekaan |

**Warna — kanal Ulik Malam** (Gelap = tema Pekat, Terang = tema Kabut)

| Token | Terang | Gelap | Pemakaian |
|---|---|---|---|
| `--color-bg` · Malam | #ebe9e4 | #0c0d10 | `latar` |
| `--color-surface` · Malam | #f6f5f2 | #16181c | `latar-naik` |
| `--color-border` · Malam | #b4b1a9 | #2e3238 | `garis` |
| `--color-text` · Malam | #141518 | #e4e1d9 | `tinta` |
| `--color-text-muted` · Malam | #55534d | #9c9a93 | `tinta-redup` |
| `--color-accent` · Malam | #a8231e | #e8574c | `bara-teks`; satu aksen merah per layar |

Ulik Malam tidak memakai `--color-primary` berwarna: tombol primer berisi `--color-text` dengan teks `--color-bg`, supaya merah tetap satu per layar. Token lapisan Ulik Malam (`lapis-legenda`, `lapis-urban`, `lapis-nyata`, `lapis-rekaan`) dipetakan ke `--color-layer-*` lewat `kanal.json`. Token status (`--color-success`, `--color-danger`, `--color-warning`, `--color-info`) memakai nilai Ulik Silam di semua kanal.

**Tipografi**

| Token | Nilai (ukuran / line-height / weight) | Pemakaian |
|---|---|---|
| `--font-display` | Ulik Silam: Cormorant Garamond, Georgia, serif. Ulik Malam: Oswald, Arial Narrow, sans-serif | Judul halaman, judul kartu, angka besar |
| `--font-sans` | Ulik Silam: Plus Jakarta Sans, system-ui, sans-serif. Ulik Malam: Archivo, system-ui, sans-serif | Seluruh teks antarmuka |
| `--text-h1` | 44px / 48px / 600, `--font-display` | Judul halaman |
| `--text-h2` | 30px / 34px / 600, `--font-display` | Judul seksi |
| `--text-h3` | 24px / 28px / 600, `--font-display` | Judul kartu |
| `--text-body` | 15px / 22px / 500 | Teks isi |
| `--text-small` | 13px / 20px / 500 | Metadata, isi tabel |
| `--text-caption` | 12px / 16px / 800, huruf kapital, spasi huruf 0,1em | Label (tahap, kanal, lapisan) |
| `--spasi-kata` | Dari `tema.spasiKata` di `kanal.json` (Ulik Silam: 0.07em; tidak diisi → `normal`) | Spasi antarkata seluruh antarmuka |

**Spacing, Radius, Shadow, Layout**

| Token | Nilai | Pemakaian |
|---|---|---|
| `--space-1` `--space-2` `--space-3` `--space-4` `--space-5` `--space-6` `--space-7` `--space-8` `--space-9` `--space-10` `--space-11` `--space-12` | 4px · 8px · 12px · 16px · 20px · 24px · 28px · 32px · 40px · 48px · 56px · 64px | Skala jarak berbasis 4px |
| `--radius-sm` / `--radius-md` / `--radius-lg` | 6px / 10px / 14px | Input dan pil / baris dan tombol / kartu dan panel |
| `--shadow-sm` / `--shadow-md` | none / 0 8px 24px rgba(0,0,0,.35) | Kartu tanpa bayangan / menu dan dialog |
| `--content-max-width` | 1280px | Lebar maksimum konten |
| `--target-min` | 44px | Tinggi minimum tombol dan kontrol |
| `--bp-tablet` / `--bp-desktop` | 768px / 1024px | Breakpoint |

## 2.3 Ketentuan Non-Fungsional

| Kode | Aspek | Ketentuan |
|---|---|---|
| NFR-001 | Performa | Beranda dan Daftar Proyek tampil lengkap ≤ 1,5 detik dengan 200 proyek di komputer pengembang; perubahan berkas di repo muncul di layar ≤ 2 detik lewat `/api/peristiwa` tanpa muat ulang halaman |
| NFR-002 | Keamanan | Server hanya mendengarkan `127.0.0.1`; setiap path dari permintaan dicek tetap di dalam akar repo atau `$ASET_DIR`; skrip dari Alat dijalankan tanpa shell (argumen sebagai larik); CLD tidak pernah menulis langsung ke repo (BR-012); semua endpoint `POST`, `PATCH`, dan `DELETE` menolak permintaan yang header `Origin`-nya bukan `http://127.0.0.1:4174` |
| NFR-003 | Keandalan data | Penulisan `proyek.yaml` dan `seri.yaml` mempertahankan kunci dan urutan baris yang tidak diubah; penulisan bersifat atomik (berkas sementara lalu rename); bila berkas berubah di disk sejak dibaca → penulisan ditolak dengan pesan konflik |
| NFR-004 | Aksesibilitas | WCAG 2.1 AA; kontras teks ≥ 4,5:1 di mode Gelap dan Terang semua kanal; semua aksi bisa dilakukan dengan keyboard; drag-and-drop selalu punya alternatif kontrol pilihan |
| NFR-005 | Kompatibilitas | Chrome dan Firefox versi terbaru di Linux dan Windows; lebar 360px sampai 1920px |
| NFR-006 | Perluasan | Kanal ke-3 dan seterusnya hanya menambah `kanal/<id>/` dan `merek/<id>/`; uji kanal contoh wajib lulus (§1.2 tujuan 1 dan 2) |
| NFR-007 | Kompatibilitas data | Semua `proyek.yaml`, `seri.yaml`, dan alamat lama yang ada saat rilis tetap terbaca (BR-008) |

## 2.4 Pola Interaksi Baku

Berlaku di seluruh modul kecuali dinyatakan lain:

- **State kosong:** ikon garis 40px, judul `--text-h3`, satu kalimat penjelas `--color-text-muted`, dan satu tombol aksi bila ada langkah yang masuk akal. Contoh judul: "Belum ada proyek di tahap ini".
- **State memuat:** kerangka abu (skeleton) dengan bentuk kartu atau baris yang akan tampil, warna `--color-surface`; tanpa spinner untuk muatan < 300 ms.
- **State error:** kotak di atas konten dengan garis tepi `--color-danger`, pesan dari server, dan tombol "Coba Lagi". Data terakhir yang berhasil dimuat tetap tampil di bawahnya.
- **Konfirmasi aksi destruktif atau penulisan berisiko:** dialog modal Base UI, tombol primer berlatar `--color-danger` dengan label aksi spesifik (misalnya "Pindahkan ke Aset"), tombol "Batal"; fokus awal di "Batal".
- **Notifikasi berhasil:** toast di kanan bawah selama 4 detik, bisa ditutup, memuat berkas yang ditulis (misalnya "proyek.yaml diperbarui · STATUS.md dibuat ulang").
- **Tugas berjalan (skrip, render, Claude):** baris tugas dengan status "Berjalan", "Selesai", atau "Gagal", log yang bisa dibuka, dan tombol "Batalkan" selama berjalan; tugas tetap berjalan bila halaman ditinggalkan.
- **Paginasi:** tidak ada; daftar dimuat penuh dengan virtualisasi baris bila > 200 item.

---

# 3. MODUL: Kerangka Aplikasi

Kerangka adalah bagian yang tampil di setiap halaman: header, navigasi, pencarian global, indikator git, panel tugas, toast, dan pengalihan alamat lama. Modul ini tidak punya route sendiri; wireframe-nya berupa komponen bersama.

## 3.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-KRG-001** | Sebagai **Pengelola**, saya ingin berpindah ke halaman utama mana pun dari setiap halaman agar tidak perlu kembali ke Beranda dulu. | FR-KRG-001 |
| **US-KRG-002** | Sebagai **Pengelola**, saya ingin mencari proyek, seri, dan kartu pustaka dari header agar bisa langsung membuka yang saya ingat namanya. | FR-KRG-002 |
| **US-KRG-003** | Sebagai **Pengelola**, saya ingin melihat berapa berkas yang berubah tapi belum di-commit agar tidak lupa menyimpan perubahan dari katalog ke git. | FR-KRG-003, FR-KRG-004 |
| **US-KRG-004** | Sebagai **Pengelola**, saya ingin layar ikut berubah saat berkas di repo atau `$ASET_DIR` berubah agar tidak perlu memuat ulang halaman setelah bekerja di luar katalog. | FR-KRG-005 |
| **US-KRG-005** | Sebagai **Pengelola**, saya ingin alamat lama katalog tetap membuka halaman yang sesuai agar tautan di catatan dan riwayat browser tidak rusak. | FR-KRG-006 |
| **US-KRG-006** | Sebagai **Pengelola**, saya ingin memantau render, skrip, dan tugas agen yang sedang berjalan dari halaman mana pun agar bisa berpindah halaman tanpa kehilangan jejak. | FR-KRG-007 |
| **US-KRG-007** | Sebagai **Pengelola**, saya ingin tahu berkas apa yang baru ditulis katalog setiap kali saya mengubah sesuatu agar saya yakin perubahan saya tersimpan. | FR-KRG-008 |

## 3.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-KRG-001** | **Navigasi utama** | Header di semua halaman berisi tanda kanal, menu utama, pemilih kanal (FR-KNL), kolom cari, indikator git, dan tombol Pengaturan. | • Menu berurutan: "Beranda" `/`, "Proyek" `/proyek`, "Seri" `/seri`, "Pustaka" `/pustaka`, "Alat" `/alat`<br>• Ikon roda gigi ber-`aria-label` "Pengaturan" menuju `/pengaturan`<br>• Menu halaman aktif memakai `aria-current="page"` dan latar `--color-surface`; `/proyek/*` mengaktifkan "Proyek", `/seri/*` mengaktifkan "Seri", `/kanal/*` mengaktifkan ikon Pengaturan<br>• Klik tanda kanal → `/`<br>• Pindah halaman tanpa muat ulang penuh dan menggulir ke atas<br>• Di lebar < `--bp-tablet` menu turun ke baris kedua; tidak ada menu tersembunyi di balik ikon<br>• `document.title` = "<nama halaman> · <nama kanal aktif>", misalnya "Proyek · Ulik Silam"; kanal "semua" ditulis "Semua kanal" | — | Tinggi |
| **FR-KRG-002** | **Pencarian global** | Kolom cari di header mencari judul dan slug proyek, nama seri, latar proyek, dan judul kartu pustaka, dalam kanal aktif. | • Placeholder: "Cari proyek, tokoh, latar…"<br>• Hasil muncul setelah ≥ 2 karakter dan jeda ketik 150 ms, tanpa membedakan huruf besar dan kecil, tanpa membedakan huruf beraksen<br>• Daftar hasil dikelompokkan: "Proyek", "Seri", "Pustaka"; maks. 5 per kelompok<br>• Panah atas dan bawah memindah pilihan; Enter membuka pilihan; Esc menutup daftar<br>• Proyek → `/proyek/{slug}`; seri → `/seri/{slug}`; kartu pustaka → `/pustaka?jenis={jenis}&kartu={id}`<br>• Enter tanpa pilihan → `/proyek?cari={kata}`<br>• Tanpa hasil → "Tidak ada yang cocok dengan \"{kata}\""<br>• Pintasan `/` memfokuskan kolom cari bila fokus tidak sedang di input lain | — | Sedang |
| **FR-KRG-003** | **Indikator perubahan belum di-commit** | Header menampilkan jumlah berkas di repo yang berubah tapi belum di-commit, dibaca dari `git status --porcelain` (baca-saja). | • Endpoint `GET /api/git` menjalankan `git status --porcelain=v1` di akar repo dan mengembalikan daftar `{ status, path }`<br>• Jumlah > 0 → pil berisi titik `--color-primary` dan teks "{n} belum di-commit"<br>• Jumlah = 0 → pil berteks "Tersimpan di git", tanpa titik<br>• Diperbarui setelah setiap penulisan oleh katalog dan setiap peristiwa berkas (FR-KRG-005), paling sering 1 kali per 2 detik<br>• Jika `git` tidak ada atau folder bukan repo git → pil disembunyikan dan tidak ada pesan error<br>• Server tidak menjalankan perintah git lain selain `git status` (BR-005) | BR-005 | Sedang |
| **FR-KRG-004** | **Panel perintah commit** | Klik pil membuka panel berisi daftar berkas berubah dan perintah commit yang bisa disalin. | • Panel berjudul "Perubahan belum di-commit"<br>• Daftar berkas: kode status (M, A, D, ??) dan path relatif dari akar repo<br>• Blok perintah: `git add` diikuti path berkas yang ditulis katalog sejak dibuka, lalu `git commit -m ""` dan `git push`, masing-masing satu baris<br>• Tombol "Salin perintah" → isi blok ke clipboard, label berganti "Tersalin" selama 2 detik<br>• Catatan di bawah blok: "Katalog tidak menjalankan git. Jalankan perintah ini di terminal."<br>• Esc atau klik di luar panel menutup panel | BR-005 | Sedang |
| **FR-KRG-005** | **Muat ulang otomatis** | Perubahan berkas di repo dan `$ASET_DIR` didorong ke browser lewat `GET /api/peristiwa` (Server-Sent Events); halaman yang menampilkan data itu memuat ulang datanya. | • Peristiwa memuat `jenis` (salah satu dari `proyek`, `seri`, `pustaka`, `kanal`, `aset`) dan `slug` bila ada<br>• Halaman hanya memuat ulang data yang berkaitan; isian form yang sedang diketik tidak hilang<br>• Perubahan tampil ≤ 2 detik setelah berkas disimpan (NFR-001)<br>• Koneksi putus → browser menyambung ulang setiap 2 detik; setelah 3 kali gagal → banner "Koneksi ke katalog terputus. Pastikan npm run katalog masih berjalan." dengan tombol "Coba Lagi"<br>• Detak tiap 25 detik menjaga koneksi tetap hidup | — | Tinggi |
| **FR-KRG-006** | **Pengalihan alamat lama** | Alamat hash katalog lama dialihkan ke route baru dengan `history.replaceState`. | • `#/papan` → `/proyek?tampilan=papan`<br>• `#/katalog` → `/proyek?tampilan=kisi`<br>• `#/konsep/{slug}` → `/proyek/{slug}`<br>• `#/konsep/{slug}/{tab}` → `/proyek/{slug}/{bagian}` dengan pemetaan `ulikan` → `penutup`; tab lain sama nama<br>• `#/seri` dan `#/seri/{slug}` → `/seri` dan `/seri/{slug}`<br>• `#/pustaka/{jenis}` → `/pustaka?jenis={jenis}`<br>• `#/alat` dan `#/alat/{id}` → `/alat`; `#/alat/{id}/{slug}` untuk alat per proyek → `/proyek/{slug}/aset`<br>• `#/identitas` → `/kanal/{kanal aktif}`, atau `/kanal/ulik-silam` bila kanal aktif "semua"<br>• Hash tak dikenal → `/` dengan toast "Alamat lama tidak dikenali, dibuka Beranda"<br>• Route tak dikenal → halaman "Halaman tidak ditemukan" dengan tautan "Kembali ke Beranda" | BR-008 | Tinggi |
| **FR-KRG-007** | **Panel tugas** | Tugas panjang (render, skrip dari Alat, pemeriksaan dan tugas agen) terdaftar di server dan bisa dipantau dari header di halaman mana pun. | • Selama ≥ 1 tugas berjalan, header menampilkan pil "{n} tugas berjalan" di kiri indikator git<br>• Klik pil → panel daftar tugas: nama, proyek bila ada, status ("Berjalan", "Selesai", "Gagal", "Dibatalkan"), waktu mulai, tautan "Lihat log", tombol "Batalkan" selama berjalan<br>• Tugas tetap berjalan bila halaman ditinggal atau browser ditutup; daftar dipulihkan dari `GET /api/tugas` saat halaman dibuka<br>• Tugas selesai → toast "{nama} selesai" dengan tautan ke hasilnya; gagal → toast berbingkai `--color-danger` "{nama} gagal" dengan tautan "Lihat log"<br>• Daftar menyimpan tugas sejak server dijalankan; tidak disimpan ke berkas | — | Sedang |
| **FR-KRG-008** | **Toast penulisan berkas** | Setiap aksi yang menulis berkas menampilkan toast berisi berkas yang ditulis, sesuai pola §2.4. | • Isi toast: ringkasan aksi dan daftar berkas, misalnya "Tahap → Aset · proyek.yaml, STATUS.md"<br>• Jika STATUS.md gagal dibuat ulang (misalnya Python tidak ada) → toast tetap sukses untuk `proyek.yaml` ditambah baris "STATUS.md tidak diperbarui: {pesan}"<br>• Jika penulisan ditolak karena berkas berubah di disk (NFR-003) → toast `--color-danger` "Berkas berubah di luar katalog. Muat ulang lalu coba lagi." dan data dimuat ulang<br>• Maks. 3 toast bertumpuk; yang paling lama hilang lebih dulu | BR-006 | Tinggi |

## 3.3 Wireframe

**Sketsa: Header**

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [tanda] Ulik Silam  Beranda Proyek Seri Pustaka Alat   Kanal[▾] [Cari…] (2 tugas) (3 belum di-commit) [⚙] │
└──────────────────────────────────────────────────────────────────────────────┘
```

> **Komponen bersama: Header (semua route)**
>
> **Layout**
> - Satu baris flex yang boleh membungkus, padding `--space-4` vertikal dan `--space-8` horizontal, garis bawah 1px `--color-border`; tidak sticky
> - Kiri: tanda kanal 32px dan nama kanal `--font-display` 24px; tengah: menu; kanan: pemilih kanal, kolom cari, pil tugas, pil git, ikon Pengaturan
>
> **Komponen**
> - Tanda kanal: logo dari `merek/<kanal aktif>/logo/`; kanal "semua" memakai kanal bawaan
> - Menu: lima tautan teks `--text-small` tebal; aktif berlatar `--color-surface`
> - Pemilih kanal: label "Kanal" dan select (FR-KNL)
> - Kolom cari: input type search lebar 180px, daftar hasil di bawahnya (FR-KRG-002)
> - Pil tugas: hanya tampil bila ada tugas berjalan (FR-KRG-007)
> - Pil git (FR-KRG-003); ikon roda gigi 44 × 44px
>
> **Behavior**
> - Semua kontrol bisa dicapai dengan Tab dalam urutan kiri ke kanan; tinggi minimum `--target-min`
> - Panel git dan panel tugas berupa popover Base UI di bawah pilnya; hanya satu yang terbuka sekaligus

> **Komponen bersama: Toast dan banner (semua route)**
>
> **Layout**
> - Toast di kanan bawah, lebar maks. 420px, bertumpuk ke atas dengan jarak `--space-2`
> - Banner koneksi dan banner kanal tidak valid di atas header, selebar halaman
>
> **Komponen**
> - Toast: teks `--text-small`, daftar berkas `--text-caption`, tombol tutup ber-`aria-label` "Tutup"
> - Banner: latar `--color-surface`, garis tepi bawah `--color-danger`; ikon peringatan, pesan, tombol "Coba Lagi"
>
> **Behavior**
> - Toast hilang setelah 4 detik kecuali kursor berada di atasnya; diumumkan lewat `aria-live="polite"`
> - Banner tetap sampai masalahnya hilang

## 3.5 Ketergantungan

- Bergantung pada: KNL (kanal aktif, tema, logo), server katalog (`/api/git`, `/api/peristiwa`, `/api/tugas`)
- Menjadi prasyarat bagi: semua modul lain

# 4. MODUL: Kanal

Kanal adalah paket data. Kode inti membaca semua perbedaan antarkanal dari `kanal/<id>/kanal.json` dan `merek/<id>/`, lalu memakai komponen khas kanal di titik sambung bila kanal mendaftarkannya. Modul ini tidak punya route sendiri; halaman identitas kanal ada di modul PGT.

## 4.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-KNL-001** | Sebagai **Pengelola**, saya ingin menambah kanal baru cukup dengan membuat folder `kanal/<id>/` dan `merek/<id>/` agar akun berikutnya tidak menunggu perubahan kode. | FR-KNL-001, FR-KNL-007 |
| **US-KNL-002** | Sebagai **Pengelola**, saya ingin memilih kanal yang sedang saya kerjakan dari header agar halaman hanya menampilkan isi kanal itu. | FR-KNL-002 |
| **US-KNL-003** | Sebagai **Pengelola**, saya ingin setiap kanal tampil dengan warna dan hurufnya sendiri agar saya langsung tahu sedang berada di kanal mana. | FR-KNL-003 |
| **US-KNL-004** | Sebagai **Pengelola**, saya ingin istilah di layar mengikuti kanal (Lapisan atau Jenis cerita, Part atau Episode) agar katalog memakai bahasa yang sama dengan skill dan videonya. | FR-KNL-004 |
| **US-KNL-005** | Sebagai **Pengelola**, saya ingin kanal bisa membawa komponen khasnya sendiri, seperti kartu penutup, agar ciri kanal tidak hilang di alur bersama. | FR-KNL-005 |
| **US-KNL-006** | Sebagai **Pengelola**, saya ingin aturan tampilan kanal (label Rekaan wajib terlihat di Ulik Silam, satu merah per layar di Ulik Malam) dijaga oleh katalog agar saya tidak perlu mengingatnya sendiri. | FR-KNL-006 |
| **US-KNL-007** | Sebagai **Claude Code**, saya ingin membaca skill, aturan, dan istilah kanal dari satu berkas agar tugas yang saya kerjakan dari panel Agen memakai aturan kanal yang benar. | FR-KNL-001; dipakai AGN |

## 4.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-KNL-001** | **Registri kanal** | Paket `paket/kanal` membaca setiap `kanal/<id>/kanal.json`, memeriksa isinya, dan menyediakannya untuk server katalog, `paket/urai-konsep`, `paket/video`, dan `scripts/*.py`. | • Kunci wajib: `id` (sama dengan nama folder, pola `^[a-z0-9-]+$`), `nama`, `urutan` (angka), `tema`, `taksonomi`, `sebutanBagian`, `seri`, `skill`<br>• Kunci opsional: `awalanSlug`, `kartuPenutup`, `komponen`, `aturan`, `bagianTambahan`, `kontrak` (`varian` "pov" atau "episode", `judulKonsep`, `contohJudul`: varian kontrak KONSEP.md dan awalan judul dokumennya), `video` (`logo.tanda`, `logo.wordmark`: nama berkas di `merek/{id}/logo` untuk video dan carousel; `satuanGabungan`: sebutan bagian di video gabungan); nilai bawaan dipakai bila tidak ada<br>• `GET /api/kanal` mengembalikan daftar kanal valid, berurutan menurut `urutan` lalu `nama`<br>• Perubahan `kanal.json` dimuat ulang tanpa menyalakan ulang server dan dikirim lewat peristiwa `kanal` (FR-KRG-005)<br>• Jika `kanal.json` tidak valid → kanal itu tidak dimuat, kanal lain tetap jalan, dan banner tampil di semua halaman: "kanal/{id}/kanal.json tidak valid: {kunci} {masalah}"<br>• Jika `merek/{id}/tokens.json` tidak ada → kanal tidak dimuat, banner "merek/{id}/tokens.json tidak ditemukan"<br>• Proyek dengan `akun` yang tidak terdaftar tetap tampil dengan label "Kanal tidak dikenal: {akun}" dan tema kanal bawaan; proyek tanpa `akun` dibaca sebagai `ulik-silam` (BR-008)<br>• Berkas ini level **Sumber** §1.4; katalog tidak menulisnya | BR-001, BR-008 | Tinggi |
| **FR-KNL-002** | **Pemilih kanal** | Select di header berisi "Semua kanal" dan satu pilihan per kanal terdaftar. Pilihan menyaring isi halaman daftar. | • Label "Kanal"; pilihan pertama "Semua kanal", lalu nama kanal menurut urutan registri<br>• Memilih kanal → parameter `?kanal={id}` berubah, isi halaman tersaring tanpa muat ulang, dan pilihan disimpan ke `pengaturan.local.json` (level **Data katalog** §1.4)<br>• Halaman yang tersaring: Beranda (kecuali Slot kerja), Daftar Proyek, Daftar Seri, Pustaka<br>• Detail Proyek, Detail Seri, dan Identitas Kanal tidak tersaring dan memakai kanal objeknya sendiri (FR-KNL-003)<br>• Membuka katalog tanpa `?kanal=` → memakai pilihan tersimpan; bila belum ada → kanal bawaan dari Pengaturan<br>• `?kanal=` berisi id tak terdaftar → diganti "Semua kanal" dengan toast "Kanal {id} tidak terdaftar" | — | Tinggi |
| **FR-KNL-003** | **Tema per kanal** | Token semantik §2.2 diisi dari `merek/<id>/tokens.json` lewat pemetaan `tema` di `kanal.json`, untuk mode gelap dan terang. | • Elemen akar halaman membawa `data-kanal="{id}"` dan `data-mode="gelap"` atau `"terang"`; nilai CSS variable dihasilkan server dari pemetaan, tidak ada nilai warna di kode komponen<br>• Halaman daftar memakai tema kanal aktif; bila "Semua kanal" → tema kanal bawaan, dan setiap kartu proyek atau seri memakai tema kanalnya sendiri lewat `data-kanal` di kartu<br>• Detail Proyek dan Detail Seri memakai tema kanal objeknya<br>• Huruf `--font-display` dan `--font-sans` diambil dari `merek/{id}/`; jika berkas huruf tidak ada → huruf cadangan di §2.2 tanpa pesan error<br>• `tema.spasiKata` (opsional, ukuran em atau px, misalnya "0.07em") mengisi `--spasi-kata` untuk huruf sans yang spasinya terlalu sempit di ukuran antarmuka; tanpa kunci ini → `normal`<br>• Pergantian tema terjadi tanpa kedipan putih: tema dipasang sebelum isi halaman digambar | BR-001, BR-002 | Tinggi |
| **FR-KNL-004** | **Kosakata kanal** | Istilah yang berbeda per kanal diambil dari `kanal.json`, bukan ditulis di komponen. | • `taksonomi.nama` dipakai untuk judul kolom dan saringan ("Lapisan" di Ulik Silam, "Jenis cerita" di Ulik Malam)<br>• `taksonomi.nilai` berisi id, label, token warna `--color-layer-{id}`, dan keterangan; label tampil persis seperti di berkas<br>• `sebutanBagian` dipakai di Seri, kepala proyek, dan kartu ("Part 2" di Ulik Silam, "Episode 2" di Ulik Malam)<br>• Saat "Semua kanal", kolom taksonomi berjudul "Lapisan / jenis" dan setiap baris memakai label kanalnya | BR-002 | Tinggi |
| **FR-KNL-005** | **Titik sambung komponen** | Kode inti menyediakan titik sambung bernama; kanal mendaftarkan komponen khasnya di `komponen` pada `kanal.json`. | • Titik sambung: `kartuPenutup` (bagian Kartu penutup di Detail Proyek dan komposisi Remotion), `lencanaKartu` (lencana tambahan di kartu proyek), `pemeriksaKontrak` (aturan tambahan `paket/urai-konsep`), `bagianTambahan` (bagian tambahan di navigasi Detail Proyek), `video` (gaya komposisi Remotion yang dipilih kanal dari gaya bawaan inti `pelita` dan `nyala-pucat`)<br>• Komponen kanal disimpan di `kanal/{id}/komponen/` dan dirujuk dengan path relatif<br>• Kanal tanpa entri → komponen bawaan inti dipakai<br>• Jika path komponen tidak ada atau gagal dimuat → komponen bawaan dipakai dan banner "Komponen {titik} kanal {id} gagal dimuat: {pesan}"<br>• Ulik Silam mendaftarkan kartu penutup "Ulikan"; Ulik Malam mendaftarkan "Bersambung" dan "Jejak" | BR-002 | Sedang |
| **FR-KNL-006** | **Aturan tampilan kanal** | Kunci `aturan` di `kanal.json` mengatur perilaku tampilan yang wajib dijaga di semua halaman. | • `aturan.labelTaksonomi`: `"wajib"` atau `"tanpa"`. Jika `"wajib"` → label taksonomi tampil di kartu, baris tabel, kepala proyek, dan pratinjau sampul, minimal ukuran `--text-caption`, dan tidak ada pengaturan yang bisa menyembunyikannya (BR-013 untuk Rekaan di Ulik Silam). Jika `"tanpa"` → label tidak tampil di pratinjau video dan sampul, tetap tampil di kartu katalog<br>• `aturan.aksenTunggal`: `true` atau `false`. Jika `true` → komponen inti tidak memakai `--color-accent` untuk latar tombol, pil tahap, label taksonomi, atau garis aktif navigasi; aksen hanya dipakai oleh komponen kanal di titik sambung<br>• `aturan.logoDiSampul`: `true` atau `false`; dipakai pratinjau sampul di bagian Render<br>• Uji otomatis memeriksa ketiga aturan di kanal contoh | BR-002, BR-013 | Tinggi |
| **FR-KNL-007** | **Kode inti bebas percabangan kanal** | Semua percabangan `ulik-malam`, `adalahMalam`, dan sejenisnya dipindah ke `kanal.json` atau komponen kanal. | • Pencarian literal `ulik-silam`, `ulik-malam`, dan `adalahMalam` dengan `grep -r` di `aplikasi/katalog/src`, `aplikasi/katalog/server`, `paket/`, dan `scripts/` (kecuali berkas uji) mengembalikan 0 baris, selain dua identitas repo yang bukan percabangan kanal: penanda `ulik-silam:rakit-dialog` di metadata WAV hasil alat dialog (format berkas yang sudah tertulis di aset) dan User-Agent permintaan peta<br>• `scripts/buat-status.py` membaca nama kanal dan urutan dari `kanal/*/kanal.json`<br>• `paket/urai-konsep` membaca aturan kontrak tambahan dari titik sambung `pemeriksaKontrak`<br>• Uji kanal contoh: `kanal/contoh/` dan `merek/contoh/` di folder uji tampil di pemilih, punya tema sendiri, dan satu proyek contoh terbaca di Daftar Proyek dan Detail Proyek<br>• Uji kanal baru (`paket/kanal/uji/kanal-baru.test.mjs`, akar sementara lewat `ULIK_AKAR`): kanal ketiga dikenali `paket/urai-konsep`, `paket/video` (gaya, gabungan), `paket/carousel`, dan `scripts/kanal.py` tanpa perubahan kode | BR-001 | Tinggi |

## 4.4 Aturan Bisnis Modul

| Kode | Aturan | Konsekuensi |
|---|---|---|
| RB-KNL-001 | Id kanal tidak boleh diubah setelah ada proyek yang memakainya, karena id itu tertulis di `akun` setiap `proyek.yaml`. | Proyek lama tampil sebagai "Kanal tidak dikenal" sampai `akun` diganti manual |
| RB-KNL-002 | Kanal bawaan (`ulik-silam`) tidak boleh dihapus dari registri. | Banner error dan katalog memakai kanal pertama yang valid |

## 4.5 Ketergantungan

- Bergantung pada: `merek/<id>/` (sistem desain tiap kanal), PGT (mode tampilan, kanal bawaan)
- Menjadi prasyarat bagi: semua modul lain

# 5. MODUL: Beranda

Beranda menjawab satu pertanyaan: apa yang dikerjakan sekarang. Isinya slot kerja, antrean produksi, ringkasan tahap, dan pengingat setelah tayang.

## 5.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-BRD-001** | Sebagai **Pengelola**, saya ingin melihat proyek yang sedang memakai slot kerja dan progresnya agar saya langsung melanjutkan pekerjaan kemarin. | FR-BRD-001 |
| **US-BRD-002** | Sebagai **Pengelola**, saya ingin melihat dan mengatur urutan naskah yang siap diproduksi agar proyek berikutnya sudah jelas saat slot kosong. | FR-BRD-002, FR-BRD-003 |
| **US-BRD-003** | Sebagai **Pengelola**, saya ingin melihat jumlah proyek per tahap agar saya tahu keadaan seluruh pekerjaan dalam sekali lihat. | FR-BRD-004 |
| **US-BRD-004** | Sebagai **Pengelola**, saya ingin diingatkan video yang sudah tayang tapi belum punya metrik agar evaluasi tidak terlewat. | FR-BRD-005 |
| **US-BRD-005** | Sebagai **Pengelola**, saya ingin melihat video dengan views tertinggi agar saya tahu tema mana yang berhasil. | FR-BRD-006 |
| **US-BRD-006** | Sebagai **Pengelola**, saya ingin melihat seri yang sedang berjalan agar bagian berikutnya tidak tertunda terlalu lama. | FR-BRD-007 |

## 5.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-BRD-001** | **Slot kerja** | Dua kartu slot berisi proyek di tahap Aset atau Rakit & render, dihitung gabungan semua kanal. | • Judul seksi "Slot kerja" dan penghitung "{n} dari 2 terpakai"<br>• Slot selalu menghitung semua kanal apa pun kanal aktifnya; proyek format Gabungan tidak dihitung dan tidak tampil di sini (BR-003)<br>• Kartu terisi: label kanal, judul, tahap, progres aset "{ada}/{wajib} berkas wajib", tanggal tahap terakhir diubah, tombol "Lanjutkan" → `/proyek/{slug}`<br>• Kartu kosong: "Slot kosong" dan tombol "Ambil dari antrean" yang memindahkan fokus ke baris teratas Antrean produksi<br>• Jika data lama berisi > 2 proyek di slot → semua tampil dan peringatan `--color-warning`: "{n} proyek di slot kerja, batasnya 2. Kembalikan salah satunya ke Naskah terverifikasi."<br>• Memuat, kosong, dan error sesuai §2.4 | BR-003 | Tinggi |
| **FR-BRD-002** | **Antrean produksi** | Daftar proyek tahap Naskah terverifikasi kanal aktif, diurutkan menurut `prioritas`. | • Judul seksi "Antrean produksi" dan jumlah total<br>• Urutan: `prioritas` naik; proyek tanpa `prioritas` di bawah, diurutkan menurut judul<br>• Tampil 10 baris teratas; bila lebih → tautan "Lihat semua ({n})" ke `/proyek?tahap=naskah-terverifikasi&urut=prioritas`<br>• Baris: nomor urut, judul, label kanal, label taksonomi, jumlah adegan, lencana "{n} masalah kontrak" berwarna `--color-danger` bila ada<br>• Tombol "Mulai produksi" di setiap baris: aktif bila slot < 2 dan 0 masalah kontrak; disabled dengan keterangan "Slot kerja penuh" bila slot = 2, atau "Perbaiki {n} masalah kontrak dulu" bila ada masalah, dengan lencana masalah tertaut ke `/proyek/{slug}#kontrak`<br>• "Mulai produksi" menjalankan gerbang Naskah terverifikasi → Aset (§1.10); lolos → tahap ditulis, toast sesuai FR-KRG-008, redirect `/proyek/{slug}/aset`<br>• Kosong → "Belum ada naskah siap produksi" dengan keterangan "Naskah masuk ke sini saat tahapnya Naskah terverifikasi." | BR-003 | Tinggi |
| **FR-BRD-003** | **Mengatur urutan antrean** | Urutan antrean bisa diubah dengan seret atau tombol, lalu ditulis sebagai `prioritas`. | • Setiap baris punya pegangan seret dan tombol ber-`aria-label` "Naikkan" dan "Turunkan"; tombol "Naikkan" disabled di baris pertama dan "Turunkan" di baris terakhir<br>• `prioritas` berlaku global untuk semua kanal. Saat kanal aktif "Semua kanal" → urutan baru ditulis sebagai `prioritas` 1, 2, 3, … ke semua proyek antrean. Saat satu kanal → hanya nilai `prioritas` proyek yang tampil yang dipertukarkan, proyek kanal lain tidak berubah<br>• Penulisan level **Data katalog** §1.4; satu toast "Urutan antrean disimpan · {n} proyek.yaml"<br>• Jika penulisan gagal → urutan di layar kembali seperti semula dan state error §2.4 | — | Tinggi |
| **FR-BRD-004** | **Ringkasan tahap** | Satu baris pil berisi jumlah proyek per tahap kanal aktif. | • Tujuh pil sesuai urutan tahap: "Bank ide", "Brief", "Naskah terverifikasi", "Aset", "Rakit & render", "Tayang", "Evaluasi", masing-masing dengan jumlahnya<br>• Klik pil → `/proyek?tahap={id-tahap}`<br>• Jumlah per tahap sama dengan `STATUS.md` untuk kanal yang sama (§1.2 tujuan 4) | BR-006 | Sedang |
| **FR-BRD-005** | **Belum ada metrik** | Daftar video Tayang yang sudah ≥ 7 hari sejak `tanggal_tayang` dan belum punya `metrik_tiktok` maupun `metrik_shorts`. | • Judul "Belum ada metrik" dan jumlahnya; disembunyikan bila 0<br>• Baris: judul, label kanal, "Tayang {n} hari lalu"<br>• Tombol "Impor metrik" → `/alat?alat=impor-metrik`<br>• Proyek tanpa `tanggal_tayang` tidak masuk daftar ini | BR-011 | Sedang |
| **FR-BRD-006** | **Video terlaris** | Lima video kanal aktif dengan views tertinggi dari metrik yang tersimpan. | • Judul "Terlaris"; views = `metrik_tiktok.views` + `metrik_shorts.views`, nilai kosong dihitung 0<br>• Baris: peringkat, judul, total views dengan pemisah ribuan titik ("12.480"), rincian "TikTok {a} · Shorts {b}"<br>• Klik baris → `/proyek/{slug}/metrik`<br>• Belum ada metrik sama sekali → seksi disembunyikan | BR-011 | Rendah |
| **FR-BRD-007** | **Seri berjalan** | Seri kanal aktif yang sudah punya bagian Tayang tetapi belum semua bagiannya Tayang. | • Judul "Seri berjalan"; maks. 4 kartu, diurutkan menurut tanggal tayang bagian terakhir, terlama di atas<br>• Kartu: nama seri, bilah bagian (satu kotak per bagian dengan warna tahapnya), teks "{a} dari {b} {sebutanBagian} tayang"<br>• Bagian terakhir tayang ≥ 14 hari lalu → teks `--color-warning` "Bagian berikutnya tertunda {n} hari"<br>• Klik kartu → `/seri/{slug}`; tidak ada seri berjalan → seksi disembunyikan | BR-007 | Sedang |

## 5.3 Wireframe

**Sketsa: Beranda**

```
┌───────────────────────────────── Header ─────────────────────────────────┐
├──────────────────────────────────────────────────────────────────────────┤
│ Slot kerja · 1 dari 2 terpakai                                           │
│ ┌──────────────────────────┐ ┌──────────────────────────┐                │
│ │ Proyek di Aset  9/36     │ │ Slot kosong              │                │
│ └──────────────────────────┘ └──────────────────────────┘                │
│ Bank ide 1 · Brief 0 · Naskah 28 · Aset 1 · Rakit 0 · Tayang 61 · Eval 0 │
├────────────────────────────────────────────┬─────────────────────────────┤
│ Antrean produksi (28)                      │ Seri berjalan               │
│ 1 ≡ Judul ......... Mulai produksi         │ Belum ada metrik            │
│ 2 ≡ Judul ......... Mulai produksi         │ Terlaris                    │
└────────────────────────────────────────────┴─────────────────────────────┘
```

> **Wireframe: Beranda (`/`)**
>
> **Layout**
> - Header (FR-KRG-001), lalu konten dengan lebar maks. `--content-max-width`, padding `--space-8`
> - Baris atas selebar konten: Slot kerja (2 kartu berdampingan, menumpuk di bawah `--bp-tablet`), lalu Ringkasan tahap
> - Baris bawah dua kolom 2:1: kiri Antrean produksi; kanan Seri berjalan, Belum ada metrik, Terlaris; menjadi satu kolom di bawah `--bp-desktop`
>
> **Komponen**
> - Kartu slot: latar `--color-surface`, radius `--radius-lg`, judul `--text-h3`, bilah progres aset berwarna `--color-primary`
> - Pil tahap: `--text-caption`, jumlah `--font-display`
> - Baris antrean: pegangan seret, nomor, judul, label kanal, label taksonomi, lencana masalah kontrak, tombol "Naikkan" dan "Turunkan", tombol "Mulai produksi"
> - Seksi kanan: daftar ringkas, setiap baris tautan ke proyek atau seri
>
> **Behavior**
> - Semua data diperbarui otomatis lewat FR-KRG-005; urutan antrean yang sedang diseret tidak tertimpa sampai seret selesai
> - "Mulai produksi" dan perubahan urutan mengikuti FR-BRD-002 dan FR-BRD-003
> - Tidak ada proyek sama sekali di kanal aktif → state kosong §2.4: "Belum ada proyek di kanal ini" dengan keterangan "Proyek baru muncul di sini setelah skill menulis proyek.yaml."

## 5.5 Ketergantungan

- Bergantung pada: KNL, PRY (data proyek dan gerbang tahap), SRI (data seri), ALT (impor metrik)

# 6. MODUL: Daftar Proyek

Satu halaman untuk semua proyek, menggantikan Papan dan Katalog lama. Tampilannya bisa tabel, papan per tahap, atau kisi sampul.

## 6.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-PRY-001** | Sebagai **Pengelola**, saya ingin melihat semua proyek dalam satu tabel yang bisa diurutkan agar saya bisa membandingkan proyek dengan cepat. | FR-PRY-001, FR-PRY-003 |
| **US-PRY-002** | Sebagai **Pengelola**, saya ingin melihat proyek per tahap seperti papan agar alur kerja terlihat. | FR-PRY-002 |
| **US-PRY-003** | Sebagai **Pengelola**, saya ingin melihat proyek sebagai kisi sampul agar saya bisa menilai tampilan video yang sudah jadi. | FR-PRY-002 |
| **US-PRY-004** | Sebagai **Pengelola**, saya ingin menyaring proyek menurut tahap, taksonomi, format, seri, dan kata kunci agar proyek yang saya cari cepat ketemu. | FR-PRY-003 |
| **US-PRY-005** | Sebagai **Pengelola**, saya ingin memindahkan tahap proyek dari daftar, termasuk mundur, agar data tahap bisa dikoreksi tanpa membuka proyeknya. | FR-PRY-004 |
| **US-PRY-006** | Sebagai **Pengelola**, saya ingin pilihan tampilan dan saringan tetap ada saat saya kembali agar tidak perlu mengatur ulang. | FR-PRY-005 |

## 6.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-PRY-001** | **Tampilan Tabel** | Tabel semua proyek kanal aktif. Tampilan bawaan. | • Kolom: "Judul", "Kanal" (hanya saat "Semua kanal"), "{taksonomi.nama}", "Format", "Tahap", "Seri", "Prioritas", "Diubah", "Views"<br>• Klik judul kolom → urut naik; klik lagi → urut turun; urutan bawaan "Diubah" turun<br>• "Diubah" = waktu ubah terakhir `proyek.yaml` atau `KONSEP.md`, ditulis "3 hari lalu"; tanggal lengkap di `title`<br>• "Seri" berisi nama seri dan "{sebutanBagian} {part}", tertaut ke `/seri/{slug}`<br>• Klik baris → `/proyek/{slug}`; Enter pada baris yang difokus melakukan hal yang sama<br>• Lebih dari 200 baris → virtualisasi (§2.4) | — | Tinggi |
| **FR-PRY-002** | **Tampilan Papan dan Kisi** | Dua tampilan lain untuk data yang sama dengan saringan yang sama. | • Pengalih tampilan berlabel "Tabel", "Papan", "Kisi" (`role="radiogroup"`)<br>• Papan: satu kolom per tahap; kolom Tayang dan Evaluasi diciutkan bawaan dan menampilkan jumlahnya saja dengan tombol "Tampilkan"; kolom Aset dan Rakit & render menampilkan "Slot {n}/2"<br>• Kartu papan: judul, label kanal, label taksonomi, lencana masalah kontrak; kartu bisa diseret antarkolom (memicu FR-PRY-004) dan punya menu "Pindah tahap" sebagai alternatif keyboard<br>• Kisi: kartu sampul 9:16 dari `$ASET_DIR/proyek/{slug}/ilustrasi/sampul.*`; tanpa sampul → kotak `--color-surface` berisi judul `--font-display`<br>• Kisi memakai grid kartu §2.2 | — | Tinggi |
| **FR-PRY-003** | **Saringan dan pencarian** | Bilah saringan di atas daftar. | • Saringan: "Tahap" (banyak pilihan), "{taksonomi.nama}" (banyak pilihan; disembunyikan saat "Semua kanal" bila kanal berbeda taksonomi), "Format" (Video, Carousel, Gabungan), "Seri" ("Semua", "Dalam seri", "Bukan seri"), "Masalah kontrak" (centang)<br>• Kolom cari menyaring judul, slug, dan latar setelah jeda ketik 150 ms<br>• Jumlah hasil tampil: "{n} dari {total} proyek"<br>• Tombol "Hapus saringan" muncul bila ada saringan aktif<br>• Semua saringan tercermin di parameter alamat (`?tahap=aset,rakit-render&cari=tambora`) sehingga alamat bisa dibagikan dan tombol kembali browser memulihkannya<br>• Tanpa hasil → "Tidak ada proyek yang cocok" dengan tombol "Hapus saringan" | — | Tinggi |
| **FR-PRY-004** | **Pindah tahap dari daftar** | Tahap proyek bisa diubah ke tahap mana pun dari menu baris atau dengan menyeret kartu papan. | • Menu "Pindah tahap" di setiap baris dan kartu berisi tujuh tahap; tahap sekarang ditandai dan disabled<br>• Gerbang mengikuti tabel aturan perpindahan §1.10; gerbang tidak lolos → dialog konfirmasi §2.4 yang menyebut alasannya, kecuali dua gerbang yang selalu ditolak: slot penuh, dengan pesan "Slot kerja penuh: {judul A} dan {judul B}. Kembalikan salah satunya dulu."; dan masalah kontrak saat ke Aset, dengan pesan "KONSEP.md punya {n} masalah kontrak. Perbaiki dulu sebelum produksi." dan tautan "Lihat masalah" ke `/proyek/{slug}#kontrak`<br>• Mundur dari Aset atau Rakit & render → dialog "Pindahkan ke {tahap}? Slot kerja proyek ini dilepas."<br>• Berhasil → `tahap` ditulis ke `proyek.yaml` (level **Data katalog** §1.4), `STATUS.md` dibuat ulang (BR-006), toast FR-KRG-008<br>• Gagal → kartu kembali ke kolom asal dan state error §2.4 | BR-003, BR-006 | Tinggi |
| **FR-PRY-005** | **Mengingat tampilan** | Tampilan dan saringan terakhir disimpan. | • Tampilan, urutan kolom, dan saringan terakhir disimpan di `localStorage` browser<br>• Membuka `/proyek` tanpa parameter → memakai pilihan tersimpan; dengan parameter → parameter menang<br>• Alamat lama `#/papan` dan `#/katalog` membuka tampilan Papan dan Kisi (FR-KRG-006) | — | Sedang |

## 6.3 Wireframe

> **Wireframe: Daftar Proyek (`/proyek`)**
>
> **Layout**
> - Header, lalu judul halaman "Proyek" `--text-h1` dengan jumlah proyek, pengalih tampilan di kanan judul
> - Bilah saringan satu baris yang boleh membungkus, di bawahnya daftar sesuai tampilan; lebar maks. `--content-max-width`, kecuali Papan yang boleh menggulir mendatar
>
> **Komponen**
> - Pengalih tampilan "Tabel", "Papan", "Kisi", dan tombol primer "Ide baru" → `/proyek/baru` (FR-AGN-008)
> - Saringan: select banyak pilihan Tahap, taksonomi, Format, Seri; centang "Masalah kontrak"; kolom cari; tombol "Hapus saringan"
> - Tabel: kolom FR-PRY-001, menu "Pindah tahap" di ujung baris
> - Papan: tujuh kolom tahap, kolom Tayang dan Evaluasi diciutkan
> - Kisi: kartu sampul 9:16
>
> **Behavior**
> - Ganti tampilan atau saringan → isi berubah tanpa muat ulang, parameter alamat diperbarui
> - Seret kartu di Papan → FR-PRY-004; selama seret, kolom yang ditolak gerbang berlatar `--color-surface` dengan garis putus-putus `--color-danger`
> - Memuat, kosong, dan error sesuai §2.4

## 6.5 Ketergantungan

- Bergantung pada: KNL, server katalog (`/api/proyek`, `PATCH /api/proyek/:slug`), `scripts/buat-status.py`
- Menjadi prasyarat bagi: BRD, DTL, SRI

# 7. MODUL: Detail Proyek

Halaman satu proyek. Kepala halaman sama di semua bagian; isi halaman dibagi menjadi bagian-bagian yang dikelompokkan Konsep, Produksi, dan Publikasi.

## 7.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-DTL-001** | Sebagai **Pengelola**, saya ingin melihat langkah berikutnya yang sesuai tahap proyek beserta tombol aksinya agar saya tidak perlu mengingat urutan kerja. | FR-DTL-002 |
| **US-DTL-002** | Sebagai **Pengelola**, saya ingin berpindah antarbagian proyek (naskah, aset, render, caption, dan lainnya) tanpa kehilangan konteks agar pekerjaan satu proyek terasa di satu tempat. | FR-DTL-001 |
| **US-DTL-003** | Sebagai **Pengelola**, saya ingin membaca naskah per babak dan adegan dalam bentuk tabel agar mudah dicocokkan dengan aset. | FR-DTL-004 |
| **US-DTL-004** | Sebagai **Pengelola**, saya ingin menyalin prompt ilustrasi, lembar karakter, dan audio dengan satu klik agar cepat dipindah ke generator. | FR-DTL-005, FR-DTL-007 |
| **US-DTL-005** | Sebagai **Pengelola**, saya ingin melihat status verifikasi setiap fakta agar saya yakin naskah aman ditayangkan. | FR-DTL-006 |
| **US-DTL-006** | Sebagai **Pengelola**, saya ingin menyalin judul, caption, dan tagar per platform agar unggahan cepat dan tidak salah. | FR-DTL-009 |
| **US-DTL-007** | Sebagai **Pengelola**, saya ingin mengisi tautan dan tanggal tayang serta melihat metrik proyek agar hasilnya tercatat di proyek itu sendiri. | FR-DTL-010 |
| **US-DTL-008** | Sebagai **Pengelola**, saya ingin melihat masalah kontrak `KONSEP.md` beserta lokasi dan cara memperbaikinya agar proyek bisa segera masuk produksi. | FR-DTL-003, FR-DTL-011 |
| **US-DTL-009** | Sebagai **Pengelola**, saya ingin membuat narasi, musik, dan SFX dari tab Audio lewat jjcore setelah melihat perkiraan kreditnya agar tidak perlu menyalin prompt ke generator satu per satu. | FR-DTL-012 |
| **US-DTL-010** | Sebagai **Pengelola**, saya ingin mengubah teks dan tag narasi per adegan di tab Audio agar arahan suara bisa disetel tanpa mengubah naskah `KONSEP.md`. | FR-DTL-013 |
| **US-DTL-011** | [DIBATALKAN] Sebagai **Pengelola**, saya ingin membuat ilustrasi dan klip adegan lewat Google Flow dengan lembar karakter sebagai referensi agar tokoh tetap konsisten tanpa menyalin prompt satu per satu. | Digantikan US-DTL-012 (v1.6) |
| **US-DTL-012** | Sebagai **Pengelola**, saya ingin membuat ilustrasi di Google Flow dengan akun Google-ku sendiri sementara katalog menyalin prompt dan mengambil hasil unduhanku agar ilustrasi tetap gratis tanpa memindahkan berkas manual. | FR-DTL-015 |

## 7.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-DTL-001** | **Kepala proyek dan navigasi bagian** | Kepala bersama di semua bagian: breadcrumb, judul, label, tahap, tombol Agen, dan navigasi bagian berkelompok. | • Breadcrumb "Proyek › {judul}" dengan "Proyek" tertaut ke `/proyek`<br>• Judul `--text-h1`; label kanal, label taksonomi (FR-KNL-006), format, dan bila dalam seri "{nama seri} · {sebutanBagian} {part}" tertaut ke `/seri/{slug}`<br>• Di kanan judul (sebaris di layar ≥ 768px): pil tahap yang sekaligus membuka menu "Pindah tahap" (label aksesibel "Tahap: {tahap}. Pindah tahap"), lalu tombol "Agen" → `/proyek/{slug}/agen` (AGN)<br>• Navigasi bagian tiga kelompok dalam satu baris, dipisah garis tipis `--color-border`; nama kelompok hanya sebagai label aksesibel dan tooltip. Konsep: "Ringkasan", "Naskah", "Lembar karakter", "Verifikasi", "Audio". Produksi: "Aset", "Render". Publikasi: "Kartu penutup" (label dari kanal, misalnya "Kartu Ulikan"), "Caption", "Metrik"<br>• Setiap tautan bagian membawa angka ringkas: jumlah adegan, jumlah fakta, "{ada}/{wajib}" aset, status render, jumlah tautan terisi<br>• Bagian aktif memakai `aria-current="page"`; alamat `/proyek/{slug}/{bagian}`; `/proyek/{slug}` = Ringkasan<br>• Proyek carousel: "Naskah" diganti "Slide", "Audio" diganti "Prompt", "Lembar karakter" dan "Render" tetap bila ada datanya<br>• Bagian tambahan kanal (FR-KNL-005) tampil di kelompok yang didaftarkan kanal<br>• Slug tidak ada → halaman "Proyek {slug} tidak ditemukan" dengan tautan "Kembali ke daftar proyek" | — | Tinggi |
| **FR-DTL-002** | **Langkah berikutnya** | Kartu di Ringkasan dan strip ringkas di bagian lain yang berisi aksi tahap sekarang. | • Isi per tahap. Bank ide atau Brief: "Lanjutkan konsep dengan skill {skill kanal}" dan tombol "Salin perintah". Naskah terverifikasi: tombol "Mulai produksi" (gerbang §1.10). Aset: "{ada}/{wajib} berkas wajib", tombol "Buka aset" dan, bila lengkap, "Lanjut ke Rakit & render". Rakit & render: tombol "Render draf" atau "Render final" sesuai yang belum ada, lalu "Tandai tayang". Tayang: "Isi metrik" bila ≥ 7 hari dan kosong. Evaluasi: tanpa tombol<br>• "Tandai tayang" disabled sampai render final ada; menekannya membuka dialog berisi "Tautan TikTok", "Tautan YouTube Shorts" (minimal satu, format URL dicek), "Tanggal tayang" (bawaan hari ini); simpan → `tahap`, `tautan`, `tanggal_tayang` ditulis (level **Data katalog** §1.4)<br>• Tautan tidak valid → "Tautan harus diawali https://"<br>• Strip ringkas di bagian selain Ringkasan memuat teks langkah dan satu tombol utama | BR-003, BR-011 | Tinggi |
| **FR-DTL-003** | **Ringkasan** | Ringkasan konsep, pratinjau, babak, dan masalah kontrak. | • Isi: kartu Langkah berikutnya, ringkasan konsep (latar, tokoh, sudut pandang dari `KONSEP.md`), daftar babak dengan jumlah adegan dan durasi, pemutar pratinjau `@remotion/player` bila ada aset minimal satu adegan<br>• Kotak "Kontrak KONSEP.md" (jangkar `#kontrak`): "0 masalah" dengan ikon `--color-success`, atau daftar masalah dan peringatan sesuai FR-DTL-011<br>• Penyesuaian (mis. TikTok tanpa baris Judul) tampil sebagai catatan `--color-info`, bukan masalah<br>• Catatan proyek (`catatan`) bisa diedit di kotak teks, disimpan saat fokus keluar (level **Data katalog** §1.4) | BR-004 | Tinggi |
| **FR-DTL-004** | **Naskah** | Naskah per babak dalam tabel adegan. Untuk carousel: daftar slide. | • Pilihan babak berupa tab "Babak 1" sampai "Babak {n}" dengan judul babak<br>• Kolom: "Adegan", "Waktu", "Visual", "Narasi", "Teks layar", "Suara"<br>• Setiap baris menandai ketersediaan aset adegan itu: ilustrasi dan narasi (ikon ada atau kurang)<br>• Isi ditampilkan apa adanya dari `KONSEP.md` (level **Sumber** §1.4), tanpa kontrol edit<br>• Carousel: kolom "Slide", "Teks", "Catatan visual" dari `CAROUSEL.md` | BR-004 | Tinggi |
| **FR-DTL-005** | **Lembar karakter** | Lembar karakter tokoh dari `KONSEP.md` dengan prompt dan gambar bila ada. | • Satu kartu per tokoh: nama, tempat gambar `ilustrasi/lembar-{tokoh}.png`, adegan yang memakai tokoh, prompt Gemini<br>• Tombol "Salin prompt" → clipboard, label "Tersalin" 2 detik<br>• Bila tokoh punya kartu di pustaka → lencana "Di pustaka" tertaut ke `/pustaka?jenis=tokoh&kartu={id}`; bila belum → "Belum di pustaka"<br>• Tanpa lembar karakter → state kosong "Proyek ini tidak memakai lembar karakter" | BR-010 | Sedang |
| **FR-DTL-006** | **Verifikasi** | Tabel fakta dan sumber dari bagian verifikasi `KONSEP.md`. | • Ringkasan jumlah per status ("Terverifikasi", "Satu sumber", "Diperbaiki", "Tafsir", "Tidak ditemukan"), setiap status bisa diklik untuk menyaring tabel<br>• Kolom: "No", "Fakta", "Status", "Sumber", "Catatan"<br>• Status "Tidak ditemukan" berwarna `--color-danger`, "Tafsir" dan "Satu sumber" `--color-warning`<br>• Daftar sumber di bawah tabel, tautan dibuka di tab baru | BR-004 | Tinggi |
| **FR-DTL-007** | **Audio** | Naskah narasi per babak, suara narator, cue musik, dan SFX. | • Narasi per babak dengan jumlah karakter dan tombol "Salin narasi babak {n}"<br>• Kotak "Narator": model dan voice dari `KONSEP.md`; voice kosong → teks `--color-warning` "Voice belum dipilih"<br>• Cue musik: nomor, prompt Suno, tombol "Salin"; status berkas `musik/cue-{n}` ada atau kurang<br>• Tabel SFX: adegan, deskripsi, prompt ElevenLabs, status di pustaka<br>• Carousel: bagian ini bernama "Prompt" dan berisi prompt ilustrasi per slide | BR-004 | Tinggi |
| **FR-DTL-008** | **Kartu penutup** | Pratinjau kartu penutup dari titik sambung `kartuPenutup` kanal. | • Pratinjau 9:16 memakai komponen kanal (FR-KNL-005) dan tema kanal<br>• Teks kartu dengan jumlah kata dan batas kata dari kanal; lewat batas → jumlah berwarna `--color-danger`<br>• Daftar sumber kartu<br>• Ulik Malam menampilkan dua kartu, "Bersambung" untuk bagian selain terakhir dan "Jejak" untuk bagian terakhir | BR-002 | Sedang |
| **FR-DTL-009** | **Caption** | Judul, alternatif, caption, dan tagar per platform. | • Dua kolom berdampingan: "YouTube Shorts" dan "TikTok"; satu kolom di bawah `--bp-desktop`<br>• Setiap kolom: judul, judul alternatif, caption dengan jumlah karakter, tagar<br>• Batas karakter: Shorts judul 100, TikTok caption 2.200; lewat batas → jumlah berwarna `--color-danger`<br>• Tombol "Salin judul", "Salin caption", "Salin tagar", dan "Salin semua"<br>• Platform tanpa baris Judul → judul diambil dari ringkasan dengan catatan "Judul diambil dari ringkasan" | BR-004 | Tinggi |
| **FR-DTL-010** | **Metrik** | Tautan, tanggal tayang, dan metrik proyek. | • Isian "Tautan TikTok", "Tautan YouTube Shorts", "Tanggal tayang"; simpan → `tautan` dan `tanggal_tayang` (level **Data katalog** §1.4)<br>• Kotak metrik per platform: views, rata-rata ditonton (detik), persen ditonton, simpan, bagikan, tanggal diperbarui; nilai kosong ditulis "—"<br>• Metrik hanya diisi lewat impor (ALT); halaman ini tidak punya isian angka<br>• Belum tayang → state kosong "Metrik muncul setelah video tayang dan metrik diimpor" | BR-011 | Sedang |
| **FR-DTL-011** | **Keterangan masalah kontrak** | Setiap masalah kontrak dijelaskan cukup rinci untuk diperbaiki, dan bisa diserahkan ke agen. | • `paket/urai-konsep` mengembalikan setiap masalah sebagai objek berisi `kode`, `pesan`, `baris` (nomor baris di `KONSEP.md`, bila bisa ditentukan), `bagian` (judul bagian), dan `saran`<br>• Setiap kode masalah punya teks `saran` tetap yang menyebut bentuk yang benar, misalnya untuk kolom naskah: "Judul kolom tabel babak harus persis: Adegan, Waktu, Visual, Narasi, Teks layar, Suara."<br>• Tampilan per masalah: ikon `--color-danger`, pesan, "Baris {n} · {bagian}", saran, dan tombol "Salin" yang menyalin pesan, lokasi, dan saran sekaligus<br>• Daftar ditutup ringkasan "{n} masalah menahan proyek ini masuk Aset. Perbaiki lewat skill {skill kanal} atau dengan agen."<br>• Tombol "Perbaiki dengan agen" → `/proyek/{slug}/agen` dengan tugas "Perbaiki masalah kontrak" terpilih (FR-AGN-002)<br>• Di bawah kotak kontrak, bila kanal punya skill untuk proyek ini: teks "Pemeriksa ini hanya mengecek format. Kesesuaian isi dengan aturan skill {skill} dinilai Claude." dan tombol "Cek dengan skill" → `/proyek/{slug}/agen?tugas=cek-skill&jalan=1`; panel Agen langsung menjalankan tugas itu satu kali (hanya untuk tugas baca-saja), lalu `jalan` dihapus dari alamat agar muat ulang tidak menjalankannya lagi<br>• Tombol "Salin perintah skill" menyalin perintah `claude` untuk merevisi `KONSEP.md` dengan skill kanal, berisi daftar masalah<br>• Setelah `KONSEP.md` disimpan dan masalah = 0 → kotak berganti "0 masalah", tombol "Mulai produksi" aktif tanpa muat ulang (FR-KRG-005)<br>• Peringatan tampil dengan ikon `--color-warning` dan keterangan "Tidak menahan produksi" | BR-004 | Tinggi |
| **FR-DTL-012** | **Pembuatan audio lewat jjcore** | Tombol di tab Audio memanggil server MCP jjcore (`https://jjcore.id/mcp`, alat `generate_speech`, `generate_music`, `generate_sound_effect`, `list_voices`, `get_job`) dari server katalog, lalu mengunduh hasilnya ke folder aset proyek. | • Kunci dibaca dari `JJCORE_API_KEY` di `.env` dan tidak pernah dikirim ke browser; tanpa kunci → kotak "jjcore" berisi petunjuk membuat kunci di jjcore.id/mcp-server, tombol pembuatan tidak tampil<br>• "Pilih voice" / "Ganti voice": dialog cari voice (`list_voices`, bahasa `id`) dan pilihan model; "Pakai" menulis `jjcore_voice_id`, `jjcore_voice`, dan `jjcore_model` (bila dipilih) ke `proyek.yaml`<br>• "Buat narasi babak {n} dengan jjcore": satu klip per adegan ber-narator di babak itu (adegan bunyi kunci dilewati), disimpan `narasi/adegan-NN.<ext>` dan kata berwaktu `narasi/kata/adegan-NN.words.json`; disabled dengan title "Pilih voice jjcore dulu" selama voice belum dipilih<br>• "Buat dengan jjcore" per cue → `musik/cue-{n}-{nama}.<ext>` (instrumental bila style memuat "instrumental" atau "no vocals"); "Buat" per SFX → nama berkas sama dengan `paket/video/siapkan.mjs`; SFX suasana (pola `SUASANA`) dibuat loop 10 detik, lainnya 3 detik<br>• Sebelum membuat selalu tampil dialog "{judul} dengan jjcore?" berisi perkiraan biaya: dari `dry_run` bila alatnya mendukung, selain itu "±{n} kredit" dihitung dari tarif jjcore (narasi ½ kredit per karakter untuk `eleven_v4_turbo` dan `eleven_flash_v2_5`, 1 untuk model lain; musik 38 kredit per detik; SFX 10 kredit per detik) disertai rinciannya, daftar berkas tujuan, dan peringatan berkas yang akan diganti; pembuatan hanya berjalan setelah "Buat sekarang"<br>• Pembuatan berjalan sebagai tugas latar (FR-KRG-007) berkunci `jjcore:{slug}:{jenis}:{nomor}`; job ditunggu lewat `get_job` paling lama 15 menit<br>• Semua berkas diunduh dulu; jumlah berkas kurang dari yang dibutuhkan → tugas "Gagal" dan tidak ada berkas yang ditulis<br>• Berkas lama bernama sama dipindah ke `_lama/` di foldernya sebelum ditimpa<br>• Argumen disesuaikan dengan `inputSchema` dari `tools/list`; argumen wajib yang tidak dikenal katalog → galat yang menyebut namanya | — | Sedang |
| **FR-DTL-013** | **Penyunting teks narasi suara** | Teks ElevenLabs per babak bisa diubah per adegan, dengan tombol tag. Perubahan disimpan di `proyek/<slug>/narasi-suara.json`; `KONSEP.md` tidak diubah. | • Bagian "Teks ElevenLabs · {n} karakter" berisi satu kotak teks per adegan ber-narator (adegan bunyi kunci dilewati), maks. 5.000 karakter<br>• Bilah "Sisipkan tag di posisi kursor:" berisi tag yang dipakai di konsep (paling sering dulu) lalu tag umum Eleven v3; klik → `[tag] ` disisipkan di posisi kursor kotak yang terakhir difokus<br>• Ada perubahan → tombol "Simpan" (juga Ctrl+S) dan "Batalkan"; adegan yang sudah diubah diberi label "diubah" dan tombol "Kembalikan ke naskah"<br>• Teks yang sama dengan naskah atau dikembalikan → entrinya dihapus; berkas kosong dihapus<br>• Kata-kata (tanpa tag) berbeda dari naskah → peringatan "Kata-katanya berbeda dari naskah. Subtitle tetap memakai naskah KONSEP.md, jadi suara dan subtitle bisa tidak cocok."<br>• Teks yang diubah dipakai "Salin teks babak" dan pembuatan narasi jjcore (FR-DTL-012)<br>• Berkas berubah di luar katalog → konflik NFR-003 | — | Sedang |
| **FR-DTL-014** | **[DIBATALKAN] Ilustrasi dan klip lewat Google Flow (useapi.net)** | Dihapus di v1.6: layanan berbayar. Digantikan FR-DTL-015. | • — | — | Sedang |
| **FR-DTL-015** | **Sesi Google Flow setengah otomatis** | Blok "Google Flow · setengah otomatis" di tab Aset: Pengelola menempel prompt dan menekan Generate di Flow dengan akunnya sendiri; katalog menyalin prompt per adegan, mengamati folder unduhan, dan memasukkan gambar yang diunduh ke variasi adegan yang sedang dikerjakan. | • Persiapan: nama proyek Flow (judul proyek) dengan "Salin nama"; lembar karakter dengan nama aset `@Nama`, "Salin nama aset", "Buka gambar lembar", dan centang "Sudah di Flow" yang disimpan per proyek; path folder unduhan dengan "Salin path"; centang "Pindahkan berkas dari folder unduhan" (bawaan aktif; tidak dicentang → disalin); pilihan adegan "Yang belum punya ilustrasi atau variasi" atau "Semua adegan"<br>• Folder unduhan bawaan `$ASET_DIR/_unduhan` (bisa diganti `FLOW_UNDUHAN` di `.env`); hanya PNG, JPG, WEBP, dan video MP4/WEBM/MOV di tingkat teratas; berkas dengan pasangan `.part` atau `.crdownload`, berkas kosong, dan berkas yang belum diam 1,2 detik belum diambil<br>• "Mulai sesi · {n} adegan" menyalin prompt adegan pertama ke clipboard; tombol disabled bila tidak ada adegan, label "Semua adegan sudah punya ilustrasi"<br>• Sesi berjalan: judul "Sesi Flow · adegan {NN}", "{i} dari {n} adegan", batang kemajuan, strip nomor adegan (klik → pindah adegan dan salin promptnya; tanda • = variasi menunggu dipilih), narasi adegan, aset di prompt (yang belum dicentang ditandai warna sorot dengan teks "{nama} belum dicentang di Flow"), prompt dengan "Salin lagi", dan 4 langkah singkat<br>• Gambar yang masuk folder unduhan setelah adegan diaktifkan (toleransi 1,5 detik) masuk ke `ilustrasi/_variasi/adegan-NN/<putaran>-vK.<ext>` beserta `<putaran>.json` (`sumber: flow-manual`, prompt, nama berkas asli); video menjadi `ilustrasi/adegan-NN.<ext>` dan klip lama ke `_lama/`; berkas yang sudah diproses dicatat di `$ASET_DIR/_flow/unduhan.json` dan tidak dimasukkan dua kali<br>• Server memantau folder sendiri; halaman juga bertanya ulang tiap 2,5 detik selama sesi berjalan. Kotak kanan: "Menunggu gambar baru di folder unduhan…" → "{n} berkas masuk ke adegan {NN}" dengan gambar dan pilihan "Pindahkan ke…" adegan lain; gambar juga bisa diseret ke kotak itu (PNG, JPG, WEBP, maks. 40 MB; jenis lain → "Seret gambar PNG, JPG, atau WEBP.")<br>• "Adegan berikutnya ({NN}) →" disabled sampai minimal satu berkas masuk; di adegan terakhir labelnya "Selesai"; "Lewati" menandai adegan dilewati; keduanya menyalin prompt adegan berikutnya<br>• Satu sesi aktif di semua proyek: memulai atau melanjutkan sesi di proyek lain menjeda sesi ini, dan persiapan menampilkan "Sesi Flow sedang berjalan di proyek {slug}; memulai di sini menjedanya."<br>• "Jeda sesi" → ringkasan: "Sesi dijeda di adegan {NN}" atau "Sesi selesai", hitungan menunggu dipilih, sudah dipakai, dilewati, belum dikerjakan, tabel per adegan dengan "Pilih variasi", "Lanjutkan dari adegan {NN}", dan "Tutup sesi"; unduhan selama dijeda tidak masuk otomatis; menutup sesi tidak menghapus variasi dan mempertahankan centang "Sudah di Flow"<br>• "Impor banyak ({n} berkas)" tampil bila folder unduhan berisi berkas yang belum masuk: tabel berkas urut waktu unduh, adegan ditebak dari urutan dan "Hasil per adegan" (1–4, bawaan 2) atas adegan tujuan berurutan; baris kelompok terakhir yang tidak penuh dan berkas tanpa adegan ditandai latar `--color-warning` dengan pesan "{n} baris perlu dicek: jumlah berkas tidak pas dengan hasil per adegan."; tiap baris bisa diubah atau "Lewati"; "Masukkan {n} berkas" → toast "{n} berkas masuk ke variasi {m} adegan"; berkas yang sudah hilang dari folder → galat "{nama} tidak ada lagi di folder unduhan."<br>• Dialog "Pilih variasi adegan {NN}" (dari ringkasan, sesi, dan pratinjau adegan bila ada variasi; label "Pilih variasi ({n} baru)" bila putaran terbaru belum dipilih): variasi dikelompokkan per putaran, terbaru di atas; "Pakai variasi ini" menyalin ke `ilustrasi/adegan-NN.<ext>`, ilustrasi lama dipindah ke `_lama/`, pilihan dicatat di `dipilih.txt`; adegan yang masih punya klip → toast "Adegan ini masih punya klip video dari ilustrasi lama; buat ulang klipnya bila perlu."<br>• Gagal menyimpan → toast galat, sesi tidak berubah | — | Sedang |

## 7.3 Wireframe

**Sketsa: Detail Proyek**

```
┌───────────────────────────────── Header ─────────────────────────────────┐
├──────────────────────────────────────────────────────────────────────────┤
│ Proyek › Judul                                                           │
│ Judul proyek                                     (Naskah terverifikasi) [Agen] │
│ Langkah berikutnya: ............................. [Mulai produksi]       │
│ KONSEP Ringkasan Naskah Lembar Verifikasi Audio │ PRODUKSI Aset Render │ PUBLIKASI ... │
├──────────────────────────────────────────────────────────────────────────┤
│ Isi bagian                                                               │
└──────────────────────────────────────────────────────────────────────────┘
```

> **Wireframe: Detail Proyek (`/proyek/:slug`)**
>
> **Layout**
> - Header, lalu kepala proyek selebar `--content-max-width`, lalu isi bagian Ringkasan
> - Ringkasan dua kolom 2:1: kiri kartu Langkah berikutnya, ringkasan konsep, babak; kanan pratinjau 9:16 dan kotak kontrak; satu kolom di bawah `--bp-desktop`
>
> **Komponen**
> - Kepala proyek (FR-DTL-001) dengan tema kanal proyek
> - Kartu Langkah berikutnya berlatar `--color-surface`, garis tepi `--color-primary`, tombol primer
> - Ringkasan konsep, daftar babak, pemutar pratinjau, kotak kontrak, kotak catatan
>
> **Behavior**
> - Strip Langkah berikutnya disembunyikan di Ringkasan karena kartunya sudah tampil
> - Perubahan `KONSEP.md` atau aset → isi diperbarui tanpa muat ulang (FR-KRG-005)
> - Memuat, kosong, dan error sesuai §2.4

> **Wireframe: Bagian Proyek (`/proyek/:slug/:bagian`)**
>
> **Layout**
> - Kepala proyek sama dengan Ringkasan, ditambah strip Langkah berikutnya di bawah judul
> - Isi bagian selebar konten; Caption dua kolom; Aset dan Render memakai layout modul PRO
>
> **Komponen**
> - Naskah: tab babak dan tabel adegan (FR-DTL-004)
> - Lembar karakter: kartu tokoh (FR-DTL-005)
> - Verifikasi: pil status yang bisa diklik, tabel fakta, daftar sumber (FR-DTL-006)
> - Audio: narasi per babak, kotak narator, cue musik, tabel SFX (FR-DTL-007)
> - Kartu penutup: pratinjau 9:16 dan teks (FR-DTL-008)
> - Caption: kolom Shorts dan TikTok dengan tombol salin (FR-DTL-009)
> - Metrik: isian tautan dan kotak metrik (FR-DTL-010)
>
> **Behavior**
> - Pindah bagian → isi berganti tanpa muat ulang, posisi gulir kembali ke kepala, fokus ke judul bagian
> - `:bagian` tidak dikenal → dialihkan ke `/proyek/{slug}` dengan toast "Bagian {bagian} tidak ada"
> - Tombol salin memberi umpan balik "Tersalin" 2 detik; gagal menyalin → "Tidak bisa menyalin. Pilih teks lalu salin manual."

## 7.5 Ketergantungan

- Bergantung pada: KNL, `paket/urai-konsep`, `paket/urai-carousel`, `@remotion/player`, PRO (bagian Aset dan Render), AGN (tombol Agen)

# 8. MODUL: Produksi

Isi bagian Aset dan Render di Detail Proyek, serta alat yang terikat satu proyek: pemeriksaan aset, Rapikan aset, potong narasi, dialog, data peta, panen pustaka, render, dan Remotion Studio.

## 8.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-PRO-001** | Sebagai **Pengelola**, saya ingin melihat aset mana yang sudah ada dan mana yang kurang per adegan agar saya tahu apa yang harus dibuat. | FR-PRO-001 |
| **US-PRO-002** | Sebagai **Pengelola**, saya ingin berkas yang namanya salah dirapikan otomatis dengan usulan yang bisa saya setujui agar saya tidak mengganti nama satu per satu. | FR-PRO-002 |
| **US-PRO-003** | Sebagai **Claude Code**, saya ingin menerima daftar berkas dan nama yang diharapkan agar usulan penamaan yang saya berikan cocok dengan kontrak aset. | FR-PRO-002 |
| **US-PRO-004** | Sebagai **Pengelola**, saya ingin menjalankan alat proyek (potong narasi, dialog, data peta, panen pustaka) langsung dari halaman proyek agar tidak perlu memilih slug lagi. | FR-PRO-003 |
| **US-PRO-005** | Sebagai **Pengelola**, saya ingin merender draf, final, dan sampul dari halaman proyek dan melihat hasilnya agar seluruh produksi selesai di katalog. | FR-PRO-004, FR-PRO-005 |
| **US-PRO-006** | Sebagai **Pengelola**, saya ingin membuka Remotion Studio untuk proyek ini agar bisa menyetel detail yang tidak ada di katalog. | FR-PRO-006 |

## 8.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-PRO-001** | **Bagian Aset** | Progres dan kotak aset per adegan dari `$ASET_DIR/proyek/<slug>/`. | • Bilah progres per jenis: "Ilustrasi", "Narasi", "Musik", "SFX", "Lembar karakter", "Sampul", masing-masing "{ada}/{wajib}"<br>• Kotak per adegan: gambar `ilustrasi/adegan-{NN}.png` atau kotak kosong bertuliskan "Adegan {NN}", ikon narasi ada atau kurang, nama berkas yang diharapkan<br>• Klik kotak → pratinjau besar dan path lengkap dengan tombol "Salin path"<br>• Berkas yang tidak cocok dengan pola nama (bagian "Berkas lain") ditampilkan terpisah dengan jumlahnya<br>• Data dari `GET /api/proyek/{slug}` dan diperbarui otomatis saat berkas di `$ASET_DIR` berubah (FR-KRG-005)<br>• Folder aset belum ada → state kosong "Folder aset belum dibuat" dengan path lengkap dan tombol "Salin path" | BR-009 | Tinggi |
| **FR-PRO-002** | **Rapikan aset** | Pencocokan nama berkas dengan kontrak aset: aturan bawaan lalu pemeriksaan CLD baca-saja, hasilnya berupa usulan per berkas. | • Tombol "Rapikan aset" aktif bila ada "Berkas lain"; disabled dengan keterangan "Semua berkas sudah bernama benar" bila tidak ada<br>• Usulan per berkas: nama sekarang → nama usulan, sumber ("Aturan" atau "Claude"), alasan singkat; tombol "Terapkan", "Abaikan"; tombol "Terapkan semua"<br>• Tombol "Periksa dengan Claude" menjalankan CLD baca-saja (BR-012) per kelompok berkas dengan batas 180 detik per kelompok; tombol berganti "Batalkan pemeriksaan" selama berjalan<br>• Usulan yang bentrok (dua berkas ke nama yang sama) ditandai "Bentrok" dan tidak bisa diterapkan sampai salah satunya diabaikan<br>• "Terapkan" mengganti nama berkas di `$ASET_DIR` (level **Hasil alat** §1.4); tombol "Urungkan" tersedia untuk penerapan terakhir<br>• Claude Code tidak terpasang → "Claude Code tidak ditemukan. Pasang dan masuk dengan `claude` di terminal." dan usulan aturan tetap tampil | BR-009, BR-012 | Tinggi |
| **FR-PRO-003** | **Alat proyek** | Alat repo yang terikat satu proyek dijalankan dari bagian Aset dengan slug terisi otomatis. | • Tombol: "Potong narasi" (`potong`, isian opsional "Babak (kosong = semua)", pola angka dipisah spasi), "Susun dialog" (`dialog`, pratinjau lalu tulis), "Data peta dasar" (`peta-dasar`), "Data peta warna" (`peta-warna`), "Panen ke pustaka" (`panen`, pratinjau lalu tulis), "Cek aset" (`cek-aset`)<br>• Tombol data peta hanya tampil bila naskah punya adegan peta<br>• Alat berjalan sebagai tugas (FR-KRG-007) dan log tampil di panel di bawah tombol<br>• Alat dengan langkah pratinjau menampilkan hasil pratinjau dan tombol "Tulis" sebelum menulis<br>• Hasil ditulis ke `$ASET_DIR` atau `pustaka/` (level **Hasil alat** §1.4)<br>• Satu alat yang sama tidak bisa dijalankan dua kali bersamaan untuk proyek yang sama; tombolnya disabled selama berjalan | BR-009, BR-010 | Tinggi |
| **FR-PRO-004** | **Render** | Render video draf, final, dan sampul lewat komposisi Remotion bersama. | • Tiga kartu: "Draf", "Final", "Sampul"; masing-masing berisi status, waktu render terakhir, ukuran berkas, tombol jalankan<br>• "Render draf" boleh dijalankan meski aset belum lengkap; adegan tanpa ilustrasi diganti kotak bertuliskan nomor adegan<br>• "Render final" ditolak selama ada berkas wajib kurang: "Render final butuh semua berkas wajib. Kurang {n} berkas." dengan tautan ke `/proyek/{slug}/aset`<br>• Render berjalan sebagai tugas (FR-KRG-007) dengan persentase dari log Remotion<br>• Selesai → `render` dan `tanggal_render` ditulis ke `proyek.yaml` (level **Data katalog** §1.4), hasil di `$ASET_DIR/proyek/{slug}/render/` (level **Hasil alat** §1.4)<br>• Hanya satu render berjalan sekaligus di seluruh katalog; render kedua masuk antrean tugas dengan status "Menunggu" | BR-003, BR-009 | Tinggi |
| **FR-PRO-005** | **Pratinjau hasil dan posisi sampul** | Pemutar untuk hasil render dan penyetel posisi sampul per platform. | • Pemutar video hasil render draf atau final dari `/media/`<br>• Penyetel sampul: pilihan platform "TikTok" atau "YouTube Shorts", geser untuk posisi x dan y, kontrol "Skala" 1,00–2,00; tersimpan ke `sampul` di `proyek.yaml` (level **Data katalog** §1.4)<br>• Pratinjau sampul memakai aturan `logoDiSampul` dan `labelTaksonomi` kanal (FR-KNL-006) | BR-002, BR-013 | Sedang |
| **FR-PRO-006** | **Remotion Studio** | Membuka Remotion Studio untuk komposisi proyek ini. | • Tombol "Buka Remotion Studio" menjalankan `/api/proyek/{slug}/studio` dan membuka tab baru setelah server Studio siap<br>• Studio sudah berjalan → tombol berlabel "Studio berjalan · Buka" dan langsung membuka tab<br>• Gagal mulai → toast `--color-danger` dengan pesan dari log | — | Rendah |

## 8.3 Wireframe

**Sketsa: Bagian Aset**

```
┌ Kepala proyek ───────────────────────────────────────────────────────────┐
├──────────────────────────────────────────────────────────────────────────┤
│ Ilustrasi 9/16 ▓▓▓▓░░  Narasi 0/16 ░░░░  Musik 0/3  SFX 0/16  Sampul 0/1 │
│ [Rapikan aset] [Potong narasi] [Susun dialog] [Panen ke pustaka] ...     │
│ Usulan: IMG_123.png → ilustrasi/adegan-04.png  (Terapkan) (Abaikan)      │
│ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐                                         │
│ │01││02││03││04││05││06││07││08│  ...                                    │
│ └──┘└──┘└──┘└──┘└──┘└──┘└──┘└──┘                                         │
└──────────────────────────────────────────────────────────────────────────┘
```

Wireframe bagian Aset dan Render tercakup di blok **Bagian Proyek** (§7.3); detail tata letaknya:

- **Aset:** bilah progres per jenis, baris tombol alat proyek, panel usulan Rapikan aset, kisi kotak adegan 6 kolom di desktop dan 3 di ponsel, lalu "Berkas lain". Panel log tugas muncul di bawah tombol saat alat berjalan.
- **Render:** tiga kartu render berdampingan, pemutar hasil di bawahnya, penyetel sampul di kanan pemutar, tombol "Buka Remotion Studio" di kanan atas.

## 8.5 Ketergantungan

- Bergantung pada: DTL, `paket/video` (render dan alat), `server/claude.mjs`, `scripts/panen-pustaka.py`, Claude Code CLI
- Menjadi prasyarat bagi: SRI (video gabungan memakai render)

# 9. MODUL: Agen

Panel samping tempat PGL memberi tugas kepada Claude Code dengan konteks proyek atau seri yang sudah terisi. Mekanismenya Claude Code CLI mode headless (§2.1). Panel tersedia di Detail Proyek dan Detail Seri.

## 9.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-AGN-001** | Sebagai **Pengelola**, saya ingin membuka panel agen dari halaman proyek dengan konteks proyek sudah terisi agar saya tidak perlu mengetik slug, path, atau nama skill. | FR-AGN-001 |
| **US-AGN-002** | Sebagai **Pengelola**, saya ingin memilih tugas siap pakai yang sesuai tahap proyek agar pekerjaan umum bisa dimulai dengan satu klik. | FR-AGN-002 |
| **US-AGN-003** | Sebagai **Pengelola**, saya ingin menulis perintah bebas dan melihat langkah kerja agen saat berjalan agar saya tahu apa yang sedang dilakukan. | FR-AGN-003 |
| **US-AGN-004** | Sebagai **Pengelola**, saya ingin memilih apakah agen hanya membaca atau boleh mengusulkan perubahan agar risiko setiap tugas sesuai keinginan saya. | FR-AGN-004 |
| **US-AGN-005** | Sebagai **Pengelola**, saya ingin meninjau setiap usulan sebagai diff lalu menerapkan atau menolaknya agar tidak ada berkas yang berubah tanpa persetujuan saya. | FR-AGN-005 |
| **US-AGN-006** | Sebagai **Pengelola**, saya ingin memindahkan pekerjaan panjang ke terminal dengan konteks yang sama agar tidak perlu menjelaskan ulang. | FR-AGN-006 |
| **US-AGN-007** | Sebagai **Claude Code**, saya ingin menerima konteks proyek, aturan kanal, dan batas cakupan dalam prompt agar hasil kerja saya sesuai aturan repo. | FR-AGN-001, FR-AGN-004 |
| **US-AGN-008** | Sebagai **Pengelola**, saya ingin memulai brainstorming seri atau proyek baru dari ide awal bersama agen di katalog agar konsep tersusun tanpa pindah ke Claude. | FR-AGN-007, FR-AGN-008 |
| **US-AGN-009** | Sebagai **Pengelola**, saya ingin menjawab pertanyaan agen dan melihat dokumen yang ditulisnya dalam satu percakapan yang tersimpan agar brainstorming bisa dilanjutkan kapan saja. | FR-AGN-009 |
| **US-AGN-010** | Sebagai **Pengelola**, saya ingin form seri atau proyek terisi dari hasil brainstorming lalu memeriksanya sebelum membuat agar tidak mengetik ulang dan repo hanya berubah atas persetujuan saya. | FR-AGN-009, FR-AGN-010 |
| **US-AGN-011** | Sebagai **Claude Code**, saya ingin menerima skill, aturan, dan folder kerja draf dalam prompt agar saya bisa mengikuti skill tanpa AskUserQuestion dan tanpa menulis ke repo. | FR-AGN-007 |
| **US-AGN-012** | Sebagai **Pengelola**, saya ingin memilih model dan effort Claude untuk brainstorming, termasuk bawaannya dan menggantinya di tengah percakapan, agar mutu dan pemakaian kuota sesuai kebutuhan tiap ide. | FR-AGN-011 |
| **US-AGN-013** | Sebagai **Claude Code**, saya ingin membuka halaman web di browser terpisah bila pencarian web biasa tidak cukup agar riset brainstorming bisa memakai situs berbasis JavaScript. | FR-AGN-012 |

## 9.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-AGN-001** | **Panel dan konteks** | Panel di sisi kanan Detail Proyek atau Detail Seri dengan konteks otomatis. | • Dibuka dari tombol "Agen" di kepala proyek atau seri; alamat `/proyek/{slug}/agen`; tombol tutup ber-`aria-label` "Tutup panel agen" atau Esc → kembali ke bagian sebelumnya<br>• Pil konteks: slug, nama kanal, tahap, skill genre kanal (`skill` di `kanal.json`)<br>• Prompt sistem yang dikirim berisi: slug, kanal, tahap, path `KONSEP.md` atau `CAROUSEL.md`, path `$ASET_DIR/proyek/{slug}/`, skill kanal, aturan kanal, dan kalimat batas cakupan "Hanya baca dan ubah berkas di proyek/{slug}/. Jangan menjalankan git."<br>• Prompt dikirim lewat stdin, tidak pernah sebagai argumen perintah<br>• Panel menyimpan percakapan selama server berjalan; membuka panel lagi menampilkan percakapan terakhir proyek itu | BR-014 | Sedang |
| **FR-AGN-002** | **Tugas sesuai tahap** | Daftar tugas siap pakai yang berubah sesuai tahap. | • Judul "Tugas untuk tahap {tahap}"<br>• Semua tahap: "Cek konsep terhadap skill {skill}" (baca-saja; Claude membaca `.claude/skills/{skill}/SKILL.md` dan bagian "Preferensi tetap" di `CLAUDE.md`, lalu menjawab dengan kesimpulan "Sesuai skill", "Sesuai dengan catatan", atau "Perlu revisi", tabel temuan berisi Tingkat, Bagian konsep, Aturan skill, dan Usulan perbaikan, paling banyak 15 baris, serta daftar aturan yang sudah dipenuhi)<br>• Bank ide dan Brief: "Lanjutkan konsep", "Cari ide serupa di proyek lain"<br>• Naskah terverifikasi: "Perbaiki masalah kontrak" (hanya tampil bila ada masalah; tugas pertama dalam daftar; izin otomatis "Boleh mengusulkan perubahan"; prompt berisi daftar masalah lengkap dengan kode, baris, dan saran FR-DTL-011), "Periksa caption terhadap aturan kanal", "Pilih voice narator", "Cek pustaka untuk tokoh dan SFX", "Revisi konsep dengan {skill}"<br>• Aset dan Rakit & render: "Periksa aset", "Cari aset pustaka yang bisa dipakai ulang"<br>• Tayang dan Evaluasi: "Tulis ringkasan evaluasi dari metrik"<br>• Tugas yang ditandai panjang ("Revisi konsep dengan {skill}", "Lanjutkan konsep") tidak dijalankan di panel; menekannya menjalankan FR-AGN-006<br>• Daftar tugas didefinisikan di berkas konfigurasi katalog dan boleh ditambah kanal lewat `kanal.json` | BR-014 | Sedang |
| **FR-AGN-003** | **Perintah bebas dan langkah kerja** | Kotak perintah, tombol kirim, dan tampilan langkah kerja yang mengalir. | • Kotak teks berlabel "Perintah untuk agen", placeholder "Minta sesuatu tentang proyek ini…"; tombol "Kirim" disabled bila kosong; Ctrl+Enter mengirim<br>• CLD dijalankan dengan `claude -p --output-format stream-json`; setiap pemakaian alat tampil sebagai baris langkah ("Membaca KONSEP.md", "Mencari di pustaka/") dan jawaban teks tampil mengalir<br>• Pesan galat API buatan CLD sendiri (baris `assistant` dengan `isApiErrorMessage`, `apiError`, `error`, atau model `<synthetic>`, misalnya "API Error: The response stopped arriving") tidak langsung tampil. Jika sesudahnya agen masih menghasilkan langkah atau teks → pesan dibuang. Jika tidak pulih sampai proses selesai → tampil sebagai baris galat, kecuali hasil akhirnya sudah galat atau tugas dihentikan<br>• Tombol "Hentikan" selama berjalan → proses dihentikan, baris terakhir "Dihentikan"<br>• Batas waktu 10 menit per tugas; lewat → dihentikan dengan pesan "Tugas dihentikan setelah 10 menit"<br>• Pesan lanjutan memakai sesi yang sama (`claude --resume`)<br>• Claude Code tidak ditemukan atau belum login → "Claude Code tidak ditemukan atau belum masuk. Jalankan `claude` di terminal untuk masuk." | BR-014 | Sedang |
| **FR-AGN-004** | **Izin agen** | Dua mode izin yang menentukan alat yang boleh dipakai CLD. | • Pilihan "Baca-saja" (bawaan setiap panel dibuka) dan "Boleh mengusulkan perubahan" dengan keterangan masing-masing di bawahnya<br>• Baca-saja: `--allowedTools Read,Glob,Grep`; tidak ada berkas yang berubah<br>• Boleh mengusulkan: katalog menyalin `proyek/{slug}/` (atau `seri/{slug}/`) ke folder sementara di luar repo, CLD dijalankan dengan direktori kerja folder itu dan `Read,Glob,Grep,Edit,Write`<br>• Di kedua mode `Bash`, `WebFetch`, `WebSearch`, dan `NotebookEdit` selalu dilarang lewat `--disallowedTools`<br>• Izin tidak bisa diubah selama tugas berjalan | BR-012 | Tinggi |
| **FR-AGN-005** | **Usulan dan diff** | Perubahan di folder sementara ditampilkan sebagai diff per berkas dan baru ditulis setelah disetujui. | • Setelah tugas selesai, katalog membandingkan folder sementara dengan aslinya; setiap berkas berubah tampil dengan path relatif repo dan "+{a} −{b} baris"<br>• Diff baris dengan tambahan `--color-success` dan hapusan `--color-danger`; berkas baru ditandai "Berkas baru"<br>• Tombol "Terapkan" dan "Tolak" per berkas, serta "Terapkan semua"<br>• "Terapkan" menulis berkas ke repo (level **Usulan agen** §1.4) dan menampilkan toast FR-KRG-008; tombol "Urungkan" mengembalikan isi sebelumnya selama panel terbuka<br>• Berkas di luar cakupan (§1.4) tidak ditampilkan sebagai usulan dan dicatat "Diabaikan: {path} di luar proyek"<br>• Berkas asli berubah sejak tugas dimulai → "Terapkan" ditolak dengan pesan "Berkas berubah sejak agen mulai. Jalankan ulang tugas."<br>• Folder sementara dihapus setelah semua usulan diterapkan atau ditolak, atau saat panel ditutup | BR-004, BR-012 | Tinggi |
| **FR-AGN-006** | **Lanjutkan di terminal** | Menyalin perintah `claude` dengan konteks yang sama untuk dijalankan di terminal. | • Tombol "Lanjutkan di terminal" di kaki panel<br>• Isi clipboard: `cd` ke akar repo lalu `claude` dengan prompt pembuka berisi konteks FR-AGN-001 dan tugas yang dipilih; bila ada sesi → `claude --resume {id sesi}`<br>• Label berganti "Perintah tersalin" selama 2 detik<br>• Tidak ada proses yang dijalankan oleh katalog | BR-014 | Sedang |
| **FR-AGN-007** | **Mulai brainstorming** | Panel di `/seri/baru` dan `/proyek/baru` yang membuat draf dari ide awal dan menjalankan CLD dengan skill pilihan. | • Field: "Kanal" (select, wajib, bawaan kanal aktif), "Skill" (select, wajib; proyek: `skill.genre` kanal; seri: `skill.seri` ditambah `skill.genre`; satu pilihan → terpilih otomatis), "Ide awal" (textarea, wajib, maks. 4000 karakter)<br>• Tombol "Mulai brainstorming" disabled sampai skill dan ide terisi; berhasil → `/{jenis}/baru?ide={id}`<br>• Kanal atau skill di luar daftar → "Pilih kanal." atau "Pilih skill."; ide kosong → "Tulis ide awal dulu."<br>• Draf disimpan di `IDE_DIR/{id}/` (bawaan `~/.local/share/katalog-ulik/ide/`), di luar repo; CLD bekerja di `IDE_DIR/{id}/ruang/` dengan akar repo ditambahkan sebagai direktori baca (opsi add-dir)<br>• Prompt (lewat stdin) meminta CLD membaca `.claude/skills/{skill}/SKILL.md`, `CLAUDE.md`, dan `pustaka/`; mengikuti tahap skill dan berhenti di akhir setiap tahap; bertanya lewat daftar bernomor dengan opsi a/b/c dan tanda "(saran)", tanpa AskUserQuestion, artifact, atau Docs; menulis `SERI.md` dan `bagian-{n}/KONSEP.md` (seri) atau `proyek/KONSEP.md` (proyek) di folder kerja; memperbarui `ide.json`; tidak menulis `proyek.yaml`, `seri.yaml`, `STATUS.md`, dan tidak menjalankan git<br>• Alat: `Read,Glob,Grep,Edit,Write,WebSearch,WebFetch`; `Bash`, `NotebookEdit`, serta `Edit` dan `Write` di akar repo dan `$ASET_DIR` dilarang lewat `--disallowedTools` (pengecualian FR-AGN-004: riset web diizinkan untuk brainstorming)<br>• Kolom "Draf yang belum selesai": judul (nama atau judul dari `ide.json`, atau 80 karakter awal ide), skill, jumlah pesan, waktu terakhir; klik → draf; tombol "Buang" → dialog "Buang draf?" §2.4 dengan aksi "Buang draf"; draf yang sudah dibuat tidak tampil; kosong → "Belum ada draf. Draf tersimpan otomatis dan bisa dilanjutkan kapan saja." | BR-015 | Sedang |
| **FR-AGN-008** | **Ide baru** | Halaman `/proyek/baru` untuk brainstorming satu proyek. | • Tombol primer "Ide baru" di kepala Daftar Proyek → `/proyek/baru`<br>• Breadcrumb "Proyek › Ide baru", judul "Ide baru"; tanpa `?ide=` → panel FR-AGN-007 jenis proyek; dengan `?ide={id}` → obrolan FR-AGN-009 dan form proyek<br>• Form proyek: "Kanal" (terkunci ke kanal draf), "Judul" (teks, wajib, maks. 120 karakter), "Slug" (terisi dari judul dengan awalan kanal, pola `^[a-z0-9-]+$`), "Catatan (opsional)"; ringkasan skill, tahap, dan meta dari `ide.json`; daftar berkas yang akan ditulis<br>• Tombol "Buat proyek" disabled selama agen bekerja (label "Tunggu agen selesai") atau judul atau slug kosong | BR-015 | Sedang |
| **FR-AGN-009** | **Obrolan draf dan isian form** | Percakapan bersambung dengan CLD, dokumen draf, dan form yang mengikuti `ide.json`. | • Kepala "Brainstorming · {skill}", "Draf dimulai {waktu} · tersimpan otomatis", tombol "Semua draf" → `/{jenis}/baru`<br>• Pesan PGL, baris langkah ("Membaca SKILL.md", "Mencari di web: \"{kueri}\"", "Membuka {host}", "Menulis {path}"), dan jawaban CLD (Markdown, HTML di-escape) seperti FR-AGN-003; status "Agen bekerja…" selama berjalan<br>• Kotak "Jawaban untuk agen", Ctrl+Enter mengirim; "Kirim" disabled bila kosong; selama berjalan tombol menjadi "Hentikan"<br>• Putaran berikutnya hanya membawa pesan PGL dengan `claude --resume {sesi}`; batas 20 menit per putaran → "Putaran dihentikan setelah 20 menit. Kirim \"lanjut\" untuk meneruskan."<br>• "Dokumen di folder kerja": setiap berkas teks dengan tombol "Lihat" → dialog "Dokumen draf" (Markdown dirender, lainnya teks apa adanya); tombol "Dokumen ({n})" di kepala obrolan membuka dialog yang sama tanpa menggulir; di dialog, berkas urut `SERI.md`, `KONSEP.md`, lalu lainnya dan bisa dipindah dengan tombol nama berkas; isi dimuat ulang setiap putaran selesai<br>• Isian form dibaca dari `ide.json` setiap putaran selesai; kolom yang sudah diubah PGL tidak ditimpa; kolom `tahap`, `slug`, `kanal`, `seri`, `part`, `prioritas`, dan kolom catatan katalog di `meta` dibuang<br>• Putaran berjalan tercatat di panel tugas (FR-KRG-007) sebagai "Brainstorming: {judul}" dengan tautan ke draf | BR-015 | Sedang |
| **FR-AGN-010** | **Buat dari draf** | Menulis seri atau proyek ke repo dari isian form dan dokumen draf. | • Seri: validasi dan penulisan FR-SRI-002, lalu `seri/SERI.md` draf menimpa templat dan `bagian-{n}/` disalin ke `proyek/{slug-bagian}/`; judul dan meta bagian dari `ide.json` ditulis ke `proyek.yaml` bagian<br>• Proyek: "Judul wajib diisi.", "Slug hanya huruf kecil, angka, dan tanda hubung.", "Slug diawali {awalan}", "Slug {slug} sudah dipakai" di bawah field; berhasil → `proyek.yaml` (tahap Bank ide, `akun` kanal, `asal_ide: katalog: brainstorming`, meta dari `ide.json`) dan isi `proyek/` draf disalin<br>• Berkas `.yaml` dari folder kerja tidak pernah disalin (level **Usulan agen** dan **Data katalog** §1.4)<br>• Tahap dari `ide.json` di atas Bank ide dicapai lewat gerbang tahap satu per satu; gerbang menolak → proyek tetap di tahap terakhir yang lolos dan toast "{slug} tetap {tahap}: {alasan}"<br>• Berhasil → toast FR-KRG-008, redirect `/seri/{slug}` atau `/proyek/{slug}`, draf ditandai selesai dan tidak bisa dikirimi pesan lagi ("Draf ini sudah dibuat.")<br>• Agen masih bekerja → "Tunggu agen selesai dulu." | BR-004, BR-015 | Sedang |
| **FR-AGN-011** | **Model dan effort** | Pilihan model dan effort Claude Code per draf brainstorming, dengan bawaan di Pengaturan. | • Panel mulai FR-AGN-007: select "Model" ("Bawaan katalog ({model})", "Opus", "Sonnet", "Fable", "Haiku") dan "Effort" ("Bawaan katalog ({effort})", `low`, `medium`, `high`, `xhigh`, `max`); keterangan "Fable dan effort xhigh atau max menghabiskan kuota lebih cepat dan membuat tiap putaran lebih lama. Bisa diganti nanti di tengah percakapan."<br>• Pengaturan seksi "Brainstorming": select yang sama dengan opsi kosong "Bawaan Claude Code"; disimpan sebagai `ideModel` dan `ideEffort` di `pengaturan.local.json` (level **Data katalog** §1.4)<br>• Urutan yang dipakai setiap putaran: pilihan draf → bawaan Pengaturan → tanpa opsi (bawaan Claude Code); terpilih → `claude --model {alias}` dan `--effort {level}`<br>• Kepala obrolan FR-AGN-009 memuat select yang sama, disabled selama agen bekerja; mengganti → baris sistem "Putaran berikutnya memakai {Model} · effort {level}" dan percakapan tetap bersambung (sesi yang sama dilanjutkan)<br>• Daftar draf menampilkan model yang dipakai<br>• Nilai di luar daftar → "Model tidak dikenal." atau "Effort tidak dikenal." | BR-015 | Rendah |
| **FR-AGN-012** | **Browser terpisah** | Brainstorming boleh memakai Chromium headless tanpa login lewat Playwright MCP (`@playwright/mcp`). | • Selalu aktif bila paket `@playwright/mcp` terpasang dan Chromium ditemukan (`BROWSER_AGEN` di `.env`, lalu Chromium Playwright versi tertinggi di cache); tidak ada → brainstorming tetap jalan tanpa browser dan kepala obrolan menulis "browser tidak tersedia", ada → "browser terpisah aktif"<br>• Server MCP dijalankan per putaran: `--headless --isolated` (profil di memori, tanpa data akun PGL), keluaran di `IDE_DIR/{id}/browser/`, origin lokal (`localhost`, `127.0.0.1`, `[::1]`, `0.0.0.0`, semua port) diblokir<br>• Alat `mcp__browser` diizinkan kecuali `browser_file_upload`, `browser_run_code_unsafe`, dan `browser_drop`<br>• User agent browser memuat penanda `KatalogUlikAgen`; katalog menolak setiap permintaan dengan penanda itu → 403 "Ditolak: browser agen tidak boleh membuka katalog."<br>• Prompt pembuka memuat catatan cara pakai browser sebelum ide awal; draf yang dimulai sebelum fitur ini menerima catatan itu sekali di depan pesan berikutnya, dan catatan tidak tampil sebagai pesan PGL<br>• Langkah tampil sebagai "Membuka di browser: {host}", "Membaca halaman di browser", "Mengklik {elemen} di browser", "Menutup browser"<br>• Menghentikan agen menutup server MCP dan Chromium tanpa proses tersisa | BR-015 | Rendah |

## 9.3 Wireframe

> **Wireframe: Panel Agen (`/proyek/:slug/agen`)**
>
> **Layout**
> - Panel samping kanan lebar 480px (penuh di bawah `--bp-tablet`) di atas Detail Proyek; isi halaman di belakangnya diredupkan dan tetap tampil
> - Tiga bagian vertikal: kepala panel, isi yang bisa digulir, kaki panel dengan kotak perintah
>
> **Komponen**
> - Kepala: ikon, judul "Agen" `--text-h2`, tombol tutup, pil konteks, pilihan izin, keterangan izin `--color-text-muted`
> - Isi saat diam: daftar tugas sesuai tahap sebagai tombol kartu (judul tebal dan keterangan)
> - Isi saat berjalan: pesan PGL, baris langkah kerja, jawaban CLD
> - Isi setelah selesai: kartu diff per berkas dengan tombol "Terapkan" dan "Tolak"
> - Kaki: kotak perintah, tombol "Kirim" atau "Hentikan", tombol "Lanjutkan di terminal", teks kecil "Claude Code · cakupan proyek/{slug}/ · tanpa git"
>
> **Behavior**
> - Fokus pindah ke kotak perintah saat panel terbuka; Esc menutup panel kecuali ada usulan belum diputuskan → dialog "Tutup panel? {n} usulan belum diterapkan akan dibuang."
> - Tugas tetap berjalan bila panel ditutup dan tercatat di panel tugas header (FR-KRG-007)
> - Detail Seri membuka panel yang sama dengan cakupan `seri/{slug}/`

> **Wireframe: Ide Baru (`/proyek/baru`)**
>
> **Layout**
> - Header, breadcrumb "Proyek › Ide baru", judul "Ide baru" `--text-h1`
> - Tanpa draf: dua kolom (panel mulai 2/3, daftar draf 1/3); dengan draf: dua kolom (obrolan 3/5 setinggi layar dan menempel saat digulir, form 2/5); satu kolom di bawah `--bp-desktop`
>
> **Komponen**
> - Panel mulai FR-AGN-007: "Kanal", "Skill", "Ide awal", tombol "Mulai brainstorming", teks kecil "Claude Code dengan akun yang sudah masuk di komputer ini · boleh mencari di web · tanpa git"
> - Kolom "Draf yang belum selesai" FR-AGN-007
> - Obrolan FR-AGN-009: kepala dengan select model dan effort FR-AGN-011, isi bergulir, "Dokumen di folder kerja", kotak jawaban dengan "Kirim" atau "Hentikan"
> - Form proyek FR-AGN-008 dengan tombol "Buat proyek" latar `--color-primary`
>
> **Behavior**
> - Pesan baru menggulir obrolan ke bawah; status dan isian diperbarui lewat SSE tanpa muat ulang
> - Form mengikuti `ide.json` sampai PGL mengubah kolomnya sendiri
> - "Buat proyek" berhasil → redirect `/proyek/{slug}`; draf yang sudah dibuat menampilkan "Sudah dibuat: {slug}" sebagai pengganti kotak jawaban dan form

## 9.4 Aturan Bisnis Modul

| Kode | Aturan | Konsekuensi |
|---|---|---|
| RB-AGN-001 | Hanya satu tugas agen berjalan per proyek atau seri. | Tombol "Kirim" disabled dengan keterangan "Agen sedang bekerja di proyek ini" |
| RB-AGN-002 | Usulan agen tidak boleh mengubah `proyek.yaml` kolom `tahap` dan `prioritas`; keduanya hanya diubah lewat aksi PGL. | Bagian diff untuk kolom itu dibuang dan dicatat "Perubahan tahap atau prioritas diabaikan" |

## 9.5 Ketergantungan

- Bergantung pada: Claude Code CLI yang sudah login di komputer PGL, KNL (skill dan aturan), DTL, SRI
- Menjadi prasyarat bagi: —

# 10. MODUL: Seri

Seri berlaku untuk semua kanal. Satu seri adalah satu kisah dengan beberapa bagian; setiap bagian tetap proyek sendiri.

## 10.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-SRI-001** | Sebagai **Pengelola**, saya ingin melihat semua seri dan progres bagiannya agar saya tahu seri mana yang perlu dilanjutkan. | FR-SRI-001 |
| **US-SRI-002** | Sebagai **Pengelola**, saya ingin membuat seri baru sekaligus proyek untuk setiap bagiannya agar kisah bersambung terencana sejak awal. | FR-SRI-002 |
| **US-SRI-003** | Sebagai **Pengelola**, saya ingin mengatur bagian seri (menambah, mengurutkan, melepas) agar seri tetap sesuai rencana. | FR-SRI-003, FR-SRI-004 |
| **US-SRI-004** | Sebagai **Pengelola**, saya ingin proyek lama yang jelas bersambung dikenali dan bisa dijadikan seri dengan satu aksi agar data lama ikut rapi. | FR-SRI-005 |
| **US-SRI-005** | Sebagai **Pengelola**, saya ingin membuat video gabungan setelah semua bagian tayang agar seri bisa diunggah utuh. | FR-SRI-006 |

## 10.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-SRI-001** | **Daftar seri** | Semua seri kanal aktif dengan progres bagian. | • Judul "Seri" dan tombol "Buat seri" → `/seri/baru`<br>• Kartu seri: nama, label kanal, jumlah bagian, bilah bagian (satu kotak per bagian berwarna tahap; slot rencana tanpa proyek bergaris putus-putus), teks "{a} dari {b} {sebutanBagian} tayang", status video gabungan<br>• Urutan: seri berjalan di atas, lalu seri selesai, lalu seri rencana<br>• Klik kartu → `/seri/{slug}`<br>• Kosong → "Belum ada seri" dengan tombol "Buat seri" | BR-007 | Tinggi |
| **FR-SRI-002** | **Buat seri** | Form seri baru yang menulis `seri.yaml`, `SERI.md` bertemplat, dan satu `proyek.yaml` per bagian. | • Field: "Kanal" (select, wajib, bawaan kanal aktif), "Nama seri" (teks, wajib, maks. 80 karakter), "Slug" (terisi dari nama, pola `^[a-z0-9-]+$`, diawali awalan kanal bila kanal punya `awalanSlug`), "Skill" atau "{taksonomi.nama}" sesuai kanal (select, wajib), "Jumlah {sebutanBagian}" (angka, batas `seri.min` dan `seri.max` kanal), "Gabungkan jadi satu video utuh" (centang, bawaan aktif; ditulis `gabungan: true` di `seri.yaml`), "Catatan" (opsional)<br>• Pratinjau di samping form: daftar slug proyek yang akan dibuat (`{slug}-part-{n}` atau pola kanal)<br>• Tombol "Buat seri" disabled sampai field wajib valid<br>• Slug seri atau slug proyek sudah ada → pesan di bawah field "Slug {slug} sudah dipakai"<br>• Berhasil → berkas ditulis (level **Data katalog** §1.4 untuk `seri.yaml` dan `proyek.yaml`; `SERI.md` hanya dibuat bila belum ada), `STATUS.md` dibuat ulang, redirect `/seri/{slug}`<br>• Gagal di tengah → berkas yang sudah ditulis dihapus kembali dan state error §2.4 | BR-007 | Tinggi |
| **FR-SRI-003** | **Detail seri** | Halaman satu seri: ringkasan, bagian berurutan, dan aksi. | • Kepala: breadcrumb "Seri › {nama}", nama `--text-h1`, label kanal, tombol "Agen" (cakupan `seri/{slug}/`)<br>• Daftar bagian berurutan: nomor "{sebutanBagian} {n}", judul, tahap, tanggal tayang, tautan ke `/proyek/{slug}`<br>• Ringkasan `SERI.md` (level **Sumber** §1.4) bila ada<br>• Seri dengan `part` ganda atau lompat → peringatan "Urutan bagian tidak lengkap: {daftar nomor}"<br>• Tema mengikuti kanal seri (FR-KNL-003) | BR-007 | Tinggi |
| **FR-SRI-004** | **Mengatur bagian** | Menambah, mengurutkan, dan melepas bagian. | • Tombol "Tambah {sebutanBagian}": pilihan "Proyek baru" (membuat `proyek.yaml` tahap Bank ide) atau "Proyek yang ada" (select proyek kanal yang sama dan belum dalam seri)<br>• Urutan diubah dengan seret atau tombol "Naikkan" dan "Turunkan"; bagian yang sudah Tayang tidak bisa dipindah dan tombolnya disabled dengan keterangan "Sudah tayang"<br>• Menu baris "Lepas dari seri" → dialog konfirmasi; `seri` dan `part` proyek dikosongkan, proyek tidak dihapus<br>• Setiap perubahan menulis `part` ke `proyek.yaml` dan urutan ke `seri.yaml` (level **Data katalog** §1.4) | BR-007 | Tinggi |
| **FR-SRI-005** | **Kandidat seri** | Proyek lama yang tampak bersambung tapi belum tercatat sebagai seri. | • Seksi "Belum tercatat sebagai seri" di `/seri`, berisi kelompok kandidat<br>• Kandidat dikenali dari: judul yang memuat "Part {n}" atau "Episode {n}" dengan judul dasar sama; nilai `seri` yang tidak punya `seri.yaml`; daftar `bagian` di proyek Gabungan; nilai `episode` lama<br>• Setiap kelompok menampilkan proyek yang ditemukan dan nomor yang diusulkan; tombol "Jadikan seri" membuka form FR-SRI-002 yang sudah terisi tanpa membuat proyek baru<br>• Tombol "Bukan seri" menyembunyikan kelompok itu (disimpan di `pengaturan.local.json`)<br>• Nilai `episode` lama dibaca sebagai `part` tanpa ditulis ulang (BR-008) | BR-007, BR-008 | Sedang |
| **FR-SRI-006** | **Video gabungan** | Proyek format Gabungan yang menyambung semua bagian menjadi satu video utuh. | • Seri dengan `gabungan: true` menampilkan kartu "Video utuh" sejak seri dibuat, berstatus "Rencana" dengan teks "{a} dari {b} {sebutanBagian} sudah render final"; seri tanpa `gabungan` menampilkan tombol "Rencanakan video utuh" yang menulis `gabungan: true`<br>• Tombol "Buat video gabungan" aktif bila semua bagian punya render final (bagian tidak harus sudah Tayang); disabled dengan keterangan "{n} {sebutanBagian} belum render final" bila belum<br>• Render video gabungan memakai render final terbaru setiap bagian; bila render final sebuah bagian lebih baru daripada render gabungan → kartu menampilkan `--color-warning` "{sebutanBagian} {n} dirender ulang sejak video utuh dibuat" dan tombol "Render ulang video utuh"<br>• Membuat proyek `{slug-seri}-gabungan` format Gabungan, tahap Rakit & render, `bagian` berisi slug bagian sesuai urutan, `dari_seri` berisi slug seri<br>• Proyek Gabungan tidak memakai slot kerja (BR-003)<br>• Sudah ada → tombol menjadi "Buka video gabungan" → `/proyek/{slug}` | BR-003, BR-007 | Sedang |

## 10.3 Wireframe

> **Wireframe: Daftar Seri (`/seri`)**
>
> **Layout**
> - Header, judul "Seri" `--text-h1` dengan tombol "Buat seri" di kanan
> - Kisi kartu seri (grid kartu §2.2), lalu seksi "Belum tercatat sebagai seri"
>
> **Komponen**
> - Kartu seri: nama `--text-h3`, label kanal, bilah bagian, teks progres, status video gabungan
> - Kelompok kandidat: judul dasar, daftar proyek dengan nomor usulan, tombol "Jadikan seri" dan "Bukan seri"
>
> **Behavior**
> - Tersaring kanal aktif; klik kartu → Detail Seri
> - Memuat, kosong, dan error sesuai §2.4

> **Wireframe: Buat Seri (`/seri/baru`)**
>
> **Layout**
> - Header, breadcrumb "Seri › Buat seri", dua kolom: form di kiri, pratinjau di kanan; satu kolom di bawah `--bp-desktop`
>
> **Komponen**
> - Tanpa `?ide=` dan `?dari=`: panel mulai brainstorming FR-AGN-007 dengan tombol "Isi form manual tanpa agen" yang menampilkan form di bawah
> - Field FR-SRI-002 berurutan; pesan validasi di bawah setiap field berwarna `--color-danger`
> - Pratinjau: daftar slug proyek dan berkas yang akan ditulis
> - Tombol "Buat seri" dan "Batal" (kembali ke `/seri`)
> - Dengan `?ide={id}`: obrolan FR-AGN-009 di kolom kiri, form dan pratinjau di kolom kanan; "Kanal" terkunci ke kanal draf
>
> **Behavior**
> - Ganti kanal → tema form, sebutan bagian, batas jumlah, dan pilihan skill ikut berubah
> - Dengan draf: field terisi dari `ide.json` FR-AGN-009; "Buat seri" menjalankan FR-AGN-010
> - Dibuka dari "Jadikan seri" → field terisi dan pratinjau menampilkan proyek yang sudah ada, bukan proyek baru

> **Wireframe: Detail Seri (`/seri/:slug`)**
>
> **Layout**
> - Header, kepala seri, lalu dua kolom 2:1: kiri daftar bagian, kanan ringkasan `SERI.md` dan kartu video gabungan
>
> **Komponen**
> - Daftar bagian dengan pegangan seret, nomor, judul, pil tahap, tanggal tayang, menu baris
> - Tombol "Tambah {sebutanBagian}", kartu video gabungan dengan tombolnya
>
> **Behavior**
> - Seret dan tombol urutan mengikuti FR-SRI-004; tombol "Agen" membuka panel FR-AGN dengan cakupan seri
> - Slug tidak ada → "Seri {slug} tidak ditemukan" dengan tautan "Kembali ke daftar seri"

## 10.5 Ketergantungan

- Bergantung pada: KNL (sebutan bagian, batas jumlah), PRY, PRO (render gabungan), AGN
- Menjadi prasyarat bagi: BRD (Seri berjalan)

# 11. MODUL: Pustaka

Kartu aset pakai ulang (tokoh, busana, latar, musik, SFX) dari `pustaka/`, untuk semua kanal.

## 11.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-PUS-001** | Sebagai **Pengelola**, saya ingin menelusuri kartu pustaka per jenis dan mencari dengan kata kunci agar saya memakai ulang aset sebelum membuat yang baru. | FR-PUS-001 |
| **US-PUS-002** | Sebagai **Pengelola**, saya ingin melihat detail kartu (gambar, prompt, sumber, proyek pemakai) agar saya tahu kartu itu cocok untuk proyek saya. | FR-PUS-002 |
| **US-PUS-003** | Sebagai **Pengelola**, saya ingin menyetujui kartu draf agar hanya aset yang sudah diperiksa yang disalin ke proyek. | FR-PUS-003 |

## 11.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-PUS-001** | **Daftar pustaka** | Kartu pustaka per jenis dengan saringan status dan pencarian. | • Tab jenis: "Tokoh", "Busana", "Latar", "Musik", "SFX", masing-masing dengan jumlah kartunya<br>• Saringan status: "Semua", "Disetujui", "Draf"; jumlah draf tampil di tab sebagai lencana<br>• Kolom cari menyaring nama, id, dan kata kunci kartu<br>• Kartu: gambar atau ikon jenis, nama, status, jumlah proyek pemakai, label kanal pemakai<br>• Kanal aktif menyaring kartu yang dipakai proyek kanal itu; kartu yang belum dipakai selalu tampil<br>• Parameter alamat `?jenis=` dan `?kartu=`; jenis tak dikenal → tab "Tokoh" | BR-010 | Sedang |
| **FR-PUS-002** | **Detail kartu** | Panel detail di sisi kanan saat kartu dipilih. | • Isi: gambar besar atau pemutar audio dari `$ASET_DIR/pustaka/`, nama, id, status, prompt dengan tombol "Salin prompt", sumber dan catatan riset, daftar proyek pemakai yang tertaut<br>• Berkas aset tidak ada di `$ASET_DIR` → kotak `--color-warning` "Berkas belum ada di {path}" dengan tombol "Salin path"<br>• Esc atau tombol tutup menutup panel dan menghapus `?kartu=` | BR-010 | Sedang |
| **FR-PUS-003** | **Status kartu** | Mengubah status kartu draf menjadi disetujui, atau sebaliknya. | • Tombol "Setujui" pada kartu draf; "Kembalikan ke draf" pada kartu disetujui (dengan dialog konfirmasi)<br>• Menulis `status` di `aset.json` kartu (level **Data katalog** §1.4) dan toast FR-KRG-008<br>• Gagal → status di layar kembali seperti semula dan state error §2.4 | BR-010 | Sedang |

## 11.3 Wireframe

> **Wireframe: Pustaka (`/pustaka`)**
>
> **Layout**
> - Header, judul "Pustaka" `--text-h1`, baris tab jenis, bilah saringan, kisi kartu; panel detail 420px di kanan saat kartu dipilih (menimpa penuh di bawah `--bp-tablet`)
>
> **Komponen**
> - Tab jenis dengan jumlah, saringan status, kolom cari
> - Kartu pustaka (grid kartu §2.2)
> - Panel detail FR-PUS-002 dengan tombol status
>
> **Behavior**
> - Pilih kartu → panel terbuka dan `?kartu=` diperbarui; tombol kembali browser menutup panel
> - Memuat, kosong ("Belum ada kartu {jenis}"), dan error sesuai §2.4

## 11.5 Ketergantungan

- Bergantung pada: `pustaka/*/*/aset.json`, `$ASET_DIR/pustaka/`
- Menjadi prasyarat bagi: DTL (lencana "Di pustaka"), PRO (panen)

# 12. MODUL: Alat

Menjalankan skrip repo yang tidak terikat satu proyek. Alat per proyek pindah ke bagian Aset (PRO).

## 12.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-ALT-001** | Sebagai **Pengelola**, saya ingin mengimpor metrik dari berkas ekspor TikTok dan YouTube agar metrik semua video terisi sekaligus. | FR-ALT-002 |
| **US-ALT-002** | Sebagai **Pengelola**, saya ingin menjalankan skrip umum repo (impor ide, validasi semua konsep, salin pustaka, buat ulang STATUS.md) dari katalog agar tidak perlu membuka terminal. | FR-ALT-001 |

## 12.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-ALT-001** | **Daftar dan menjalankan alat** | Kartu alat umum dengan form isian dan riwayat tugas. | • Alat: "Impor metrik" (`impor-metrik`), "Impor ide" (`impor-ide`), "Validasi semua konsep" (`urai-semua`), "Salin pustaka" (`salin-pustaka`), "Buat ulang STATUS.md" (`buat-status`)<br>• Kartu: nama, keterangan satu kalimat, tombol "Jalankan" yang membuka form isian alat<br>• Isian divalidasi dengan pola dari definisi alat; tidak cocok → pesan "Format tidak sesuai, contoh: {contoh}"<br>• Skrip dijalankan tanpa shell dengan argumen larik (NFR-002) sebagai tugas (FR-KRG-007)<br>• Panel "Tugas" di kanan menampilkan riwayat tugas alat sejak server berjalan dengan log<br>• Parameter `?alat={id}` membuka form alat itu langsung<br>• Hasil level **Hasil alat** §1.4 | BR-006 | Sedang |
| **FR-ALT-002** | **Impor metrik** | Form impor metrik dari berkas ekspor platform. | • Field: "Kanal" (select, wajib), "YouTube: Table data.csv" (berkas, opsional), "TikTok: Content.csv" (berkas, opsional), "TikTok Studio: daftar.tsv" (berkas, opsional), "Periode YouTube" (teks, pola `YYYY-MM-DD..YYYY-MM-DD`, opsional)<br>• Minimal satu berkas; tombol "Impor" disabled bila belum ada<br>• Hasil: ringkasan "{n} proyek diperbarui, {m} video tidak cocok dengan proyek mana pun" dan daftar video yang tidak cocok<br>• Menulis `metrik_tiktok` dan `metrik_shorts` di `proyek.yaml` (level **Data katalog** §1.4) | BR-011 | Sedang |

## 12.3 Wireframe

> **Wireframe: Alat (`/alat`)**
>
> **Layout**
> - Header, judul "Alat" `--text-h1`, dua kolom 2:1: kiri kisi kartu alat, kanan panel "Tugas"
>
> **Komponen**
> - Kartu alat dengan tombol "Jalankan"; form isian terbuka di dalam kartu
> - Panel tugas: daftar tugas dengan status, waktu, tombol "Lihat log", "Batalkan"
>
> **Behavior**
> - Jalankan → kartu menampilkan status "Berjalan" dan log mengalir; selesai → toast FR-KRG-007
> - Alamat lama `#/alat/{id}/{slug}` diarahkan ke bagian Aset proyek (FR-KRG-006)

## 12.5 Ketergantungan

- Bergantung pada: `server/alat.mjs`, skrip di `scripts/` dan `paket/`

# 13. MODUL: Pengaturan & Identitas

Pengaturan katalog lokal dan halaman identitas setiap kanal.

## 13.1 User Stories

| ID | User Story | Catatan |
|---|---|---|
| **US-PGT-001** | Sebagai **Pengelola**, saya ingin memilih mode Gelap, Terang, atau Ikuti sistem agar katalog nyaman dipakai siang dan malam. | FR-PGT-001 |
| **US-PGT-002** | Sebagai **Pengelola**, saya ingin memilih kanal bawaan dan melihat daftar kanal terdaftar beserta statusnya agar saya tahu kanal mana yang aktif dan valid. | FR-PGT-002 |
| **US-PGT-003** | Sebagai **Pengelola**, saya ingin melihat lokasi repo, `$ASET_DIR`, dan versi merek agar mudah memeriksa bila ada yang tidak terbaca. | FR-PGT-003 |
| **US-PGT-004** | Sebagai **Pengelola**, saya ingin melihat identitas setiap kanal (logo, warna, huruf, taksonomi, aturan) dalam tema kanal itu agar ciri kanal mudah dirujuk. | FR-PGT-004 |

## 13.2 Functional Requirements

| Kode FR | Fitur | Deskripsi Fungsional | Acceptance Criteria | Ref BR | Prio |
|---|---|---|---|---|---|
| **FR-PGT-001** | **Mode tampilan** | Pilihan mode berlaku untuk semua kanal. | • Pilihan "Gelap", "Terang", "Ikuti sistem" (`role="radiogroup"`), bawaan "Gelap"<br>• Setiap pilihan punya pratinjau kecil dalam tema kanal aktif<br>• Berubah seketika tanpa muat ulang dan disimpan ke `pengaturan.local.json` (level **Data katalog** §1.4)<br>• "Ikuti sistem" mengikuti perubahan `prefers-color-scheme` saat katalog terbuka | — | Sedang |
| **FR-PGT-002** | **Kanal** | Kanal bawaan dan daftar kanal terdaftar. | • Select "Kanal bawaan" berisi kanal valid; disimpan ke `pengaturan.local.json`<br>• Tabel kanal: logo, nama, id, jumlah proyek, versi merek (`merek/{id}/VERSION`), status "Valid" atau pesan error FR-KNL-001, tautan "Identitas" → `/kanal/{id}`<br>• Catatan di bawah tabel: "Kanal baru ditambahkan dengan membuat kanal/{id}/kanal.json dan merek/{id}/." | BR-001 | Sedang |
| **FR-PGT-003** | **Lokasi** | Path dan versi yang dipakai katalog, baca-saja. | • Baris: "Repo" (akar repo), "Aset" (`$ASET_DIR` dari `.env`), "Claude Code" (versi dari `claude --version` atau "Tidak ditemukan")<br>• Setiap path punya tombol "Salin path"<br>• `$ASET_DIR` tidak ada di disk → teks `--color-danger` "Folder tidak ditemukan" | BR-009 | Rendah |
| **FR-PGT-004** | **Identitas kanal** | Halaman identitas satu kanal, seluruhnya dalam tema kanal itu. | • Tab kanal di atas halaman; berpindah tab → alamat `/kanal/{id}` dan seluruh tema halaman berganti<br>• Isi: logo, nama, palet warna (nama token merek, contoh warna, pemakaian), huruf display dan teks dengan contoh, daftar taksonomi dengan label dan keterangan, sebutan bagian, batas seri, skill, kartu penutup, aturan tampilan<br>• Seksi "Ciri kanal" merangkum aturan khas kanal dari `aturan` dan `kanal.json` dalam kalimat, misalnya "Label Rekaan wajib terlihat" atau "Satu merah per layar"<br>• Semua isi dibaca dari berkas (level **Sumber** §1.4); tidak ada kontrol edit<br>• Id tak terdaftar → "Kanal {id} tidak terdaftar" dengan tautan "Kembali ke Pengaturan" | BR-002 | Sedang |

## 13.3 Wireframe

> **Wireframe: Pengaturan (`/pengaturan`)**
>
> **Layout**
> - Header, judul "Pengaturan" `--text-h1`, satu kolom selebar maks. 880px berisi seksi "Tampilan", "Kanal", "Brainstorming", "Lokasi"
>
> **Komponen**
> - Tampilan: tiga pilihan mode dengan pratinjau
> - Kanal: select kanal bawaan, tabel kanal
> - Brainstorming: select "Model" dan "Effort" bawaan FR-AGN-011
> - Lokasi: baris path dengan tombol "Salin path"
>
> **Behavior**
> - Perubahan disimpan seketika dengan toast "Pengaturan disimpan · pengaturan.local.json"
> - Kanal tidak valid ditandai `--color-danger` di tabel beserta pesannya

> **Wireframe: Identitas Kanal (`/kanal/:id`)**
>
> **Layout**
> - Header dalam tema kanal yang dibuka, tab kanal, lalu seksi berurutan: kepala (logo dan nama besar `--font-display`), Warna, Huruf, Taksonomi, Seri dan kartu penutup, Ciri kanal
>
> **Komponen**
> - Kisi contoh warna, contoh huruf, daftar label taksonomi, kartu ringkas aturan
>
> **Behavior**
> - Pindah tab → tema penuh berganti tanpa muat ulang; mode Gelap atau Terang mengikuti FR-PGT-001
> - Memuat dan error sesuai §2.4

## 13.5 Ketergantungan

- Bergantung pada: KNL, `pengaturan.local.json`, `.env`
- Menjadi prasyarat bagi: KNL (kanal bawaan, mode)

---

# LAMPIRAN

## A. Matriks Peran × Fitur

| Fitur | PGL | CLD |
|---|:---:|:---:|
| Navigasi utama (FR-KRG-001) | ✓ | — |
| Pencarian global (FR-KRG-002) | ✓ | — |
| Indikator perubahan belum di-commit (FR-KRG-003) | ✓ | — |
| Panel perintah commit (FR-KRG-004) | ✓ | — |
| Muat ulang otomatis (FR-KRG-005) | ✓ | — |
| Pengalihan alamat lama (FR-KRG-006) | ✓ | — |
| Panel tugas (FR-KRG-007) | ✓ | — |
| Toast penulisan berkas (FR-KRG-008) | ✓ | — |
| Registri kanal (FR-KNL-001) | ✓ | R |
| Pemilih kanal (FR-KNL-002) | ✓ | — |
| Tema per kanal (FR-KNL-003) | ✓ | — |
| Kosakata kanal (FR-KNL-004) | ✓ | R |
| Titik sambung komponen (FR-KNL-005) | ✓ | — |
| Aturan tampilan kanal (FR-KNL-006) | ✓ | — |
| Kode inti bebas percabangan kanal (FR-KNL-007) | ✓ | — |
| Slot kerja (FR-BRD-001) | ✓ | — |
| Antrean produksi (FR-BRD-002) | ✓ | — |
| Mengatur urutan antrean (FR-BRD-003) | ✓ | — |
| Ringkasan tahap (FR-BRD-004) | ✓ | — |
| Belum ada metrik (FR-BRD-005) | ✓ | — |
| Video terlaris (FR-BRD-006) | ✓ | — |
| Seri berjalan (FR-BRD-007) | ✓ | — |
| Tampilan Tabel (FR-PRY-001) | ✓ | — |
| Tampilan Papan dan Kisi (FR-PRY-002) | ✓ | — |
| Saringan dan pencarian (FR-PRY-003) | ✓ | — |
| Pindah tahap dari daftar (FR-PRY-004) | ✓ | — |
| Mengingat tampilan (FR-PRY-005) | ✓ | — |
| Kepala proyek dan navigasi bagian (FR-DTL-001) | ✓ | — |
| Langkah berikutnya (FR-DTL-002) | ✓ | — |
| Ringkasan (FR-DTL-003) | ✓ | — |
| Naskah (FR-DTL-004) | ✓ | — |
| Lembar karakter (FR-DTL-005) | ✓ | — |
| Verifikasi (FR-DTL-006) | ✓ | — |
| Audio (FR-DTL-007) | ✓ | — |
| Kartu penutup (FR-DTL-008) | ✓ | — |
| Caption (FR-DTL-009) | ✓ | — |
| Metrik (FR-DTL-010) | ✓ | — |
| Keterangan masalah kontrak (FR-DTL-011) | ✓ | R |
| Pembuatan audio lewat jjcore (FR-DTL-012) | ✓ | — |
| Penyunting teks narasi suara (FR-DTL-013) | ✓ | — |
| Sesi Google Flow setengah otomatis (FR-DTL-015) | ✓ | — |
| Bagian Aset (FR-PRO-001) | ✓ | — |
| Rapikan aset (FR-PRO-002) | ✓ | ✓ |
| Alat proyek (FR-PRO-003) | ✓ | — |
| Render (FR-PRO-004) | ✓ | — |
| Pratinjau hasil dan posisi sampul (FR-PRO-005) | ✓ | — |
| Remotion Studio (FR-PRO-006) | ✓ | — |
| Panel dan konteks (FR-AGN-001) | ✓ | R |
| Tugas sesuai tahap (FR-AGN-002) | ✓ | — |
| Perintah bebas dan langkah kerja (FR-AGN-003) | ✓ | ✓ |
| Izin agen (FR-AGN-004) | ✓ | ✓ |
| Usulan dan diff (FR-AGN-005) | ✓ | ✓ |
| Lanjutkan di terminal (FR-AGN-006) | ✓ | — |
| Mulai brainstorming (FR-AGN-007) | ✓ | ✓ |
| Ide baru (FR-AGN-008) | ✓ | — |
| Obrolan draf dan isian form (FR-AGN-009) | ✓ | ✓ |
| Buat dari draf (FR-AGN-010) | ✓ | — |
| Model dan effort (FR-AGN-011) | ✓ | — |
| Browser terpisah (FR-AGN-012) | — | ✓ |
| Daftar seri (FR-SRI-001) | ✓ | — |
| Buat seri (FR-SRI-002) | ✓ | — |
| Detail seri (FR-SRI-003) | ✓ | — |
| Mengatur bagian (FR-SRI-004) | ✓ | — |
| Kandidat seri (FR-SRI-005) | ✓ | — |
| Video gabungan (FR-SRI-006) | ✓ | — |
| Daftar pustaka (FR-PUS-001) | ✓ | — |
| Detail kartu (FR-PUS-002) | ✓ | — |
| Status kartu (FR-PUS-003) | ✓ | — |
| Daftar dan menjalankan alat (FR-ALT-001) | ✓ | — |
| Impor metrik (FR-ALT-002) | ✓ | — |
| Mode tampilan (FR-PGT-001) | ✓ | — |
| Kanal (FR-PGT-002) | ✓ | — |
| Lokasi (FR-PGT-003) | ✓ | — |
| Identitas kanal (FR-PGT-004) | ✓ | — |

Keterangan: ✓ = punya akses · — = tidak punya akses · R = hanya baca. CLD ✓ berarti menjalankan tugas atau menghasilkan usulan; penulisan tetap menunggu PGL (BR-012). Kolom = kode peran di §1.3, persis.

## B. Matriks Ketertelusuran

| BR | US | FR | Modul |
|---|---|---|---|
| BR-001 | US-KNL-001, US-KNL-003, US-KNL-007, US-PGT-002 | FR-KNL-001, FR-KNL-003, FR-KNL-007, FR-PGT-002 | Kanal, Pengaturan & Identitas |
| BR-002 | US-KNL-003, US-KNL-004, US-KNL-005, US-KNL-006, US-PGT-004, US-PRO-005 | FR-KNL-003, FR-KNL-004, FR-KNL-005, FR-KNL-006, FR-DTL-008, FR-PRO-005, FR-PGT-004 | Kanal, Detail Proyek, Produksi, Pengaturan & Identitas |
| BR-003 | US-BRD-001, US-BRD-002, US-DTL-001, US-PRO-005, US-PRY-005, US-SRI-005 | FR-BRD-001, FR-BRD-002, FR-PRY-004, FR-DTL-002, FR-PRO-004, FR-SRI-006 | Beranda, Daftar Proyek, Detail Proyek, Produksi, Seri |
| BR-004 | US-AGN-005, US-DTL-003, US-DTL-004, US-DTL-005, US-DTL-006, US-DTL-008 | FR-DTL-003, FR-DTL-004, FR-DTL-006, FR-DTL-007, FR-DTL-009, FR-DTL-011, FR-AGN-005 | Detail Proyek, Agen |
| BR-005 | US-KRG-003 | FR-KRG-003, FR-KRG-004 | Kerangka Aplikasi |
| BR-006 | US-ALT-002, US-BRD-003, US-KRG-007, US-PRY-005 | FR-KRG-008, FR-BRD-004, FR-PRY-004, FR-ALT-001 | Kerangka Aplikasi, Beranda, Daftar Proyek, Alat |
| BR-007 | US-BRD-006, US-SRI-001, US-SRI-002, US-SRI-003, US-SRI-004, US-SRI-005 | FR-BRD-007, FR-SRI-001, FR-SRI-002, FR-SRI-003, FR-SRI-004, FR-SRI-005, FR-SRI-006 | Beranda, Seri |
| BR-008 | US-KNL-001, US-KNL-007, US-KRG-005, US-SRI-004 | FR-KRG-006, FR-KNL-001, FR-SRI-005 | Kerangka Aplikasi, Kanal, Seri |
| BR-009 | US-PGT-003, US-PRO-001, US-PRO-002, US-PRO-003, US-PRO-004, US-PRO-005 | FR-PRO-001, FR-PRO-002, FR-PRO-003, FR-PRO-004, FR-PGT-003 | Produksi, Pengaturan & Identitas |
| BR-010 | US-DTL-004, US-PRO-004, US-PUS-001, US-PUS-002, US-PUS-003 | FR-DTL-005, FR-PRO-003, FR-PUS-001, FR-PUS-002, FR-PUS-003 | Detail Proyek, Produksi, Pustaka |
| BR-011 | US-ALT-001, US-BRD-004, US-BRD-005, US-DTL-001, US-DTL-007 | FR-BRD-005, FR-BRD-006, FR-DTL-002, FR-DTL-010, FR-ALT-002 | Beranda, Detail Proyek, Alat |
| BR-012 | US-AGN-004, US-AGN-005, US-AGN-007, US-PRO-002, US-PRO-003 | FR-PRO-002, FR-AGN-004, FR-AGN-005 | Produksi, Agen |
| BR-013 | US-KNL-006, US-PRO-005 | FR-KNL-006, FR-PRO-005 | Kanal, Produksi |
| BR-014 | US-AGN-001, US-AGN-002, US-AGN-003, US-AGN-006, US-AGN-007 | FR-AGN-001, FR-AGN-002, FR-AGN-003, FR-AGN-006 | Agen |
| BR-015 | US-AGN-008, US-AGN-009, US-AGN-010, US-AGN-011, US-AGN-012, US-AGN-013 | FR-AGN-007, FR-AGN-008, FR-AGN-009, FR-AGN-010, FR-AGN-011, FR-AGN-012 | Agen, Seri |

## C. Integrasi Sistem Eksternal

| Sistem | Jenis Integrasi | Data yang Dipertukarkan | Penanganan Gagal |
|---|---|---|---|
| Claude Code CLI | Proses anak `claude -p` tanpa shell, prompt lewat stdin, keluaran `json` atau `stream-json` | Konteks proyek dan kanal (masuk); langkah kerja, jawaban, dan berkas di salinan sementara (keluar) | Tidak terpasang atau belum login → pesan FR-AGN-003 / FR-PRO-002; batas waktu → tugas dihentikan dengan pesan |
| git | Proses anak `git status --porcelain=v1`, baca-saja | Daftar berkas berubah | Tidak ada git atau bukan repo → indikator disembunyikan (FR-KRG-003) |
| Remotion (`paket/video`) | Proses anak `node paket/video/render.mjs` dan Remotion Studio | Slug, jenis render (masuk); berkas video dan sampul, log persentase (keluar) | Gagal → tugas "Gagal" dengan log dan toast `--color-danger` (FR-KRG-007) |
| Skrip Python (`scripts/`) | Proses anak `python3` (Windows: `py -3`) | `buat-status.py`, `panen-pustaka.py`, impor metrik | Python tidak ada → toast dengan pesan; STATUS.md tidak diperbarui (FR-KRG-008) |
| Ekspor TikTok Studio dan YouTube Studio | Berkas CSV atau TSV yang diunggah PGL | Views, waktu tonton, simpan, bagikan per video | Kolom tidak dikenal → pesan menyebut berkas dan kolom; video tak cocok dilaporkan (FR-ALT-002) |
| Gemini, ElevenLabs, Suno | Tidak ada integrasi langsung; PGL menyalin prompt dari katalog | Prompt teks (keluar lewat clipboard) | — |
| jjcore (`https://jjcore.id/mcp`) | MCP lewat HTTP (JSON-RPC, jawaban JSON atau SSE) dari server katalog, kunci Bearer `JJCORE_API_KEY` | Teks narasi, voice, prompt musik dan SFX (keluar); perkiraan kredit, berkas audio dan kata berwaktu lewat URL 24 jam (masuk) | Kunci kosong → petunjuk di tab Audio; kunci ditolak → "Kunci jjcore ditolak. Periksa JJCORE_API_KEY di .env."; jaringan atau job gagal → tugas "Gagal" dengan pesan, tidak ada berkas yang ditulis |
| Playwright MCP (`@playwright/mcp`, lokal) | MCP lewat stdio yang dijalankan Claude Code saat brainstorming; Chromium headless dengan profil di memori | URL dan aksi halaman (keluar ke situs web publik); isi halaman dan snapshot (masuk ke CLD) | Paket atau Chromium tidak ada → brainstorming tanpa browser dengan keterangan "browser tidak tersedia"; halaman gagal dimuat → galat alat yang dibaca CLD, putaran tetap jalan |
| Google Flow (`https://labs.google/fx/tools/flow`) | Tanpa integrasi: Pengelola membuka Flow di browser dengan akunnya sendiri; katalog hanya menyalin prompt dan mengamati folder unduhan lokal (FR-DTL-015) | Prompt lewat clipboard (keluar); gambar dan video hasil unduhan (masuk) | Unduhan tidak masuk → seret gambar ke kotak sesi atau pakai "Impor banyak" |

## D. Riwayat Revisi

| Versi | Tanggal | Perubahan | Penyusun |
|---|---|---|---|
| 1.0 | 11-12-2026 | Versi awal | Rafi, bersama Claude Code |
| 1.1 | 11-12-2026 | Kunci `kontrak` dan `video` di `kanal.json`, titik sambung `video`, pengecualian uji grep, uji kanal baru; nama paket Base UI `@base-ui/react` | Rafi, bersama Claude Code |
| 1.2 | 11-12-2026 | Pembuatan narasi, musik, dan SFX lewat jjcore di tab Audio (US-DTL-009, FR-DTL-012, Lampiran C) | Rafi, bersama Claude Code |
| 1.3 | 11-12-2026 | Penyunting teks dan tag narasi per adegan di tab Audio (US-DTL-010, FR-DTL-013) | Rafi, bersama Claude Code |
| 1.4 | 11-12-2026 | Ilustrasi dan klip lewat Google Flow dengan useapi.net di tab Aset (US-DTL-011, FR-DTL-014, Lampiran C) | Rafi, bersama Claude Code |
| 1.5 | 12-12-2026 | Sesi Google Flow setengah otomatis tanpa biaya: salin prompt, folder unduhan diamati, impor banyak (US-DTL-012, FR-DTL-015); panel useapi.net hanya tampil bila token diisi (FR-DTL-014) | Rafi, bersama Claude Code |
| 1.6 | 12-12-2026 | Hapus integrasi useapi.net (US-DTL-011, FR-DTL-014 dibatalkan); dialog pilih variasi masuk FR-DTL-015; Lampiran A dan C disesuaikan | Rafi, bersama Claude Code |
| 1.7 | 12-12-2026 | Brainstorming seri dan proyek baru dengan agen sampai `KONSEP.md` (BR-015, US-AGN-008–011, FR-AGN-007–010); route `/proyek/baru`; Buat Seri dibuka dengan brainstorming | Rafi, bersama Claude Code |
| 1.8 | 12-12-2026 | Pilihan model dan effort Claude untuk brainstorming, bawaannya di Pengaturan (US-AGN-012, FR-AGN-011) | Rafi, bersama Claude Code |
| 1.9 | 12-12-2026 | Browser terpisah (Playwright MCP, Chromium headless tanpa login) untuk agen brainstorming (US-AGN-013, FR-AGN-012) | Rafi, bersama Claude Code |

## E. Daftar Periksa Sebelum Dokumen Disetujui

- [x] Semua peran di §1.3 muncul minimal satu kali di user story
- [x] Semua level akses di §1.4 punya FR yang merujuknya
- [x] Tiap user story punya minimal satu FR turunan
- [x] Tiap FR punya Acceptance Criteria yang bisa diuji lulus/tidak lulus
- [x] Tiap halaman di §1.7 punya blok wireframe dengan Layout, Komponen, Behavior
- [x] Tidak ada nomor US/FR yang duplikat atau terlewat
- [x] Copywriting final sudah tertulis, bukan placeholder
- [x] State kosong, memuat, dan error terdefinisi untuk halaman yang menampilkan data
- [x] Warna dan ukuran di modul merujuk token §2.2; kontras ≥ 4,5:1 di semua mode yang didukung
- [x] §1.9 Di Luar Ruang Lingkup sudah diisi
- [x] Lampiran F kosong (semua penanda konfirmasi sudah diputuskan)

## F. Hal yang Perlu Dikonfirmasi

| No | Lokasi | Asumsi yang Dipakai | Pertanyaan |
|---|---|---|---|
| — | — | — | Semua hal sudah diputuskan pada 11-12-2026 |
