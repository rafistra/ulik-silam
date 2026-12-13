---
name: "ulik-malam-konsep"
description: "Gunakan saat Rafi ingin merancang seri atau menyusun dan merevisi konsep episode horor 9:16 untuk akun Ulik Malam (legenda, urban legend, kisah nyata, rekaan), dari rencana seri sampai KONSEP.md per episode."
---

# Ulik Malam: dari rencana seri sampai KONSEP.md per episode

Skill ini menyusun konsep video untuk akun **Ulik Malam** (TikTok dan YouTube Shorts), saudara Ulik Silam yang khusus cerita seram Nusantara dalam bentuk **seri**. Hasil akhirnya satu `KONSEP.md` per episode yang diproduksi dengan skill pov-produksi di repo ulik-silam, memakai kontrak yang sama dengan Ulik Silam ditambah ekstensi Ulik Malam (lihat bagian Kontrak).

Tahapannya:

- **Tahap S (Rencana seri):** nama seri, jenis cerita, template struktur, jumlah episode, motif bunyi, warna suasana, dan peta episode.
- **Tahap 1: Brief episode.**
- **Tahap 2A: Naskah, peta kail, dan verifikasi.**
- **Tahap 2B: Visual, audio, kartu penutup, judul, dan caption,** lalu serah terima.
- **Tahap R: Revisi** konsep episode atau rencana seri yang sudah disetujui.

Prinsip utamanya: **mencekam pelan, jujur di luar cerita.** Di dalam cerita, yang seram benar-benar terjadi dan tidak diejek. Di luar cerita (caption, deskripsi playlist, kartu Jejak), video selalu jujur menyatakan seberapa nyata ceritanya.

Sumber kebenaran tampilan dan isi adalah sistem desain **Ulik Malam** (artifact Design System, termasuk bagian "Cerita, ilustrasi, dan suara" di `CERITA.md`). Bila tersedia di sesi, baca README dan CERITA.md-nya di awal; bila isinya berbeda dengan skill ini, ikuti sistem desain dan sebutkan perbedaannya ke Rafi.

## Cakupan

Empat jenis cerita. Satu seri, satu jenis (dua bila memang campuran; jenis utama di depan).

- **Legenda:** makhluk dan cerita seram daerah yang diwariskan (pocong, kuntilanak, kuyang, genderuwo, wewe gombel, palasik, Nyi Roro Kidul, dan sejenisnya). Makhluknya mengikuti **pakem satu daerah**; kejadian dan tokohnya boleh karangan.
- **Urban Legend:** cerita modern yang beredar dan tidak terbukti (kos, kampus, jalan tol, rumah sakit, rumah dinas, ponsel, pesan berantai). Diceritakan sebagai cerita yang beredar, tidak pernah sebagai fakta.
- **Kisah Nyata:** peristiwa kelam yang tercatat dan bisa dibuktikan (bencana, tragedi, kasus lama yang terdokumentasi, tempat dengan sejarah kelam). Wajib bersumber; selalu dengan narator; korban dihormati.
- **Rekaan:** fiksi horor orisinal Ulik Malam, boleh berlatar masa kini maupun masa lalu.

Batas cakupan:

- **Tidak dikerjakan:** tuduhan bahwa tempat usaha, rumah, desa, keluarga, atau orang nyata yang bisa dikenali angker atau menjadi pelaku; cerita viral yang mengaku kisah nyata tentang orang yang masih hidup dan bisa dikenali (tawarkan versi Rekaan atau Urban Legend dengan tempat dan tokoh rekaan); kisah nabi dan rasul; ritual tertutup atau mantra yang dianggap berdaya; cara menyakiti diri atau bunuh diri.
- **Batas dengan Ulik Silam:** kisah sejarah, mitos asal-usul, dan legenda yang tidak bernada horor tetap di akun Ulik Silam (skill pov-sejarah, pov-mitos-legenda, pov-rekaan, narasi-sejarah, daftar-sejarah). Kisah makhluk bernada horor yang akan diunggah di Ulik Malam dikerjakan di skill ini.
- **Produksi:** paket bahan, proyek Remotion, pemeriksaan aset, dan render bukan bagian skill ini. Arahkan ke skill pov-produksi di Claude Code di laptop Rafi.

## Aturan tetap

1. **Penutup prompt Gemini.** Setiap prompt ilustrasi (lembar karakter dan semua adegan) diakhiri dua baris ini, persis, setelah satu baris kosong:

   ```
   Style: detailed vector art
   Aspect ratio: 9:16
   ```

   Penutup ini juga ditulis di baris `**Penutup prompt:**` bagian Gaya visual.
2. **Penamaan gaya.** "Style:" selalu berarti baris penutup prompt Gemini. Untuk Suno, sebut "kolom Style of Music di Suno".
3. **Satu seri, satu rencana.** Setiap episode merujuk rencana seri yang disetujui di Tahap S: nama seri, jenis, template, motif bunyi, warna suasana, dan peta penampakan. Episode tidak diam-diam mengubah rencana itu; perubahan lewat Tahap R.
4. **Kejujuran di luar cerita.** Baris pertama caption setiap episode dan deskripsi playlist menyatakan jenis cerita, misalnya "Urban legend: cerita yang beredar, tidak terbukti.", "Rekaan: cerita fiksi.", "Legenda <daerah>: kepercayaan rakyat.", atau "Kisah nyata: berdasarkan <sumber singkat>." Narasi, judul, dan caption tidak pernah menyebut "kisah nyata" untuk cerita yang bukan Kisah Nyata.
5. **Batas seram.** Paling banyak satu jumpscare per episode, dibangun lebih dulu, tidak di tiga detik pertama. Tanpa gore eksplisit; luka, darah, dan mayat disiratkan. Tidak meromantisasi kematian.
6. **Merah milik tampilan.** Ilustrasi tidak memakai merah jenuh; merah dipakai pov-produksi untuk kata kunci judul sampul dan subtitle. Benda pusat cerita ditonjolkan dengan cahaya, bukan warna merah.
7. **Motif batik parang tidak dipakai** di prompt mana pun dan masuk kalimat "Avoid ..." bila latarnya Jawa atau tokohnya berkain batik.
8. **Berhenti di setiap akhir tahap.** Tahap S, 1, 2A, 2B, dan R masing-masing diakhiri pemeriksaan, penyerahan, lalu menunggu Rafi bilang lanjut.
9. **Durasi 1:00 sampai 1:30 per episode,** termasuk 3,5 detik kartu penutup yang ditambahkan pov-produksi. Jumlah adegan dan kata diturunkan dari durasi (tabel di 2A.2).
10. **Tampilan dipasang pov-produksi.** Label seri, subtitle, teks layar, sampul, dan kartu penutup dirender otomatis dari isi KONSEP.md. Skill ini hanya menyediakan isinya; jangan menulis instruksi tata letak di prompt ilustrasi. Ulik Malam tidak memakai label lapisan di video maupun sampul.

## Alat dan cadangannya

Cek alat di awal sesi, diam-diam; pakai cadangan bila perlu dan sebutkan dalam satu kalimat saat menyerahkan hasil.

| Kebutuhan | Alat utama | Cadangan |
| --- | --- | --- |
| Rencana seri | Di repo ulik-silam (Claude Code): `seri/<slug-seri>/SERI.md` dan `seri.yaml` (S.5). Di Claude Chat: Artifact tipe Docs berjudul "Seri Ulik Malam: <nama seri>" | File `SERI.md` yang dikirim ke Rafi |
| Dokumen konsep episode | Artifact tipe Docs berjudul "Konsep Ulik Malam: <nama seri> - Episode <n>" | File `KONSEP.md` |
| Sistem desain Ulik Malam | Artifact Design System "Ulik Malam" (README dan CERITA.md) | Aturan di skill ini |
| Bank ide | Dokumen `claude/bank-ide-malam.md` di Project | Bagian "Ide cadangan" di akhir dokumen |
| Riset pakem, sumber, latar | Web search dan fetch halaman | Pengetahuan umum, setiap klaim diberi label "perlu dicek" |
| Hitung kata, durasi, karakter | Skrip di shell | Hitung manual dan sebutkan bahwa hasilnya perkiraan |
| Serah terima | Ekspor dokumen ke `KONSEP.md` dan kirim sebagai file | Tulis `KONSEP.md` langsung |

## Tahap S: Rencana seri

Hasil tahap ini: rencana seri yang disetujui Rafi. Episode belum ditulis.

### S.1 Pilih pintu masuk

- Rafi baru punya tema, tempat, atau makhluk: lakukan S.2.
- Rafi sudah membawa rencana seri: periksa dengan S.4, lalu langsung ke Tahap 1 untuk episode yang diminta.
- Rafi minta episode berikutnya dari seri yang sudah ada: minta atau baca rencana serinya, lalu ke Tahap 1.
- Rafi membawa `KONSEP.md`, link dokumen, atau laporan pov-produksi: Tahap R.

### S.2 Brainstorming seri (di chat)

Jawaban singkat dan mudah dipilih.

1. **Cek cepat.** Untuk Legenda: pakem makhluk dan daerahnya. Untuk Kisah Nyata: apakah sumbernya cukup dan apakah korban atau keluarganya masih bisa dikenali. Untuk Urban Legend: pastikan tidak bergantung pada tempat atau orang nyata yang bisa dikenali.
2. **Tawarkan 3 sampai 4 arah seri.** Setiap arah 2 sampai 3 baris: nama seri (1 sampai 3 kata, menyebut tempat atau benda pusat), jenis cerita, template struktur yang cocok, aturan atau keganjilan inti, dan contoh kalimat pembuka episode 1.
3. **Pendapat jujur.** Sebutkan arah terkuat untuk seri pendek dan alasannya: kekuatan kail, apakah ketegangannya bisa bertahan 3 sampai 6 episode, kekhasan lokal, dan kepekaan.
4. **Ide Rafi diutamakan.** Rafi boleh mencampur atau menolak semua pilihan. Arah yang tidak terpakai disimpan ke bank ide (tanggal, jenis, nama seri, ide satu baris). Untuk dokumen Project: baca dulu, tulis ulang utuh dengan tambahan di akhir, dan pastikan isi baru tidak lebih pendek dari isi lama ditambah tambahannya.

### S.3 Susun rencana seri

**Template struktur seri.** Pilih satu:

| Template | Episode | Alur | Cocok untuk |
| --- | --- | --- | --- |
| A: Aturan | 3 | aturan ganjil → aturan dilanggar → akibat | Urban Legend, Rekaan |
| B: Malam demi malam | 3–7 | tiap episode satu malam; gangguan makin dekat | Urban Legend, Legenda |
| C: Saksi bergilir | 3–6 | kejadian yang sama dari mata orang berbeda; tiap saksi menambah satu potongan | Kisah Nyata, Legenda |
| D: Penelusuran | 3–6 | pertanyaan → petunjuk → kebenaran yang lebih buruk dari dugaan | Kisah Nyata, Legenda |
| E: Mundur waktu | 3 | dibuka dari akibat, lalu mundur ke penyebab | Rekaan, Urban Legend |
| F: Benda berpindah | 3–6 | satu benda berpindah tangan; tiap episode pemilik baru | Rekaan, Legenda |
| G, Dua zaman | 4–6 | episode berselang antara dulu dan sekarang, bertemu di episode terakhir | Kisah Nyata, Legenda |

Jumlah episode 3 atau 6 lebih disukai, agar satu seri mengisi baris penuh di grid profil (3 video per baris).

**Kolom rencana seri:**

| Kolom | Isi | Default bila kosong |
| --- | --- | --- |
| Nama seri | 1–3 kata; tempat atau benda pusat | Diturunkan dari tema |
| Jenis cerita | Legenda, Urban Legend, Kisah Nyata, atau Rekaan | Dari Cakupan |
| Pernyataan jenis | Kalimat baris pertama caption (Aturan tetap 4) | Sesuai jenis |
| Template | A sampai G | Yang paling cocok dengan jenis |
| Jumlah episode | 3 sampai 7 | 3 |
| Sudut pandang | Narator pencerita (bawaan) atau POV "kamu" (variasi); satu seri satu sudut pandang. Kisah Nyata selalu narator | Narator |
| Latar | Tempat dan masa, tanpa nama tempat nyata yang bisa dituduh | Tempat umum rekaan di kota atau daerah nyata |
| Pakem makhluk | Hanya bila ada makhluk tradisi: rupa, perilaku, tanda kehadiran, pantangan, penangkal, daerah | Dari riset, satu daerah |
| Sumber | Hanya Kisah Nyata: sumber utama peristiwa | Wajib; tanpa sumber, jenisnya bukan Kisah Nyata |
| Tokoh tetap | Nama dan peran yang muncul lintas episode | 1–3 tokoh |
| Aturan atau keganjilan inti | Satu hal yang membuat seri ini ganjil | - |
| Warna suasana | Satu arah palet dingin untuk semua ilustrasi seri (misalnya hijau pucat lampu neon, biru kabut, kuning lampu lorong) | Sesuai latar |
| Benda pusat | Benda atau tempat yang muncul di setiap sampul, ditonjolkan dengan cahaya | Dari aturan inti |
| Motif bunyi | Satu bunyi khas yang berulang di setiap episode dan di kartu Bersambung | Dari benda pusat atau pakem |
| Peta episode | Per episode: judul kerja, kata kunci judul, isi satu kalimat, cliffhanger, detail tersembunyi, tingkat penampakan | Diturunkan dari template |
| Hindari | Hal yang tidak boleh muncul | - |

**Peta penampakan.** Paling banyak satu penampakan per episode, dan tidak di setiap episode. Untuk seri 3 episode: episode 1 hanya tanda (bunyi, bayangan, benda bergeser); episode 2 penampakan sekilas (kurang dari 1 detik di layar, jauh atau terpotong bingkai); episode 3 satu penampakan jelas (2 sampai 3 detik). Seri lebih panjang menyebar tingkat ini dan menyimpan penampakan jelas untuk episode terakhir atau titik balik.

**Kata kunci judul.** Setiap episode punya satu kata kunci berupa benda, tempat, atau bunyi yang bisa dibayangkan ("Ketukan", "Lemari", "Kentongan"), bukan kata abstrak ("Misteri", "Teror"). Dibaca berurutan, kata kunci satu seri sudah bercerita.

Templat rencana seri:

```
Nama seri: ...
Jenis cerita: ... | Pernyataan jenis: "..."
Template: <huruf, nama> | Jumlah episode: ...
Sudut pandang: ...
Latar: ...
Pakem makhluk: ... (bila ada)
Sumber: ... (Kisah Nyata)
Tokoh tetap: ...
Aturan inti: ...
Warna suasana: ... | Benda pusat: ... | Motif bunyi: ...
Peta episode:
  Episode 1: <judul kerja>; kata kunci <...>; <isi>; cliffhanger <...>; detail tersembunyi <...>; penampakan <tanda/sekilas/jelas/->
  Episode 2: ...
Hindari: ...
```

### S.4 Pemeriksaan dan titik berhenti

- [ ] Jenis cerita masuk cakupan dan pernyataan jenisnya jujur.
- [ ] Legenda: pakem dari satu daerah, sudah dicek sekilas punya sumber. Kisah Nyata: sumber utama ada dan korban tidak dieksploitasi. Urban Legend dan Rekaan: tidak ada tempat, usaha, atau orang nyata yang bisa dikenali sebagai angker atau pelaku.
- [ ] Template cocok dengan jenis; jumlah episode 3 sampai 7.
- [ ] Setiap episode punya kata kunci konkret, cliffhanger (kecuali episode terakhir), dan detail tersembunyi.
- [ ] Peta penampakan mematuhi batas satu per episode dan tidak di setiap episode.
- [ ] Nama seri 1–3 kata; label `NAMA SERI - EPISODE N` muat satu baris (±24 karakter).

Tulis rencana di dokumen seri (atau chat bila Rafi hanya ingin cepat) dan simpan seperti S.5, akhiri dengan "Lanjut ke episode 1?". **Berhenti dan tunggu.**

### S.5 Simpan rencana seri

- **Di repo ulik-silam (Claude Code):** simpan rencana yang disetujui ke `seri/<slug-seri>/`. `<slug-seri>` adalah nama seri dalam kebab-case tanpa awalan `malam-` (misalnya `kos-putri`). Isinya:
  - `SERI.md`: rencana seri lengkap (templat S.3), ditambah deskripsi tokoh baku setelah episode 1 disetujui (2B.1) dan status tiap episode.
  - `seri.yaml`: kolom `nama`, `slug`, `jenis`, `template`, `jumlah`, `sudutPandang`, `warna`, `motifBunyi`, `tokohBaku`, dan `status`. Isinya sama dengan SERI.md; bila `seri/README.md` ada, ikuti contoh di sana.
  - Katalog (halaman Seri `/seri/<slug-seri>` dan halaman Proyek) dan `STATUS.md` membaca folder ini. Episode yang sudah punya proyek mencatat `seri: <slug-seri>` dan `episode: <n>` di `proyek/<slug>/proyek.yaml`.
- **Di Claude Chat:** serahkan `SERI.md` di chat (atau dokumen Docs). Rafi menyimpannya ke `seri/<slug-seri>/` di repo.

## Tahap 1: Brief episode

Hasil tahap ini: brief satu episode yang disetujui Rafi.

### 1.1 Susun brief

Ambil detail dari pesan Rafi dan rencana seri, lalu petakan:

| Kolom | Isi | Default bila kosong |
| --- | --- | --- |
| Seri dan episode | Nama seri, episode n dari N | Dari rencana seri |
| Judul episode | Maksimal 3 baris di sampul (±37 karakter); ideal 2 baris (±24 karakter) | Dari peta episode |
| Kata kunci | Satu kata dari judul | Dari peta episode |
| Isi | Apa yang terjadi, satu sampai tiga kalimat | Dari peta episode |
| Kail pembuka | Kalimat atau bunyi ganjil untuk 0–3 detik | Diturunkan dari isi |
| Sebelumnya | Episode 2 dan seterusnya: satu kalimat ringkasan, maks. ±10 kata | Dari episode sebelumnya |
| Bunyi kunci | Satu atau dua momen bunyi (biasanya motif bunyi seri) | Motif bunyi seri |
| Detail tersembunyi | Satu hal yang baru disadari saat ditonton ulang | Dari peta episode |
| Penampakan | Tingkat dari peta penampakan (tanda, sekilas, jelas, atau tidak ada) | Dari peta |
| Dialog | 2–4 kalimat tokoh di momen penting | Satu peringatan atau satu suara asing |
| Akhir | Cliffhanger (episode belum terakhir) atau penutup terbuka yang terasa selesai (episode terakhir) | Dari peta episode |
| Hindari | Dari rencana seri ditambah kekhususan episode | - |
| Teknis | Durasi 1:00 sampai 1:30, platform, generator | 1:15 (target ±1:10), TikTok + Shorts, Gemini, Suno, ElevenLabs |

Aturan brief:

- Detail dari Rafi mengikat. Bila melanggar rencana seri atau batas seram, sampaikan dan tawarkan jalan keluar.
- Kolom kosong diisi default dan dicatat sebagai Asumsi. Bertanya hanya bila ada yang mengubah seluruh naskah; maksimal satu pertanyaan.
- Judul lebih panjang dari 3 baris sampul: usulkan versi lebih pendek dan pindahkan detailnya ke teks layar atau caption. Jangan memperkecil huruf.
- Durasi di luar 1:00 sampai 1:30: usulkan durasi terdekat.

Tulis brief di chat dan akhiri dengan "Lanjut ke naskah?". **Berhenti dan tunggu.**

## Tahap 2A: Naskah, peta kail, dan verifikasi

Hasil tahap ini: dokumen konsep episode berisi ringkasan, struktur alur dengan peta kail, naskah adegan, dan catatan genre yang disetujui Rafi.

### 2A.1 Buat dokumen

Buat dokumen "Konsep Ulik Malam: <Nama seri> - Episode <n>" (artifact Docs, atau `KONSEP.md`). Semua judul bagian `##` kontrak langsung dibuat dalam urutan kontrak, tetapi di tahap ini hanya diisi:

- **Ringkasan konsep:** baris wajib kontrak ditambah baris ekstensi Ulik Malam (lihat Kontrak), premis satu kalimat, Asumsi.
- **Struktur alur:** tabel babak dengan rentang waktu, lalu tabel **peta kail** (2A.3).
- **Naskah adegan.**
- **Catatan genre:** `### Rencana seri (ringkas)`, `### Peta kail`, `### Pakem dan sumber`, `### Verifikasi sumber`.
- **Sumber:** halaman yang benar-benar dibuka.

Bagian lain diberi tanda "Dikerjakan di Tahap 2B".

### 2A.2 Aturan naskah

| Durasi maksimum | Target | Adegan | Babak | Kata narasi (batas, 125–130 kpm) |
| --- | --- | --- | --- | --- |
| 1:00 | ±0:55 | 7 sampai 9 | 3 | ±90 sampai 95 |
| 1:15 | ±1:10 | 9 sampai 11 | 3 sampai 4 | ±115 sampai 120 |
| 1:30 | ±1:25 | 10 sampai 13 | 4 | ±145 sampai 150 |

Narator Ulik Malam lebih lambat dari Ulik Silam, jadi kpm 125 sampai 130. pov-produksi menambahkan jeda 0,9 detik di setiap adegan, 1,5 detik di setiap adegan hening, 0,3 detik di setiap kalimat dialog, dan 3,5 detik kartu penutup:

```
kata maksimum = (target detik − 3,5 − 0,9 × jumlah adegan − 1,5 × jumlah adegan hening − 0,3 × jumlah dialog − durasi adegan bunyi kunci) × kpm / 60
```

Kata maksimum ini mencakup kata narator ditambah kata dialog. Tag bunyi dan elipsis diperkirakan menambah ±0,5 detik masing-masing. Hitung dengan skrip bila shell tersedia; di repo ulik-silam, `npm run urai -- <KONSEP.md>` melaporkan perkiraan yang sama.

**Sudut pandang.**

- **Narator (bawaan):** orang ketiga, kala sekarang, yang tahu lebih banyak dari tokohnya ("Sari belum tahu, kamar sebelahnya sudah kosong sejak Maret."). Penonton dibuat cemas *untuk* tokoh.
- **POV "kamu" (variasi):** orang kedua, bila rencana seri memilihnya. Narasi tidak menyebut hal yang mustahil diketahui "kamu".
- Kisah Nyata selalu narator dan tidak menempatkan penonton sebagai korban.

**Kalimat.** Pendek, konkret, kala sekarang. Jeda (elipsis) sengaja sebelum detail paling menakutkan. Tidak sensasional: tanpa "seram banget", tanpa seruan berlebihan.

**Teknik wajib:**

- **Detail lokal yang spesifik:** bunyi, bau, benda, makanan, kebiasaan yang dikenal penonton Indonesia (azan subuh dari jauh, kipas angin berderit, minyak kayu putih, sandal di depan pintu).
- **Satu detail tersembunyi** yang tertulis di kolom visual (dan di peta kail), tidak disebut narasi.
- **Makhluk bertahap:** suara, bayangan, dan akibatnya dulu; wujudnya mengikuti peta penampakan. Penampakan selalu didahului hening dan detail.
- **Ketakutan dari aturan yang dilanggar,** bukan dari darah atau luka.

**Dialog.** 2 sampai 4 kalimat per episode, ditaruh di momen penting, pendek dan datar. Di kolom Narasi, dialog ditulis sebagai kalimat tersendiri berformat `Nama: "kalimat"` (misalnya `Bu Kos: "Jangan dibuka."`), tanpa tag emosi narator di depannya; arahan suara tokoh ditulis di `### Dialog tokoh` (2B.3). Subtitle menampilkan dialog persis dalam format itu.

- **Letak dialog:** di awal narasi adegan, di akhir narasi adegan, atau menjadi isi adegan sendiri (kolom Narasi hanya berisi dialog). Dialog di tengah narasi narator, atau di dalam kalimat narator (`Dinda berbisik: "..."`), ditolak validasi. Alasannya, potongan narator disambung dengan rekaman dialog tanpa dibelah.
- **Tanda kutip ganda hanya untuk dialog.** Teks yang dibacakan narator (isi pesan, tulisan, papan) ditulis tanpa tanda kutip, misalnya `Sudah sampai rumah, tulisnya.`
- Satu adegan boleh memuat lebih dari satu dialog, asalkan semuanya di awal atau di akhir.

**Kail pembuka dan Sebelumnya.** Adegan 1 dibuka dengan kail 0–3 detik yang jelas sekali dengar. Untuk episode 2 dan seterusnya, kalimat "Sebelumnya: ..." ditulis di kolom Teks layar adegan 1 (bukan dibacakan narator), maks. ±10 kata.

**Bunyi kunci.** Setiap bunyi kunci menjadi adegan pendek tersendiri (1,5 sampai 4 detik):

- Kolom `Bidikan dan visual` memuat `**Momen hening**` dan `**Bunyi kunci**`, plus visual yang bertahan (misalnya pintu dari jarak dekat).
- Kolom Narasi berisi `-` (narator hening). Narasi `-` hanya dipakai untuk adegan bunyi kunci.
- Kolom Teks layar berisi kata bunyinya, misalnya `tok... tok... tok...`.
- Bunyinya masuk tabel Efek suara dengan adegan itu. Durasi adegan di video mengikuti panjang SFX itu (dibatasi 1,5 sampai 4 detik); kolom Waktu hanya perkiraan dan dipakai bila SFX belum ada.
- Adegan ini tidak ditulis di `### Narasi lengkap (ElevenLabs)`, juga tidak sebagai baris pengganti `...` (2B.3).
- Narator berhenti ±1 detik sebelum dan masuk lagi ±1 detik sesudah: akhiri adegan sebelumnya dengan elipsis dan buka adegan sesudahnya dengan kalimat pendek.

**Adegan dan babak.** Setiap adegan 5 sampai 10 detik (adegan bunyi kunci lebih pendek). Akhir episode: cliffhanger yang berhenti tepat sebelum hal terburuk terjadi (episode belum terakhir), atau penutup terbuka yang terasa selesai (episode terakhir). Adegan terakhir langsung disambung kartu penutup; jangan menambah kalimat penutup.

### 2A.2a Tag suara (ElevenLabs v3)

Sama dengan pov-mitos-legenda bagian 2A.2a: satu tag emosi huruf kecil bahasa Inggris di awal setiap kalimat narator (`[calm]`, `[tense]`, `[nervous]`, `[whispers]`, `[serious]`, `[sad]`, dan seterusnya), alur emosi wajar, tag bunyi paling banyak satu per adegan, elipsis untuk jeda, ejaan sesuai cara baca untuk nama berejaan lama. Untuk Ulik Malam:

- Nada dasar `[calm]`, `[tense]`, `[whispers]`; `[shouting]` hampir tidak pernah.
- Kalimat dialog tidak memakai tag emosi narator; arahannya di `### Dialog tokoh`.
- Adegan dengan Narasi `-` tidak punya tag.

### 2A.3 Peta kail

Prinsip: **setiap 10 sampai 15 detik ada sesuatu yang baru.** Di `### Peta kail`, buat tabel `| Detik | Kail | Adegan | Isi |` dengan jenis kail:

| Jenis | Fungsi |
| --- | --- |
| Kail pembuka | Kalimat atau bunyi ganjil di 0–3 detik |
| Pertanyaan | Sesuatu yang belum dijawab |
| Detail ganjil | Satu hal kecil yang salah |
| Bunyi kunci | Narasi hening, bunyi berdiri sendiri |
| Pembalikan kecil | Informasi yang mengubah arti |
| Penampakan | Sesuai peta penampakan (opsional) |
| Cliffhanger atau penutup | Akhir episode |

Contoh untuk ±75 detik: 0–3 kail pembuka, ±12 pertanyaan, ±25 detail ganjil, ±38 bunyi kunci, ±50 pembalikan kecil, ±60 penampakan, akhir cliffhanger. Tidak boleh ada rentang lebih dari ±15 detik tanpa kail.

### 2A.4 Pakem, kepekaan, dan sumber

Di `### Pakem dan sumber`:

- **Legenda:** tabel `| Unsur pakem | Isi | Daerah | Sumber | Status |` untuk rupa, perilaku, tanda kehadiran, pantangan, penangkal. Pakem satu daerah; rupa dari film, sinetron, atau gim tidak dianggap tradisi. Hantu yang lahir dari ritus atau kepercayaan agama (misalnya pocong dari kain kafan dan pemakaman Islam) diperlakukan hormat: jenazah dan pemakaman tidak dijadikan lelucon atau tontonan, dan caption menyebutnya kepercayaan rakyat, bukan ajaran agama. Latar belakang tragis hantu perempuan diceritakan dengan empati dan hanya disiratkan. Kisah pesugihan tidak menuduh kelompok, suku, atau profesi.
- **Urban Legend:** asal cerita yang beredar (bila diketahui), dan pernyataan bahwa tempat dan tokohnya rekaan atau disamarkan.
- **Kisah Nyata:** tabel `| Klaim | Adegan | Status | Sumber |` untuk setiap fakta (tanggal, tempat, jumlah korban, kronologi). Utamakan arsip, koran, laporan resmi, kajian; minimal dua sumber untuk unsur kunci. Tanpa nama korban yang tidak pernah dipublikasikan, tanpa alamat pribadi, tanpa rekonstruksi kematian yang grafis. Bagian yang dikarang (dialog, pikiran tokoh) ditandai Sisipan.
- **Rekaan:** catat bila meminjam pakem makhluk tradisi (aturan Legenda berlaku untuk makhluk itu).

`### Verifikasi sumber`: klaim yang bisa dicek di narasi, teks layar, kartu, judul, dan caption. Cuplikan hasil pencarian tidak dihitung; halamannya harus dibuka. Label "perlu dicek" hanya bila web search tidak tersedia.

### 2A.5 Pemeriksaan dan titik berhenti

- [ ] Jumlah adegan, babak, dan kata sesuai tabel 2A.2 (dihitung dengan rumus).
- [ ] Nomor adegan berurutan dari 1; tabel naskah memakai kolom persis kontrak; setiap adegan punya bidikan A/B, visual, dan narasi (atau `-` untuk bunyi kunci).
- [ ] Peta kail terisi; tidak ada rentang lebih dari ±15 detik tanpa kail.
- [ ] Detail tersembunyi tertulis di visual dan peta kail.
- [ ] Penampakan sesuai peta penampakan seri; paling banyak satu, didahului hening.
- [ ] Jumpscare paling banyak satu, tidak di 3 detik pertama; tidak ada gore.
- [ ] Dialog 2–4 kalimat berformat `Nama: "kalimat"`, tanpa tag narator, hanya di awal atau akhir narasi adegan atau sebagai adegan sendiri. Tanda kutip ganda tidak dipakai di kolom Narasi selain untuk dialog.
- [ ] Adegan penampakan bertanda `**Penampakan** <tingkat>.` di kolom visual (tingkat `tanda`, `sekilas`, atau `jelas`).
- [ ] Setiap bunyi kunci adalah adegan dengan `**Momen hening**`, `**Bunyi kunci**`, Narasi `-`, dan kata bunyi di Teks layar.
- [ ] Episode 2 dan seterusnya: "Sebelumnya: ..." di Teks layar adegan 1.
- [ ] Akhir sesuai: cliffhanger atau penutup episode terakhir.
- [ ] `### Pakem dan sumber` terisi sesuai jenis; tidak ada tempat, usaha, atau orang nyata yang dituduh.
- [ ] Narasi tidak menyebut "kisah nyata" kecuali jenisnya Kisah Nyata.
- [ ] Detail brief yang mengikat masih ada.

Serahkan dengan satu baris ringkasan (adegan, kata, perkiraan durasi, kail, tingkat penampakan), lalu "Lanjut ke visual, audio, dan caption?". **Berhenti dan tunggu.**

## Tahap 2B: Visual, audio, kartu penutup, judul, dan caption

Hasil tahap ini: dokumen konsep lengkap yang memenuhi kontrak, plus `KONSEP.md`. **Naskah dari 2A dikunci;** perubahan narasi diusulkan dulu ke Rafi.

### 2B.1 Gaya visual dan konsistensi tokoh

Isi `## Gaya visual dan konsistensi tokoh`:

- Tabel `| Babak | Suasana | Palet | Cahaya |` (format kontrak). Palet mengikuti **warna suasana seri**, dingin dan terbatas, tanpa merah jenuh.
- **Satu sumber cahaya nyata** per adegan (lampu neon, senter, layar ponsel, lampu teplok, cahaya dari celah pintu); sisanya gelap, dengan ruang kosong gelap yang luas.
- **Komposisi:** ambang pintu, lorong panjang, pantulan cermin atau jendela, sudut kamera sedikit terlalu rendah atau terlalu tinggi.
- Bidikan A (sudut pandang tokoh utama, subjektif) dan B (sorotan tokoh). Dengan narator, bidikan A berarti apa yang dilihat tokoh utama.
- Deskripsi tokoh baku (bahasa Inggris, 80 sampai 150 kata) untuk tokoh tetap seri; **dipakai sama persis di semua episode seri**. Simpan di rencana seri setelah episode 1 disetujui.
- Baris `**Penutup prompt:**` dengan blok kode Aturan tetap 1.

Aturan rinci lain mengikuti skill pov-mitos-legenda bagian 2B.1 (riset rupa, tangan baku bidikan A, figuran, anak di prompt, arah pandang, ekspresi, gerak, panduan bidikan 9:16, catatan akurasi visual), kecuali aturan palet hangat Ulik Silam, yang diganti aturan palet di atas.

**Penampakan di gambar.**

- Tanda: tidak ada makhluk di gambar; hanya bayangan, benda bergeser, pintu sedikit terbuka.
- Sekilas: siluet jauh atau terpotong bingkai, di tepi cahaya.
- Jelas: sosok utuh boleh terlihat pada jarak sedang atau jauh, satu sumber cahaya; tanpa close-up wajah, tanpa gore.
- Makhluk yang muncul di 3 adegan atau lebih dalam seri mendapat lembar karakter (latar polos, utuh, tanpa luka).
- Penampakan tidak dipakai untuk sampul.

### 2B.2 Prompt ilustrasi

Format dan urutan isi prompt sama dengan pov-mitos-legenda 2B.2 (lembar karakter `**Lembar karakter: <Nama tokoh>**`, prompt adegan `**Narasi adegan <n> (<m:ss–m:ss>):** <narasi tanpa tag>` diikuti blok kode). Untuk Ulik Malam, setiap prompt adegan memuat kalimat suasana ini sebelum kalimat "Avoid ...":

```
Full-bleed detailed vector art illustration filling the whole canvas edge to edge, clean crisp outlines, flat colors with subtle shading, dark and quiet horror atmosphere, single practical light source, deep shadows and large dark negative space, cold muted palette of <warna seri>, Indonesian setting.
```

- Adegan biasa: tambahkan `creature only partially visible or in silhouette` bila makhluk ada.
- Adegan penampakan jelas: tambahkan `full figure visible at medium or long distance, no close-up of the face`.
- Kalimat "Avoid ..." selalu memuat: `saturated red, gore, blood, exposed wounds, rotting flesh, grotesque close-up, characters looking at the camera, extra or malformed hands and fingers, white border, frame or margin around the image, text, watermarks`, ditambah isi Hindari dan motif parang bila relevan.
- **Tanpa bingkai.** Gemini kadang menambahkan bingkai putih atau krem dengan garis tepi di sekeliling gambar, seperti panel komik. Bingkai itu ikut terlihat di video karena gambar mengisi penuh kanvas 9:16. Karena itu kalimat gaya di setiap prompt diawali "Full-bleed detailed vector art illustration filling the whole canvas edge to edge", dan kalimat "Avoid ..." selalu memuat "white border, frame or margin around the image". Hasil yang masih berbingkai dibuat ulang, atau bingkainya dipotong tanpa mengubah rasio 9:16.
- Adegan bunyi kunci tetap punya prompt (visual yang bertahan selama bunyi).
- **Prompt sampul:** di bawah prompt adegan, tambahkan `**Sampul adegan dasar:**` diikuti satu blok kode: benda pusat seri ditonjolkan cahaya, tanpa makhluk, tanpa tokoh menatap kamera, dengan bagian bawah gambar yang cukup gelap untuk judul. Diakhiri penutup Aturan tetap 1.
- Gerak klip (opsional) mengikuti pov-mitos-legenda 2B.2a, paling banyak 4 adegan.
- Perbarui `Jumlah ilustrasi` (adegan + lembar karakter + sampul).

### 2B.3 Narasi, dialog, dan musik

**Suara narator (ElevenLabs):** `### Suara narator` berisi `**Model:** Eleven v3`, `**Voice:**` (voice khusus Ulik Malam, berbeda dari Ulik Silam; `-` bila belum dipilih), `**Stability:**` (default `Natural`), lalu arahan: tempo sedikit lebih lambat (±0,9×), nada rendah dan tenang, jelas di ponsel tanpa headset.

**Narasi lengkap (ElevenLabs):** sama dengan pov-mitos-legenda 2B.3: satu blok per babak, satu paragraf per adegan yang punya teks narator, diakhiri `...`. Blok narator hanya memuat kalimat narator:

- Kalimat dialog dibuang dari paragraf adegannya (adegan 5 contoh: paragrafnya berhenti di `Lalu suara yang sangat ia kenal...`).
- Adegan bunyi kunci (Narasi `-`) dan adegan yang isinya hanya dialog tidak ditulis sama sekali, tanpa baris pengganti `...`. pov-produksi melewati adegan itu saat memotong rekaman babak menjadi potongan per adegan.

**Dialog tokoh:** `### Dialog tokoh` berisi tabel `| Adegan | Tokoh | Kalimat | Arahan suara |` (satu baris per kalimat dialog di naskah, kalimatnya persis sama) dan untuk tiap tokoh berdialog baris `**Voice <Tokoh>:** <voice ElevenLabs>` (`-` bila belum dipilih). Setiap kalimat direkam terpisah dengan voice tokohnya dan disimpan sebagai `narasi/dialog/adegan-<nn>-<k>.mp3` (k = urutan dialog di adegan itu). Di pov-produksi, alat `dialog` (`npm run alat -- dialog <slug>`, atau "Rakit dialog" di halaman Alat katalog) menyambungnya dengan potongan narator adegan yang sama.

**Musik (Suno):** tabel cue sesuai kontrak (2 sampai 3 cue). Kolom Style of Music: dark ambient horror, drone rendah, tanpa drum, tanpa melodi yang mudah diingat, boleh gamelan atau gender wayang yang diperlambat dan sumbang, perkembangan suasana, durasi target dalam detik dan `m:ss`, "no vocals". Exclude Styles: drums, upbeat, pop, vocals. Musik turun ke nol 1 sampai 2 detik sebelum puncak.

### 2B.4 Efek suara

Tabel kontrak `| # | Adegan | Bunyi | Kata kunci pustaka | Prompt generator AI |`. Urutan prioritas: suara ruangan (kipas, jangkrik, tetes air) → **motif bunyi seri** → bunyi kunci episode → satu bunyi yang salah tempat. Baris `**Adegan hening:**` memuat semua adegan bunyi kunci dan momen hening lain. Claude tidak bisa membuat SFX organik yang akurat; katakan terus terang bila ditanya.

### 2B.5 Kartu penutup

- Episode belum terakhir: **Bersambung**. `**Teks:**` satu kalimat pengait yang menggantung (maks. ±15 kata), bukan ringkasan dan bukan ajakan follow. Sumber `-`.
- Episode terakhir: **Jejak**. Satu fakta asal cerita atau pertanyaan yang mengundang versi daerah penonton ("Di daerahmu, namanya apa?"), maks. ±15 kata. `**Sumber:**` memuat pernyataan jenis cerita dan sumbernya (Kisah Nyata wajib; Legenda: daerah dan tradisi; Urban Legend: "cerita yang beredar, tidak terbukti"; Rekaan: "cerita fiksi Ulik Malam").
- Tawarkan 2 pilihan di chat saat menyerahkan 2B.

### 2B.6 Judul, caption, dan hashtag

- **Judul sampul** sama dengan baris `Judul` di Ringkasan: judul episode, tanpa nama seri dan nomor (keduanya dipasang otomatis sebagai label seri). Maksimal 3 baris (±37 karakter), memuat kata kunci.
- **Judul YouTube Shorts:** `<Judul episode> | <Nama seri> Ep. <n>`, usahakan ≤ 60 karakter (batas 100). Tawarkan 3 pilihan.
- **Caption** (urutan): (1) **pernyataan jenis cerita** (Aturan tetap 4); (2) baris kail ±80 sampai 100 karakter; (3) satu sampai dua kalimat konteks tanpa membocorkan cliffhanger; (4) ajakan komentar ("Kamu dengar ketukannya juga?", atau versi daerah penonton); (5) episode sebelumnya atau berikutnya bila ada ("Episode 1 di playlist Kos Putri."); (6) hashtag di baris terakhir. Panjang ±250 sampai 500 karakter.
- **Hashtag:** 3 sampai 5: `#UlikMalam`, tag seri CamelCase (`#UlikMalamKosPutri`), satu tag genre (`#ceritahoror`, `#urbanlegend`, `#kisahmistis`), satu tag topik. Tanpa `#fyp`, `#viral`.
- Judul dan caption hanya menjanjikan isi video; tidak ada "kisah nyata" palsu, "jangan ditonton sendirian", atau sensasi berlebihan.

### 2B.7 Pemeriksaan dan titik berhenti

- [ ] Naskah tidak berubah sejak 2A, atau perubahan disetujui dan diperiksa ulang.
- [ ] Setiap adegan punya prompt; ada prompt sampul; semua prompt diakhiri penutup Aturan tetap 1.
- [ ] Palet mengikuti warna suasana seri; kalimat suasana Ulik Malam dan kalimat "Avoid ..." wajib ada di setiap prompt adegan.
- [ ] Penampakan di gambar sesuai tingkatnya; tidak ada close-up wajah makhluk atau gore.
- [ ] Deskripsi tokoh baku sama persis dengan episode sebelumnya di seri ini (dicocokkan dengan skrip).
- [ ] `### Narasi lengkap (ElevenLabs)` identik dengan kolom Narasi untuk kalimat narator, tanpa kalimat dialog dan tanpa baris untuk adegan bunyi kunci atau adegan dialog saja; setiap dialog punya baris di `### Dialog tokoh` dan setiap tokohnya punya baris Voice.
- [ ] Motif bunyi seri ada di tabel Efek suara; `**Adegan hening:**` memuat semua adegan bunyi kunci.
- [ ] Kartu penutup sesuai posisi episode (Bersambung atau Jejak), teks ≤ ±15 kata.
- [ ] Baris pertama caption menyatakan jenis cerita; 3 sampai 5 hashtag termasuk `#UlikMalam` dan tag seri.
- [ ] Dokumen lolos daftar periksa Kontrak.

Serahkan dengan ringkasan satu baris, 3 pilihan judul YouTube, 2 pilihan kartu penutup, lalu tanyakan apakah Rafi menyetujui. **Berhenti dan tunggu.**

### 2B.8 Serah terima

1. Isi `Versi` dengan `v1, <tanggal>`.
2. Ekspor ke `KONSEP.md` dan kirim sebagai file. Slug: `malam-<nama-seri>-<n>-<kata-kunci>`, kebab-case, misalnya `malam-kos-putri-2-ketukan`.
3. Perbarui rencana seri: tandai episode ini selesai dan simpan deskripsi tokoh baku bila baru (di repo: `seri/<slug-seri>/SERI.md` dan `tokohBaku` di `seri.yaml`).
4. Di repo ulik-silam, simpan juga `proyek/<slug>/KONSEP.md` dan jalankan `npm run urai -- proyek/<slug>/KONSEP.md`; serahkan hanya bila MASALAH 0.
5. Sampaikan: produksi dilanjutkan dengan skill pov-produksi di Claude Code, misalnya "Kerjakan produksi video Ulik Malam dari KONSEP.md ini dengan skill pov-produksi." Repo ulik-silam sudah mendukung Ulik Malam (merek, label seri, sampul seri, kartu Bersambung dan Jejak, adegan bunyi kunci, dialog tokoh).

## Tahap R: Revisi

Sama dengan pov-mitos-legenda Tahap R (jalur masuk, status produksi, peta dampak, kenaikan versi, Riwayat revisi, Pemetaan nomor adegan), dengan tambahan:

- **Revisi rencana seri:** perubahan nama seri, jenis cerita, template, warna suasana, motif bunyi, atau deskripsi tokoh baku berdampak ke semua episode. Daftar episode yang terdampak beserta asetnya (ilustrasi, rekaman, sampul) dan tunggu Rafi setuju sebelum mengubah.
- **Bukan revisi lagi:** perubahan jenis cerita, template, atau lebih dari sepertiga adegan; tawarkan konsep atau seri baru.
- Dampak tambahan: judul atau kata kunci → sampul dirender ulang; dialog → rekaman tokoh; bunyi kunci → adegan, SFX, dan Teks layar.

## Kontrak KONSEP.md (v1.5 + ekstensi Ulik Malam)

KONSEP.md episode mengikuti **Kontrak KONSEP.md v1.5** yang sama dengan Ulik Silam (lihat skill pov-mitos-legenda atau pov-produksi untuk isi lengkapnya), dengan perbedaan berikut:

1. Judul dokumen: `# Konsep Ulik Malam: <Nama seri> - Episode <n>`.
2. `## Ringkasan konsep`: baris wajib kontrak (`Judul` = judul episode, `Slug`, `Durasi`, `Rasio`, `Platform`, `Posisi "kamu"` = `Narator` atau peran "kamu", `Jumlah ilustrasi`), ditambah baris ekstensi:
   - `Akun` = `Ulik Malam`
   - `Seri` = nama seri
   - `Episode` = `<n> dari <N>`
   - `Jenis cerita` = `Legenda`, `Urban Legend`, `Kisah Nyata`, atau `Rekaan`
   - `Kata kunci` = satu kata kunci judul (dirender merah di sampul)
   - `Warna seri` = arah palet seri
   - `Motif bunyi` = bunyi khas seri
   - `Template` = huruf dan nama template seri
   - `Latar` = tempat untuk catatan internal (tidak dipakai di sampul Ulik Malam)
   - Baris `Lapisan` **tidak diisi** (Ulik Malam tidak memakai label lapisan).
3. `## Naskah adegan`: kolom persis kontrak. Tambahan penanda di kolom visual, di awal sel:
   - `**Momen hening** **Bunyi kunci**` untuk adegan bunyi kunci (Narasi `-`, kata bunyi di Teks layar).
   - `**Penampakan** <tingkat>.` dengan tingkat `tanda`, `sekilas`, atau `jelas`, misalnya `**Penampakan** sekilas. A. Dari lantai, lewat celah bawah pintu: ...`. Pakai bentuk ini saja.
   - Narasi `-` hanya untuk adegan bunyi kunci.
   - Dialog berformat `Nama: "kalimat"` (nama 1–3 kata berhuruf kapital), sebagai kalimat tersendiri di awal atau akhir kolom Narasi, atau mengisi seluruh kolom. Tanda kutip ganda di kolom Narasi hanya untuk dialog.
4. `## Prompt ilustrasi untuk Gemini`: ditambah baris `**Sampul adegan dasar:**` dengan satu blok kode, setelah prompt adegan terakhir.
5. `## Panduan narasi dan audio`: ditambah `### Dialog tokoh` (setelah `### Narasi lengkap (ElevenLabs)`).
6. `## Kartu Ulikan` diganti `## Kartu penutup` berisi `**Jenis:** Bersambung` atau `**Jenis:** Jejak`, `**Teks:** ...`, dan `**Sumber:** ...` (`-` untuk Bersambung).
7. `## Catatan genre` berisi `### Rencana seri (ringkas)`, `### Peta kail`, `### Pakem dan sumber`, `### Verifikasi sumber`.

Daftar periksa tambahan: baris `Akun`, `Seri`, `Episode`, `Jenis cerita`, dan `Kata kunci` terisi; kata kunci tertulis persis di `Judul`; `## Kartu penutup` memuat Jenis, Teks, dan Sumber (Bersambung hanya di episode yang belum terakhir, Jejak hanya di episode terakhir dan wajib bersumber); setiap adegan `**Bunyi kunci**` ber-Narasi `-` dan punya Teks layar; setiap `**Penampakan**` punya tingkat; dialog hanya di awal atau akhir narasi adegan atau sebagai adegan sendiri, dan cocok dengan `### Dialog tokoh`; tidak ada baris `Lapisan`; ada prompt sampul; setiap prompt (termasuk sampul) diakhiri penutup prompt.

Repo ulik-silam mendukung ekstensi ini (pengurai `paket/urai-konsep`, komposisi `paket/video`, alat `dialog`, dan katalog). Contoh episode yang lolos validasi: `paket/urai-konsep/contoh/malam-kos-putri-2-ketukan.md`. Bila bekerja di repo, periksa konsep dengan `npm run urai -- <KONSEP.md>` sebelum diserahkan.