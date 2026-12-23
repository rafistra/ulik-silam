---
name: "narasi-mitos-legenda"
description: "Gunakan saat Rafi ingin brainstorming, menyusun, atau merevisi konsep video narasi mitos, legenda, atau lakon wayang 9:16 Ulik Silam bernarator orang ketiga tanpa posisi \"kamu\" (gaya pencerita, dokumenter, penyelidik, dalang, atau elegi), satu kisah atau seri, sampai KONSEP.md. Versi POV pakai pov-mitos-legenda, kisah nyata pakai narasi-sejarah, produksi pakai pov-produksi."
---

# Narasi Mitos dan Legenda: dari ide sampai KONSEP.md

Skill ini menyusun video narasi untuk lapisan **Mitos** dan **Legenda** akun **Ulik Silam**: satu kisah dari tradisi (mitos, legenda, epos, atau lakon wayang) yang dituturkan **narator orang ketiga** dengan salah satu dari lima gaya tutur: Pencerita, Dokumenter, Penyelidik, Dalang, atau Elegi (1.4). Bedanya dengan pov-mitos-legenda: tidak ada posisi "kamu" sebagai tokoh. Bedanya dengan narasi-sejarah: yang dijaga adalah kesetiaan pada versi cerita, bukan bukti bahwa kejadiannya pernah terjadi.

Prinsip utamanya: **ceritanya milik tradisi, versinya harus jelas, dan narator menuturkannya dengan sungguh-sungguh.** Di dalam video, yang gaib benar-benar terjadi; narator tidak mengejek atau membantahnya. Di luar cerita (label lapisan, kartu Ulikan, caption), video jujur menyebut asal dan versi kisahnya, tanpa mengklaimnya sebagai sejarah dan tanpa merendahkan orang yang meyakininya.

Tahapannya: Tahap 1 (ide dan brief), Tahap 2A (naskah, peta versi, dan verifikasi), Tahap 2B (visual, audio, kartu Ulikan, judul dan caption), lalu serah terima. Konsep yang sudah disetujui diubah lewat Tahap R.

Skill ini berhenti di dokumen konsep. Produksi dikerjakan skill **pov-produksi**, yang membaca KONSEP.md dalam format baku di bagian "Kontrak KONSEP.md v1.5" dan memasang tampilan video (label lapisan, subtitle, kartu judul, kartu Ulikan) secara otomatis. Format narasi memakai kontrak itu apa adanya: semua bidikan `B.`, tanpa posisi "kamu". Komunikasi dengan Rafi dalam Bahasa Indonesia; semua prompt untuk generator AI ditulis dalam bahasa Inggris.

## Cakupan

Jenis konsep ditentukan di brief:

- **Mitos:** tokohnya dewa, makhluk ilahi, atau leluhur asal mula; ceritanya menjelaskan asal-usul besar atau dianggap suci oleh pemiliknya (misalnya Dewi Sri). Lapisan `Mitos`.
- **Legenda:** tokohnya manusia, sering berkekuatan luar biasa, di dunia yang dikenal dan sering terikat tempat nyata (misalnya Sangkuriang). Lapisan `Legenda`.
- **Lakon wayang dan epos:** kisah dari Mahabharata, Ramayana, Panji, atau gubahan Jawa, Sunda, dan Bali, termasuk **lakon carangan** (gubahan di luar kisah pokok, misalnya Petruk Dadi Ratu). Lapisan `Legenda`, atau `Legenda, Mitos` bila dewa menjadi pelaku utama.
- **Kasus antara:** bila batasnya kabur, tulis dua lapisan dengan yang dominan di depan. Bila legenda dan catatan sejarah sama kuat, pakai `Legenda, Sejarah`, bedakan keduanya di Peta versi, dan verifikasi klaim sejarahnya dengan aturan ketat di 2A.4.

Batas cakupan:

- **Termasuk:** kisah tradisi Indonesia maupun dunia, dari naskah, pertunjukan, maupun tradisi lisan, yang punya alur. Satu video = satu kisah dengan satu benang merah.
- **Versi POV** (penonton menjadi tokoh): pov-mitos-legenda.
- **Tokoh atau peristiwa tercatat** yang fokusnya kejadian historis: narasi-sejarah. Masuk skill ini hanya bila fokusnya legendanya sendiri.
- **Kisah makhluk tanpa cerita baku** (pocong, kuntilanak, kuyang, dan sejenisnya, yang kejadiannya harus dikarang): pov-mitos-legenda untuk Ulik Silam, atau ulik-malam-konsep bila bernada horor untuk akun Ulik Malam. Makhluk yang punya kisah baku dalam tradisi (misalnya Calon Arang) boleh di sini.
- **Kisah karangan baru:** pov-rekaan. Skill ini bertumpu pada cerita yang sudah ada; karangan hanya boleh sebagai sisipan (2A.3).
- **Daftar atau peringkat** (misalnya "5 lakon Punokawan"): belum ada skillnya; tanyakan apakah Rafi tetap ingin dibantu tanpa skill ini.
- **Di luar cakupan untuk sementara:** dongeng dan fabel. Sampaikan, lalu tanyakan apakah Rafi tetap ingin dibantu tanpa skill ini.
- **Tidak dikerjakan:** kisah nabi dan rasul serta penggambaran mereka, dan kisah hantu "nyata" masa kini yang menyangkut orang yang masih hidup. Sampaikan singkat dan tawarkan sudut lain bila ada.

## Aturan tetap

1. **Penutup prompt Gemini.** Setiap prompt ilustrasi untuk Gemini, tanpa kecuali (lembar karakter dan semua adegan), diakhiri dua baris ini, persis, setelah satu baris kosong:

   ```
   Style: detailed vector art
   Aspect ratio: 9:16
   ```

   Baris ini tetap ditambahkan walaupun isi prompt sudah menyebut gaya atau rasio. Gaya hanya diganti jika Rafi secara eksplisit meminta gaya lain; rasio tetap 9:16 kecuali Rafi meminta format lain. Penutup yang dipakai ditulis juga di bagian "Gaya visual" KONSEP.md.
2. **Penamaan gaya.** "Style:" selalu berarti baris penutup prompt Gemini. Untuk Suno, sebut "kolom Style of Music di Suno" (di sebagian versi aplikasi bernama "Styles").
3. **Versi harus jelas.** Setiap konsep menetapkan satu versi acuan. Setiap unsur cerita dilacak ke versi itu, atau dicatat sebagai versi lain, tafsir, atau sisipan di Peta versi (2A.3).
4. **Kerangka tradisi dikunci.** Kejadian pokok, hubungan antartokoh, dan akhir cerita mengikuti versi acuan. Cerita boleh terasa baru lewat sudut cerita dan urutan pengungkapan, bukan dengan diam-diam mengubah kejadiannya.
5. **Kesakralan diperiksa sebelum menulis.** Tingkat kesakralan ditetapkan di brief dan menentukan apa yang boleh digambarkan, diucapkan, dan ditertawakan (2A.3).
6. **Asal cerita selalu dinyatakan.** Narator orang ketiga mudah disangka menuturkan sejarah. Karena itu asal cerita disebut di tiga tempat: di narasi babak awal, di `Sumber` kartu Ulikan, dan di caption. Mitos dan legenda tidak ditulis sebagai fakta sejarah di mana pun.
7. **Motif batik parang tidak dipakai** di prompt ilustrasi mana pun dan masuk kalimat "Avoid ..." bila tokohnya berkain batik atau berlatar Jawa, juga bila pakem wayangnya memakai motif itu. Ganti dengan motif lain yang bersumber (misalnya kawung atau poleng) dan catat penggantiannya di catatan akurasi visual.
8. **Sumber tidak pernah dikarang.** Naskah, dalang, halaman, atau kutipan yang tidak ditemukan ditulis "Tidak ditemukan".
9. **Berhenti di setiap akhir tahap.** Tahap 1, 2A, 2B, dan R masing-masing diakhiri pemeriksaan, penyerahan, lalu menunggu Rafi bilang lanjut.
10. **Durasi fleksibel 1 sampai 3 menit**, ditetapkan di brief, termasuk 2 detik kartu judul sesudah hook dan 3,5 detik kartu Ulikan yang dipasang pov-produksi. Satu lakon utuh biasanya membutuhkan 2:30 sampai 3:00.

## Alat dan cadangannya

Cek alat yang tersedia di awal sesi, diam-diam, lalu pakai cadangan bila perlu dan sebutkan dalam satu kalimat saat menyerahkan hasil.

| Kebutuhan | Alat utama | Cadangan bila tidak tersedia |
| --- | --- | --- |
| Dokumen konsep | Artifact tipe Docs (atau connector dokumen first-party); di repo ulik-silam boleh langsung `proyek/<slug>/KONSEP.md` | File `KONSEP.md` yang dikirim ke Rafi |
| Diagram alur cerita | Diagram di dokumen Docs | Tabel babak (babak, fungsi dramatis, rentang waktu, adegan) |
| Bank ide | Dokumen `claude/bank-ide-pov.md` di Project lewat tool Projects | Bagian "Ide cadangan" di akhir dokumen konsep |
| Rencana seri | `seri/<slug-seri>/SERI.md` di repo ulik-silam | Dokumen `claude/peta-seri-<slug-seri>.md` di Project, atau subjudul `### Peta seri` di Catatan genre setiap video |
| Riset versi, kesakralan, dan rupa | Web search dan fetch halaman, ditambah file/connector milik Rafi | Pengetahuan umum, setiap klaim dan unsur rupa diberi label "perlu dicek" |
| Pemeriksaan silang versi (2A.4a) | Subagen terpisah yang belum melihat Peta versi (alat Agent) | Pemeriksaan ulang sendiri dengan pencarian baru dan kata kunci berbeda |
| Perkiraan durasi | Di repo ulik-silam: `npm run urai -- proyek/<slug>/KONSEP.md` dengan suara proyek terisi (2A.2) | Skrip dengan rumus kata per menit; sebutkan bahwa hasilnya perkiraan kasar |
| Membaca konsep lama atau bagian seri lain | Alat dokumen untuk link Docs, atau file `KONSEP.md` | Minta Rafi melampirkan `KONSEP.md` |

## Tahap 1: Ide dan brief

Hasil tahap ini: brief yang disetujui Rafi, termasuk versi acuan, gaya tutur, dan (bila seri) peta seri. Belum ada dokumen atau file.

### 1.1 Pilih pintu masuk

- Rafi baru punya tema kasar atau ingin brainstorming: lakukan 1.2.
- Rafi sudah memberi kisahnya (misalnya "Petruk Dadi Ratu"): langsung ke 1.3.
- Rafi sudah memberi sudut cerita dan detailnya: periksa sekilas di 1.3, lalu ke 1.4.
- Rafi ingin melanjutkan video berikutnya dari seri yang sudah ada: baca `SERI.md` dan `KONSEP.md` video sebelumnya, lalu ke 1.3 untuk kisah berikutnya.
- Rafi membawa `KONSEP.md` atau link dokumen konsep, meneruskan laporan dari pov-produksi, atau minta mengubah konsep yang sudah disetujui: langsung ke **Tahap R**.

### 1.2 Brainstorming (di chat)

Jawaban singkat dan mudah dipilih; jangan menulis naskah di sini.

1. **Cek cepat.** Cari sekilas versi utama cerita dan apakah ceritanya masih disucikan atau dikeramatkan, karena ini membatasi pilihan.
2. **Sudut cerita.** Tawarkan 3 sampai 5 pilihan, masing-masing 2 sampai 3 baris: kisah atau lakon apa, dari titik mana cerita dibuka, ketegangan utamanya, versi yang dipakai, dan contoh kalimat hook. Usahakan sudutnya berbeda (misalnya dari tokoh yang biasanya dianggap salah, dari benda pusaka yang berpindah tangan, dari satu keputusan yang mengubah semuanya).
3. **Pendapat jujur.** Sebutkan pilihan terkuat untuk video pendek dan alasannya: hook 3 detik pertama, sudut baru pada kisah yang sudah dikenal, jumlah tokoh, variasi visual, muat atau tidak dalam durasi, kekuatan sumber versi, dan kepekaan. Bila kisahnya lebih kuat sebagai POV, katakan dan tawarkan pov-mitos-legenda.
4. **Ide Rafi diutamakan.** Kembangkan dari idenya; Rafi boleh mencampur atau menolak semua pilihan.
5. **Ide cadangan.** Pilihan yang tidak terpakai disimpan ke bank ide dengan tanda jenis "narasi mitos" atau "narasi legenda". Untuk dokumen Project: baca dulu (buat bila belum ada), lalu tulis ulang utuh dengan tambahan di akhir (tanggal, jenis, tema, ide satu baris). Sebelum menulis, pastikan isi baru tidak lebih pendek dari isi lama ditambah tambahannya.

### 1.3 Riset awal: versi, alur, dan seri

Dikerjakan sebelum brief, karena alur bergantung pada versi yang diikuti.

1. **Bandingkan versi.** Dengan web search (halaman dibuka, bukan cuplikan), temukan minimal dua versi bila ada. Untuk setiap versi, catat sumbernya, urutan kejadian pokok dalam 4 sampai 8 baris, dan bagaimana ceritanya berakhir. Tunjukkan perbedaan yang mengubah makna (misalnya siapa yang menurunkan Petruk dari takhta).
2. **Pilih versi acuan** dengan tabel kekuatan berikut. Versi acuan harus memuat alur utuh, bukan hanya nama tokoh atau satu adegan.

   | Kekuatan | Sumber versi | Boleh menjadi acuan? |
   | --- | --- | --- |
   | Kuat | Edisi atau terjemahan naskah (serat, babad, lontar, pakem), kajian akademik yang meringkas alurnya, ensiklopedi wayang atau folklor bereditor, koleksi cerita rakyat dengan pencatat jelas | Ya |
   | Cukup | Rekaman pentas utuh dengan nama dalang dan tahun, situs lembaga budaya, museum, atau keraton | Ya, sebut dalang atau lembaganya |
   | Lemah | Blog, media populer, video ringkasan, Wikipedia | Hanya petunjuk; tidak boleh menjadi satu-satunya acuan |

   Bila hanya ada sumber lemah, katakan terus terang di brief, sebutkan apa yang sudah dicari, lalu tawarkan pilihan: Rafi menonton atau melampirkan rekaman pentas, memilih kisah lain, atau menunda. Jangan melanjutkan ke 2A tanpa keputusan Rafi.
3. **Lakon wayang.** Tentukan apakah lakonnya baku atau carangan, dan gaya daerahnya (Surakarta, Yogyakarta, Banyumas, Cirebon, Sunda, Bali, dan seterusnya), karena nama, silsilah, rupa, dan jumlah tokoh bisa berbeda. Sanggit (garapan) seorang dalang adalah karyanya: ikuti kerangka kejadiannya dan sebut namanya, tetapi jangan menyalin dialog, banyolan, atau susunan adegannya kata per kata.
4. **Cari ketegangan yang ada di cerita.** Tunjukkan 1 sampai 3 sumber ketegangan dari versi acuan: keputusan sulit, larangan yang dilanggar, tuduhan yang salah, kuasa yang berpindah, janji yang ditagih.
5. **Cek kesakralan** sekilas (2A.3) dan tetapkan tingkat sementara.
6. **Satu video atau seri.** Ada dua bentuk seri, 2 sampai 7 video:
   - **Bersambung:** satu kisah panjang dipecah menjadi part. Setiap part punya hook, puncak, dan akhir yang terasa; titik akhirnya titik belok yang memang ada di versi acuan. Judul memakai "(Part n)".
   - **Lepas:** beberapa kisah utuh yang diikat tokoh, tempat, atau tema (misalnya satu lakon untuk setiap Punokawan). Setiap video selesai sendiri dan bisa ditonton dalam urutan apa pun: tanpa "Part n", tanpa rekap, dan tanpa akhir menggantung. Pengikatnya gaya tutur, suara narator, pembuka dan penutup, palet, serta lembar karakter yang sama.

   Bila Rafi setuju, tulis rencananya di `seri/<slug-seri>/SERI.md` (baca dulu bila sudah ada): bentuk seri, benang merah, gaya tutur, voice, pakem rupa, lembar yang dipakai ulang, dan tabel `| Urutan | Kisah | Tokoh pusat | Versi acuan | Kesakralan | Status |`. Untuk seri lepas yang belum terbukti peminatnya, sarankan satu video uji coba dulu sebelum sisanya dikerjakan.
7. **Usulan durasi.** Satu momen atau asal-usul singkat 1:00 sampai 1:30; satu kisah utuh 2:00 sampai 3:00.

### 1.4 Susun brief

| Kolom | Isi | Default bila kosong |
| --- | --- | --- |
| Judul / topik | Inti kisah | Diturunkan dari topik |
| Jenis dan lapisan | Mitos, Legenda, Lakon wayang, atau kasus antara | Ditentukan dari Cakupan |
| Tradisi pemilik | Suku, wilayah, atau komunitas yang memiliki cerita | Dari 1.3 |
| Versi acuan | Naskah, kajian, dalang, atau catatan folklor yang diikuti, beserta kekuatannya | Versi terkuat dari 1.3 |
| Kesakralan | Terbuka, Dihormati, atau Disucikan (2A.3) | Dari 1.3; bila ragu, pilih yang lebih ketat |
| Gaya tutur | Pencerita, Dokumenter, Penyelidik, Dalang, atau Elegi (tabel di bawah) | Dalang untuk lakon wayang, Pencerita untuk yang lain |
| Sudut cerita | Dari titik mana cerita dibuka dan benang merahnya | Dari 1.3 |
| Seri | Tunggal, Bersambung part n dari N, atau Lepas (nama seri) | Tunggal |
| Tokoh utama dan pendukung | Nama, peran, sifat; paling banyak 4 tokoh bernama yang perlu diingat penonton | Tokoh yang diperlukan alur |
| Latar | Dunia cerita dan tempat | Sesuai versi acuan |
| Alur | Urutan kejadian, titik balik, akhir | Dari versi acuan |
| Tafsir | Sudut manusiawi yang ditekankan, tanpa mengubah kejadian pokok | Satu sisi yang jarang dilihat |
| Momen wajib | Adegan atau detail yang harus ada | Kejadian pokok versi acuan |
| Nada | Megah, kelam, jenaka, getir, reflektif, dan sebagainya | Sesuai kisah; reflektif di akhir |
| Akhir | Renungan, pertanyaan ke penonton, jejak hari ini, atau pengantar part berikutnya | Pertanyaan untuk memancing komentar (gaya Elegi: pertanyaannya di caption saja) |
| Hindari | Hal yang tidak boleh muncul | - |
| Teknis | Durasi (1:00 sampai 3:00), platform, generator gambar/musik, alat perakit | 3:00 (target ±2:50), TikTok + Shorts, Gemini, Suno, Remotion |

**Gaya tutur**

Pilih satu dari lima gaya. Contohnya memakai momen yang sama supaya bedanya terlihat.

| Gaya | Ciri | Cocok untuk | Contoh kalimat |
| --- | --- | --- | --- |
| Pencerita | Hangat dan dekat, seperti bercerita di depan pelita; rahasia ditahan lewat urutan pengungkapan | Mitos, legenda daerah, cerita rakyat | "Malam itu, seorang pelayan duduk di kursi yang bukan miliknya." |
| Dokumenter | Tenang, padat, berjarak; fakta dan urutan yang jelas, sedikit kata sifat | Epos atau kisah dengan banyak kejadian dan tokoh, legenda yang terikat tempat nyata | "Dalam lakon ini, seorang abdi bernama Petruk merebut takhta." |
| Penyelidik | Dibuka dengan satu pertanyaan, lalu menimbang bukti atau versi satu per satu sampai terjawab | Versi yang bertentangan, asal-usul tokoh atau lakon, tafsir yang diperdebatkan | "Bagaimana seorang pelayan bisa mengalahkan para raja? Jawabannya ada pada satu pusaka." |
| Dalang | Berwibawa di awal, jenaka lewat ucapan tokoh, serius di titik balik; boleh dibingkai bayangan di kelir (2A.2) | Lakon wayang dan epos versi Nusantara | "Kata Petruk, 'Lho, ternyata kursi raja itu keras juga.'" |
| Elegi | Pelan, sedikit kata, banyak hening; kehilangan disampaikan lewat benda dan ruang kosong | Kisah kutukan, pengorbanan, perpisahan, penyesalan | "Takhta itu tinggi. Dari sana, suara saudaranya tak terdengar lagi." |

Pengaruhnya ke bagian lain:

| Gaya | Tempo (kpm) | Susunan | Tag suara yang dominan | Voice dan Stability | Musik | Penutup |
| --- | --- | --- | --- | --- | --- | --- |
| Pencerita | 120 sampai 130 | Alur dasar 2A.2 | `[calm]`, `[curious]`, `[tense]`, `[whispers]` | Hangat dan bertekstur; `Creative` | Mengikuti alur: sepi, naik, reda | Renungan singkat |
| Dokumenter | 125 sampai 135 | Alur dasar, urut waktu, setiap babak satu pokok | `[calm]`, `[serious]` | Jernih dan mantap; `Natural` | Tipis dan stabil, tanpa hentakan | Akibat atau jejak hari ini |
| Penyelidik | 125 sampai 135 | Pertanyaan, jawaban yang umum dipercaya, bukti yang menguji, bukti yang mengubah arah, jawaban | `[curious]`, `[serious]`, `[tense]` | Terjaga dan ingin tahu; `Natural` | Denyut pelan yang berhenti saat jawaban terungkap | Jawaban, lalu apa yang masih belum pasti |
| Dalang | 115 sampai 125 | Alur dasar dengan padanan pentas wayang (2A.2) | `[serious]`, `[excited]`, `[sarcastic]`, `[whispers]` | Dalam dan berwibawa, mampu jenaka; `Creative` | Gamelan; satu motif bunyi penanda babak (2B.4) | Kembali ke kelir, satu kalimat pitutur atau pertanyaan |
| Elegi | 100 sampai 115 | Alur dasar dengan adegan lebih sedikit (batas bawah tabel 2A.2), masing-masing sampai 14 detik, dan sampai 2 momen hening | `[calm]`, `[sad]`, `[resigned]`, `[whispers]` | Lembut dan rendah; `Natural` | Satu instrumen utama, banyak ruang kosong | Satu gambaran atau kalimat pendek, tanpa pertanyaan ke penonton di narasi |

Aturan memilih dan memakai:

- **Ditawarkan lewat bunyi.** Saat menyerahkan brief, rekomendasikan satu gaya beserta alasannya, lalu tulis hook kisah itu dalam 2 sampai 3 gaya yang paling cocok supaya Rafi memilih dari bunyinya. Bila Rafi sudah menyebut gayanya, langsung pakai.
- **Satu video satu gaya,** dari hook sampai penutup. Satu seri memakai gaya dan voice yang sama.
- **Tempo** dipakai sebagai kpm di rumus 2A.2. Angkanya titik awal, belum diukur per gaya; pengurai repo juga belum memperhitungkan gaya, jadi untuk Elegi dan Dalang sisakan ±5 detik dari batas durasi.
- **Gaya tidak melonggarkan pagar.** Peta versi, kesakralan, aturan dialog, dan larangan mengejek kepercayaan berlaku sama di semua gaya. Untuk kisah Dihormati atau Disucikan, Stability `Natural` dipakai di gaya apa pun.
- **Porsi dialog:** Dalang sampai seperempat jumlah kata; Pencerita paling banyak 3 ucapan per video; Dokumenter, Penyelidik, dan Elegi paling banyak 1 ucapan yang benar-benar penting.
- **Penyelidik** menyelidiki **versi, asal-usul, atau makna** cerita, bukan apakah yang gaib itu nyata. Di gaya ini beberapa versi boleh dibandingkan di dalam narasi, asal setiap versi disebut asalnya, dicatat di Peta versi, dan tidak dilebur menjadi satu cerita.
- **Dokumenter dan Penyelidik** paling mudah disangka sejarah, jadi penanda seperti "dalam lakon ini" atau "menurut <versi>" diulang di setiap babak, tidak cukup satu kali.
- **Elegi** tidak memerintah penonton untuk sedih ("betapa pilunya ..."). Kesedihan datang dari kejadian yang dituturkan apa adanya.
- Gaya lain (misalnya obrolan santai atau susunan surat dan kesaksian asli) belum dibakukan. Bila Rafi memintanya, sepakati cirinya di brief dulu.

Aturan brief:

- Detail dari Rafi mengikat: jangan diganti, dilunakkan, atau dipindah urutannya tanpa izin. Bila detail itu melanggar kerangka versi acuan atau pagar kesakralan, sampaikan konfliknya dan tawarkan jalan keluar, misalnya versi lain yang memuat detail itu.
- Kolom kosong diisi default dan dicatat sebagai Asumsi.
- Bertanya hanya jika ada yang tidak bisa ditebak dan mengubah seluruh naskah. Maksimal satu pertanyaan.
- Momen wajib harus muat dalam durasi (tabel 2A.2). Bila terlalu banyak, usulkan memperpanjang durasi, menggabungkan kejadian, atau seri bersambung; jangan mempercepat narasi. Lakon wayang semalam suntuk selalu dipangkas ke satu garis cerita, dan yang dipangkas disebutkan di brief.
- Untuk seri: gaya tutur, voice, lembar karakter, deskripsi baku, pakem rupa, dan keluarga palet mengikuti video sebelumnya.

Templat brief:

```
Judul: ...
Jenis dan lapisan: ...
Tradisi pemilik: ...
Versi acuan: ... (kuat / cukup)
Kesakralan: Terbuka / Dihormati / Disucikan, karena ...
Gaya tutur: Pencerita / Dokumenter / Penyelidik / Dalang / Elegi
Sudut cerita: ...
Seri: Tunggal / Bersambung, part n dari N / Lepas, seri ...
Tokoh: ...
Latar: ...
Alur: 1) ... 2) ... 3) ...
Tafsir: ...
Momen wajib: ...
Nada: ...
Akhir: ...
Hindari: ...
Dipangkas dari versi acuan: ...
Teknis: durasi ..., generator ...
```

### 1.5 Pemeriksaan dan titik berhenti

- [ ] Semua kolom terisi, asumsi ditandai.
- [ ] Topik masuk cakupan: kisah tradisi yang punya alur, bukan POV, peristiwa historis murni, karangan baru, dongeng, kisah nabi, atau kisah hantu "nyata" masa kini.
- [ ] Versi acuan berkekuatan Kuat atau Cukup dan halamannya sudah dibuka, atau Rafi sudah memutuskan langkah lain.
- [ ] Perbedaan versi yang mengubah makna sudah disebutkan ke Rafi.
- [ ] Tingkat kesakralan ditetapkan beserta alasannya, dan sudut cerita serta nadanya mematuhi pagarnya.
- [ ] Momen wajib muat dalam durasi, atau seri sudah diusulkan.
- [ ] Gaya tutur direkomendasikan dengan alasan, sesuai pagar kesakralan, dan disertai hook dalam 2 sampai 3 gaya (kecuali Rafi sudah memilih).

Tulis brief (dan peta seri bila ada) di chat dan akhiri dengan "Lanjut ke naskah?". **Berhenti dan tunggu.**

## Tahap 2A: Naskah, peta versi, dan verifikasi

Hasil tahap ini: dokumen konsep berisi ringkasan, struktur alur, naskah adegan, peta versi, cek kesakralan, dan verifikasi yang disetujui Rafi. Bagian visual, audio, dan caption belum ditulis.

### 2A.1 Buat dokumen

Buat dokumen berjudul "Konsep Video POV: <topik>"; untuk seri bersambung, tambahkan "(Part n)" di akhir topik. Kata "POV" di judul ini adalah penanda kontrak yang dibaca pov-produksi, bukan format videonya; jangan diganti. Semua judul bagian `##` dari Kontrak KONSEP.md v1.5 langsung dibuat dalam urutan kontrak, tetapi di tahap ini hanya bagian berikut yang diisi:

- **Ringkasan konsep:** tabel keputusan dengan baris wajib kontrak, dengan isi khusus format ini:
  - `Slug`: `narasi-<topik>`, ditambah `-part-<n>` untuk seri bersambung (misalnya `narasi-petruk-dadi-ratu`).
  - `Posisi "kamu"`: `Tidak ada (format narasi, narator pencerita)`, sama untuk semua gaya tutur karena dibaca sebagai penanda format; gayanya ditulis di baris `Gaya tutur`.
  - `Jumlah ilustrasi`: jumlah adegan + perkiraan lembar karakter (diperbarui di 2B).
  - `Lapisan`: `Mitos`, `Legenda`, atau dua nilai dengan yang dominan di depan.
  - `Latar`: tempat atau dunia cerita untuk sampul, tanpa tahun (misalnya `Tatar Sunda` atau `Pewayangan Jawa`).
  - Baris tambahan: `Format` (`Narasi`, ditambah `Part n dari N` atau nama seri lepas; kolom `format` di `proyek.yaml` cukup `Narasi`), `Gaya tutur`, `Tradisi`, `Versi acuan`, `Kesakralan`, premis satu kalimat, Asumsi, dan "Dipilih karena ..." bila dari brainstorming.
- **Struktur alur:** diagram atau tabel babak dengan fungsi dramatis tiap babak dan batas durasi.
- **Naskah adegan:** sesuai kontrak dan 2A.2.
- **Catatan genre:** subjudul `### Peta versi`, `### Cek kesakralan` (2A.3), `### Verifikasi sumber` (2A.4), `### Pemeriksaan silang` (2A.4a), dan untuk seri `### Peta seri` (disalin dari `SERI.md`).
- **Sumber:** halaman yang benar-benar dibuka.

Bagian lain diberi tanda "Dikerjakan di Tahap 2B". `KONSEP.md` belum diekspor untuk produksi.

### 2A.2 Struktur dan aturan naskah

**Struktur babak**

| Fungsi | Isi | Padanan di pentas wayang (gaya Dalang) |
| --- | --- | --- |
| Pembuka | Hook, lalu janji cerita | Bayangan pertama di kelir |
| Latar | Siapa, di mana, dan apa yang dipertaruhkan; asal cerita disebut | Jejer |
| Ketegangan | Rangkaian kejadian yang menaikkan taruhan | Perang gagal |
| Titik balik | Rahasia terbuka, larangan dilanggar, atau dunia terguncang | Gara-gara |
| Puncak | Momen penentu; biasanya tempat momen hening | Perang brubuh |
| Akhir | Akibat, nasib tokoh, renungan atau pertanyaan | Tancep kayon |

Susunan disesuaikan dengan gaya tutur (kolom Susunan di 1.4). Untuk durasi pendek, fungsi digabung. Istilah pentas hanya panduan menyusun; nama babak memakai judul cerita, misalnya `### Babak 3: Raja Tanpa Nama`.

**Panjang dari durasi**

Tabel ini dihitung dengan tempo gaya Pencerita, 120 sampai 130 kata per menit (kpm). Untuk gaya lain, hitung batas kata dengan rumus di bawah memakai tempo gayanya (1.4).

| Durasi maksimum | Target | Babak | Adegan | Kata narasi (batas, 120 sampai 130 kpm) |
| --- | --- | --- | --- | --- |
| 1:00 | ±0:55 | 3 | 5 sampai 6 | ±85 sampai 90 |
| 1:30 | ±1:25 | 4 | 8 sampai 9 | ±140 sampai 150 |
| 2:00 | ±1:55 | 4 sampai 5 | 10 sampai 12 | ±195 sampai 210 |
| 2:30 | ±2:20 | 5 | 13 sampai 15 | ±240 sampai 260 |
| 3:00 | ±2:50 | 5 sampai 6 | 15 sampai 18 | ±295 sampai 320 |

Untuk angka pasti:

```
kata maksimum = (target detik − 5,5 − 0,9 × jumlah adegan − 1,5 × jumlah adegan hening) × kpm / 60
```

Angka 5,5 detik adalah kartu judul 2 detik dan kartu Ulikan 3,5 detik; 0,9 dan 1,5 detik adalah jeda yang ditambahkan pov-produksi. Tag suara tidak dihitung sebagai kata, tetapi setiap tag bunyi dan setiap elipsis menambah ± 0,5 detik.

**Pemeriksaan durasi yang mengikat** (pelajaran naskah Mochtar Lubis, Desember 2026: hitungan kata per menit meleset sekitar 10 detik). Hitungan kpm hanya untuk merancang. Di repo ulik-silam, sebelum menyerahkan 2A, hitung durasi dengan pengurai repo yang memakai suku kata: isi `jjcore_voice_id` di `proyek.yaml` dengan suara yang direncanakan, jalankan `npm run urai -- proyek/<slug>/KONSEP.md`, lalu tambah 2 detik kartu judul. Bila lewat batas, pangkas sebelum diserahkan. Di luar repo, pakai batas bawah tabel dan sebutkan bahwa durasinya perkiraan kasar.

**Teknik bertutur (semua gaya)**

- **Hook (maksimal 10 detik):** buka dengan ironi, tuduhan, larangan, atau momen genting, lalu tunda penjelasannya. Karena banyak penonton sudah mengenal nama tokohnya, hook menjual sudut barunya. Contoh: "[tense] Para raja menyerbu sebuah kerajaan. [whispers] Mereka tidak tahu, rajanya adalah pelayan mereka sendiri." Hook tidak dibuka dengan perkenalan ("Semar adalah ...") atau sejarah istilah.
- **Hook harus jelas sekali dengar.** Penonton hanya mendengarnya sekali dalam 3 detik pertama, jadi hindari frasa bermakna ganda dan kontras yang tidak diucapkan. Contoh dari pov-roehana-koeddoes: "anak gadis cukup pandai menyulam" terdengar sebagai pujian ("lumayan pandai"), padahal maksudnya prasangka; diperbaiki menjadi "Kata orang di kampungmu, anak gadis cukup bisa menyulam, tak perlu pandai membaca." Prasangka atau anggapan ditandai sebagai anggapan ("kata orang", "konon"), bukan fakta. Bila penutup menggemakan hook, ubah keduanya bersama.
- **Hook lalu judul (sejak 17 Desember 2026, permintaan Rafi).** Setiap video baru dibuka dengan hook di adegan 1, lalu pov-produksi menampilkan kartu judul 2 detik di atas ilustrasi adegan 1 yang meredup, baru adegan 2. Karena itu:
  - Adegan 1 hanya berisi hook (seluruh hook, satu adegan) dan berakhir di kalimat yang utuh; perkenalan tokoh dan tempat mulai di adegan 2. Narator tidak membacakan judul.
  - Baris `Judul` di Ringkasan konsep tampil di kartu: ±2 sampai 5 kata, muat 3 baris, dan tidak membocorkan akhir. Judul panjang untuk pencarian ditaruh di baris `**Judul:**` per platform.
  - Baris kecil di bawah judul ditulis di `### Teks dan subtitle` sebagai `**Keterangan judul:** <teks>`, paling panjang ±35 karakter: asal ceritanya, misalnya `Legenda dari <daerah>` atau `Lakon wayang Jawa`, tanpa tahun yang tidak ada di tradisinya.
- **Asal cerita di narasi, satu kali.** Di babak latar (adegan 2 sampai 4), narator menyebut asal kisahnya dalam satu frasa: "Dalam lakon carangan Jawa ...", "Orang Sunda menuturkan ...". Sesudah itu cerita berjalan tanpa "konon" di setiap kalimat. Gaya Dokumenter dan Penyelidik mengulang penandanya di setiap babak (1.4).
- **Yang gaib dinyatakan sebagai kejadian.** Tidak ada kedipan mata yang mengejek atau penjelasan rasional. Keraguan hanya boleh datang dari tokoh di dalam cerita. Narator boleh menyapa penonton sebagai pendengar ("bayangkan ..."), tetapi tidak menaruhnya di posisi tokoh.
- **Dialog.** Berbeda dari narasi-sejarah, dialog boleh karena tokohnya milik cerita. Aturannya:
  - Semua dialog dibawakan narator yang sama. Setiap ucapan didahului nama penuturnya ("Kata Petruk, ..."), karena penonton tidak mendengar pergantian suara.
  - Satu ucapan paling panjang ±12 kata, paling banyak dua ucapan per adegan, dan porsi seluruh dialog mengikuti gaya tutur (1.4).
  - Ucapan yang ada di versi acuan dicatat berstatus Tradisi. Ucapan susunan Ulik Silam dicatat berstatus Sisipan, sesuai watak dan kejadian di versi acuan, dan tidak disajikan sebagai kutipan naskah atau dalang.
  - Sosok berstatus Disucikan hanya berucap bila ucapannya ada di sumber; selain itu dituturkan sebagai parafrase singkat.
- **Pikiran dan perasaan tokoh** boleh dituturkan sebagai Tafsir selama tidak bertentangan dengan versi acuan. Untuk sosok Disucikan, hanya yang tertulis di sumber.
- **Humor (terutama gaya Dalang)** datang dari kecerdikan dan ucapan tokoh, dan diarahkan ke kesombongan, kerakusan, atau kekuasaan di dalam cerita. Cacat tubuh, suku, agama, dan kepercayaan tidak dijadikan bahan tertawaan, termasuk ciri tubuh Punokawan. Titik balik dan puncak tidak diselingi lelucon. Sindiran tidak menyebut atau mengisyaratkan tokoh politik nyata.
- **Tidak hitam-putih.** Tokoh yang biasa dianggap jahat atau suci boleh diperlihatkan sisi manusianya, tanpa menghapus perbuatannya di versi acuan.
- **Istilah daerah** paling banyak 3 per video, dan artinya langsung jelas dari kalimatnya ("abdi, pelayan yang paling dipercaya"). Nama dan gelar tokoh dipilih satu dan dipakai terus; nama lain hanya disebut bila memang bagian cerita (misalnya penyamaran).
- **Jumlah nama.** Paling banyak 4 tokoh bernama per video dan paling banyak satu nama baru per adegan. Tokoh lain disebut perannya ("raja negeri itu").
- **Nada horor** hanya bila ada di kisahnya: ketakutan dibangun dari tanda sebelum wujud (bau, bunyi, hewan yang mendadak diam, pantangan yang dilanggar), bukan dari darah atau luka.
- **Ritme:** kalimat lebih panjang di latar, kalimat pendek di puncak. Variasikan pembuka kalimat.
- **Kata ganti yang jelas sekali dengar:** "ia", "dia", dan "-nya" tidak membedakan laki-laki dan perempuan, dan penonton hanya mendengarnya sekali. Pelajaran dari seri Inggit Garnasih (Desember 2026): "ia" yang bisa berarti Inggit atau Soekarno membuat Rafi harus membetulkan narasi satu per satu sebelum direkam. Aturannya:
  - Kata ganti hanya merujuk ke subjek kalimat tepat sebelumnya, dan hanya bila tidak ada tokoh lain yang disebut di antaranya. Bila subjek berganti, termasuk di awal adegan baru, sebut namanya ("Soekarno tetap pergi.", bukan "Ia tetap pergi." sesudah kalimat tentang Inggit).
  - Penanda atribusi tidak diikuti "ia" yang subjeknya bisa tertukar: tulis "Soekarno berjanji, kenangnya, ..." atau "Soekarno mengenang, ia ...", bukan "Kenang Soekarno, ia berjanji ..." sesudah adegan tentang tokoh lain.
  - "-nya" kepemilikan yang bisa milik dua tokoh diganti nama: "keluarga Inggit", "penulis biografi Inggit", "di sisi Soekarno", bukan "keluarganya", "biografinya", "di sisinya".
  - Pengulangan nama lebih baik daripada rujukan yang ragu. Kutipan terdokumentasi tidak diubah.
- **Penutup:** kalimat yang terasa sebagai akhir, sesuai kolom Akhir; adegan terakhir langsung disambung kartu Ulikan. Renungan ditarik dari cerita, bukan ceramah moral, dan tidak lebih dari dua kalimat. Untuk part bersambung yang bukan terakhir: akhiri di titik belok versi acuan, lalu satu kalimat pengantar yang jujur.
- **Rekap** hanya untuk seri bersambung part 2 dan seterusnya, paling banyak satu kalimat (±5 detik) di hook. Seri lepas tidak memakai rekap.
- **Satu momen hening** (gaya Elegi boleh dua) di titik paling emosional, biasanya puncak, ditandai `**Momen hening**`.

**Bayangan kelir (pilihan untuk gaya Dalang)**

- Bayangan wayang kulit di kelir dipakai sebagai bingkai: di adegan 1 (hook) dan adegan terakhir. Di antaranya, cerita digambar dengan tokoh manusia (2B.1). Boleh dipakai satu kali lagi untuk kilas balik atau kejadian yang disamarkan karena pagar kesakralan.
- Di adegan 1, bayangan itu harus memperlihatkan ketegangan hook (misalnya siluet abdi bermahkota di depan barisan raja), bukan hanya layar kosong atau gunungan.
- Untuk seri, bingkai kelirnya sama di semua video.

**Teks layar**

- Adegan pertama babak latar membawa penanda tempat, misalnya `Karang Kabuyutan`. Lompatan waktu atau tempat di awal babak lain diberi penanda singkat, misalnya `Tujuh hari kemudian.`. Penanda mengikuti versi acuan dan masuk Peta versi; tahun tidak ditulis kecuali ada di tradisinya.
- Teks layar lain hanya untuk nama yang perlu dibaca agar jelas; tidak mengulang narasi.
- Seri bersambung: adegan pertama memuat penanda part, misalnya `Part 2: Kerajaan Baru`. Seri lepas: tanpa penanda urutan.

**Aturan lain**

- Narasi orang ketiga, kalimat pendek sampai sedang. Setiap adegan 8 sampai 12 detik (gaya Elegi boleh sampai 14 detik).
- Kolom `Bidikan dan visual` selalu diawali `B.` (tidak ada bidikan orang pertama di format ini), lalu deskripsi rinci ± 50 sampai 90 kata yang memuat tujuh unsur ini, berurutan dan dipisah titik koma:
  1. **Bidikan:** jenis bidikan dan sudut kamera. Variasikan antaradegan.
  2. **Tempat dan waktu:** tempat bernama di dunia cerita dan bagian ruangnya, waktu hari, dan cuaca.
  3. **Subjek utama dan aksinya:** siapa atau apa yang menjadi pusat, sedang melakukan apa pada satu momen.
  4. **Emosi:** ekspresi dan bahasa tubuh subjek utama, atau suasana bila tanpa tokoh.
  5. **Orang lain:** jumlah, peran, dan reaksi tokoh pendukung atau figuran.
  6. **Detail dunia cerita:** busana, pusaka, bangunan, makhluk, atau kejadian gaib yang mendukung narasi. Detail ini diriset di 2B.1.
  7. **Lapisan dan cahaya:** isi latar depan, tengah, dan belakang; sumber dan arah cahaya; unsur yang bergerak (asap, debu, kain, air, api).

  Visual harus menggambarkan isi narasi adegan itu, bukan hiasan umum. Detail yang belum pasti ditulis netral ("busana raja sesuai pakem") sampai diriset di 2B.1, jangan ditebak.
- **Variasi visual:** wajah tokoh utama tampil di paling banyak dua pertiga adegan. Selingi dengan pusaka, istana, lanskap, kerumunan, siluet, atau tokoh dari belakang.

### 2A.2a Tag suara (ElevenLabs v3)

Narasi dibacakan narator AI di ElevenLabs dengan model Eleven v3 dan digenerate Rafi per babak.

- **Satu tag emosi di awal setiap kalimat**, format `[emotion] kalimat. [emotion] kalimat.`
- Tag dari Eleven v3, dalam kurung siku, huruf kecil, bahasa Inggris. Yang sering dipakai: `[calm]`, `[serious]`, `[curious]`, `[tense]`, `[sad]`, `[excited]`, `[resigned]`, `[whispers]`. Dua tag boleh berurutan bila perlu (`[sad] [whispers]`).
- Tag dominan mengikuti gaya tutur (1.4). Emosi mengikuti alur (tenang di latar, tegang di ketegangan, berbisik atau sedih di puncak, tenang di akhir) dan setiap perubahan tag beralasan. Dialog diberi tag sesuai emosi penuturnya, misalnya `[excited]`, `[sarcastic]`, `[angry]`, atau `[resigned]`; sesudah dialog, narator kembali ke emosi tuturnya. Pergantian tag inilah yang membedakan suara tokoh, jadi jangan meminta aksen atau suara lucu.
- Tag bunyi (`[sighs]`, `[exhales]`) paling banyak satu per adegan dan diperhitungkan dalam durasi.
- Jeda: elipsis `...` di dalam narasi. `...` penutup paragraf hanya ditambahkan di `### Narasi lengkap (ElevenLabs)`.
- Tag hanya di kolom Narasi dan `### Narasi lengkap (ElevenLabs)`; tidak di teks layar, kartu Ulikan, judul, caption, atau baris `**Narasi adegan <n> (...):**` di bagian prompt.
- **Pelafalan nama berejaan lama.** ElevenLabs membaca ejaan van Ophuijsen dan ejaan Belanda huruf demi huruf ("Soenting Melajoe" menjadi "suntung melaju"). Di kolom Narasi dan `### Narasi lengkap (ElevenLabs)`, tulis nama koran, organisasi, tempat, dan istilah berejaan lama **sesuai cara bacanya** ("Sunting Melayu", "Utusan Melayu"). Agar subtitle tetap menampilkan ejaan aslinya, catat pasangannya di `### Teks dan subtitle` dengan baris `**Ejaan di subtitle:** Sunting Melayu → Soenting Melajoe, ...`; pov-produksi memasangnya sebagai `SAMARKAN_SUBTITLE` di `setelan.json`. Kata kunci subtitle untuk nama itu ditulis dalam ejaan yang tampil (ejaan lama). Nama orang yang sudah lazim dibaca benar tidak perlu diubah; bila ragu, sebutkan di arahan suara agar Rafi mendengarkan bagian itu.
- Istilah dan nama daerah yang berisiko salah baca (misalnya vokal "e" pepet dan taling, "dh", "th") disebutkan di arahan suara agar Rafi mendengarkan bagian itu; bila tetap salah, tulis sesuai cara bacanya dan catat pasangannya di `**Ejaan di subtitle:**`.

### 2A.3 Peta versi, sisipan, dan kesakralan

**Peta versi.** Di `## Catatan genre`, subjudul `### Peta versi`, buat tabel `| Unsur cerita | Adegan | Status | Versi acuan | Versi lain | Sumber |`. Status:

- **Tradisi:** ada di versi acuan.
- **Versi lain:** diambil dari versi selain acuan, dengan alasan.
- **Tafsir:** pemaknaan, pikiran, atau perasaan yang tidak tertulis tetapi tidak bertentangan.
- **Sisipan:** ucapan, tokoh, adegan, atau benda karangan Ulik Silam di celah cerita.
- **Dipangkas:** ada di versi acuan tetapi tidak dituturkan, dengan adegan "(tidak dipakai)". Wajib dicatat bila tanpa bagian itu sebab-akibatnya berubah atau penonton yang mengenal lakonnya akan mencarinya.

Perbedaan versi yang terkenal wajib dicatat. Contoh: Drupadi bersuami lima Pandawa dalam Mahabharata India, tetapi hanya istri Yudistira dalam pewayangan Jawa; Punokawan tidak ada di Mahabharata India; Bagong tidak selalu ada di semua gaya pedalangan. Konsep tidak boleh mencampur versi tanpa sadar.

**Sisipan.** Sisipan hanya mengisi celah: ucapan pendek, reaksi orang banyak, atau adegan penghubung. Ia tidak mengubah sebab, akibat, atau akhir kejadian pokok, tidak menambah tokoh bernama yang berpengaruh pada cerita, dan tidak bertentangan dengan watak tokoh di versi acuan. Bila sisipan melebihi sepertiga adegan, sampaikan ke Rafi: bahannya mungkin terlalu tipis untuk durasi itu.

**Cek kesakralan.** Riset apakah cerita, tokoh, tempat, benda, dan ritualnya masih dipercaya, dipuja, atau dikeramatkan, lalu tulis hasilnya di `### Cek kesakralan`: tingkat, komunitas terkait, alasan, sumber, dan keputusan. Perhatikan terutama tradisi yang masih hidup, misalnya Hindu Bali, Kaharingan, Aluk Todolo, Marapu, Sunda Wiwitan, serta sosok yang dihormati keraton atau masyarakat pesisir.

| Tingkat | Ciri | Pagar |
| --- | --- | --- |
| Terbuka | Cerita umum; tokohnya tidak dipuja dan tempatnya tidak dikeramatkan secara khusus | Tafsir, dialog sisipan, dan humor bebas dalam kerangka versi acuan |
| Dihormati | Tokoh, leluhur, makam, atau tempatnya dikeramatkan oleh komunitas yang masih ada | Tidak dijadikan lelucon atau horor murahan; tokohnya tidak diberi aib baru; dialog sisipan boleh asal pantas; humor yang memang bagian dari lakonnya boleh |
| Disucikan | Tokoh dipuja, teks dipakai dalam ibadah, atau cerita terikat ritual yang masih berjalan | Sosok yang dipuja tidak diberi ucapan, pikiran, atau sifat di luar sumber, tidak dijadikan bahan humor atau sensasi, dan dituturkan dari jarak hormat, terutama lewat orang yang menyaksikannya |

Satu kisah boleh memuat tokoh dengan tingkat berbeda; tulis tingkat per tokoh bila begitu. Tingkat konsep mengikuti yang paling ketat di antara tokoh pusatnya. Contoh yang perlu diperiksa: Semar dihormati sebagai pamong dan pelindung oleh sebagian masyarakat Jawa, sehingga pagarnya bisa lebih ketat daripada Petruk; dewa Hindu dalam lakon wayang juga dipuja di Bali.

Aturan semua tingkat:

- Ritual tertutup, mantra yang dianggap berdaya, dan tata cara yang tidak untuk umum tidak diperagakan atau dituliskan.
- Unsur seksual, inses, dan kekerasan seksual hanya disiratkan seperlunya, tidak digambarkan. Tokoh anak tidak pernah berada dalam konteks seksual.
- Kekerasan tidak dijadikan tontonan; luka, darah, dan mayat ditahan atau disiratkan.
- Cerita yang merendahkan suku, agama, atau kelompok tidak diulang sebagai kebenaran. Bila tetap dipakai, sudut pandangnya harus membuat prasangka itu terlihat.
- Tokoh nyata yang muncul dalam legenda diperlakukan hati-hati: bedakan catatan sejarah dari kisah tradisi, dan tokoh yang masih hidup tidak muncul.
- Bila komunitas pemilik diketahui keberatan terhadap penggambaran tertentu, sampaikan ke Rafi dan pilih jalan yang tidak melanggar keberatan itu.

### 2A.4 Verifikasi sumber

Yang diverifikasi adalah **versi dan asal kisahnya**, bukan kebenaran gaibnya.

- **Yang diverifikasi di 2A:** semua klaim yang bisa dicek di narasi dan teks layar: nama tokoh dan ejaannya, gelar, hubungan antartokoh, urutan kejadian dalam versi acuan, nama pusaka dan tempat, istilah budaya, dan kutipan naskah. Detail visual serta klaim di judul, caption, dan kartu Ulikan diverifikasi di 2B dengan aturan yang sama.
- **Sumber** mengikuti tabel kekuatan di 1.3. Bandingkan minimal dua sumber independen untuk unsur kunci (tokoh pusat, titik balik, akhir cerita); yang hanya punya satu sumber ditandai "1 sumber". Dua halaman yang saling menyalin dihitung satu. Cuplikan hasil pencarian tidak dihitung; halamannya harus dibuka. Untuk rekaman pentas, catat dalang, tahun atau tanggal unggah, dan penanda waktunya; bila rekamannya tidak bisa disimak di sesi itu, tulis begitu dan minta Rafi memeriksa bagian yang disebut.
- **Tabel** `### Verifikasi sumber`: Klaim | Adegan | Status (Terverifikasi / Diperbaiki / Tidak ditemukan) | Sumber. Klaim dari caption dicatat dengan adegan "(caption)".
- **Kutipan naskah** hanya yang terdokumentasi, dengan sumbernya. Selain itu, tulis sebagai parafrase tanpa tanda kutip.
- **Klaim yang tidak terkonfirmasi** ditulis ulang, dipindah ke Peta versi sebagai tafsir atau sisipan, atau dihapus.
- **Klaim asal-usul** tidak dilebih-lebihkan: jangan menyebut suatu versi "yang asli" atau "yang paling benar" kecuali ada dasar kajian.
- **Klaim sejarah** yang ikut disebut (kapan lakon digubah, siapa penggubahnya, larangan penguasa, hubungan dengan tokoh atau peristiwa nyata) bukan bagian cerita, jadi butuh minimal dua sumber independen berupa kajian ilmiah, sumber primer, atau lembaga resmi. Bila tidak ada, klaim itu tidak dipakai atau ditulis sebagai dugaan dengan menyebut sumbernya.
- **Etimologi rakyat** (kepanjangan nama, arti tersembunyi angka atau benda) ditandai "ada yang mengartikan ...", bukan fakta.
- **Tanpa web search:** naskah tidak diserahkan sebagai terverifikasi. Setiap baris tabel berstatus "Perlu dicek" dan hal ini disebut di awal penyerahan.

### 2A.4a Pemeriksaan silang

Dikerjakan setelah Peta versi selesai dan sebelum menyerahkan 2A.

1. Bila alat Agent tersedia, jalankan satu subagen terpisah. Berikan hanya naskah (narasi dan teks layar), nama kisah, dan nama versi acuan, **tanpa** Peta versi dan tabel verifikasi. Tugasnya: mencari sendiri versi-versi kisah itu, lalu melaporkan unsur naskah yang tidak ada di versi acuan, yang bertentangan dengannya, yang tercampur dari versi lain, dan yang melanggar kepercayaan komunitas pemiliknya, beserta sumber yang ia buka.
2. Bandingkan laporan itu dengan Peta versi. Setiap perbedaan diselidiki ulang dengan membuka sumbernya, lalu naskah atau statusnya diperbaiki.
3. Bila alat Agent tidak tersedia, periksa ulang sendiri kejadian pokok, titik balik, dan akhir cerita dengan pencarian baru memakai kata kunci berbeda.
4. Catat hasilnya di `### Pemeriksaan silang`: cara yang dipakai, perbedaan yang ditemukan, dan keputusannya.

### 2A.5 Pemeriksaan dan titik berhenti

- [ ] Jumlah babak, adegan, dan kata sesuai tabel 2A.2; durasi sudah dihitung dengan pengurai repo (ditambah 2 detik kartu judul) atau ditandai sebagai perkiraan kasar.
- [ ] Alur memuat pembuka, latar, ketegangan, titik balik, puncak, dan akhir (atau gabungannya untuk durasi pendek).
- [ ] Nomor adegan berurutan dari 1; tabel naskah memakai kolom persis kontrak; setiap adegan diawali `B.` dan punya visual dan narasi.
- [ ] Setiap kolom `Bidikan dan visual` memuat ketujuh unsur dan menggambarkan isi narasi adegannya; sudut kamera bervariasi.
- [ ] Penonton tidak ditempatkan sebagai tokoh; sapaan ke penonton hanya sebagai pendengar.
- [ ] Setiap unsur cerita dan setiap ucapan tokoh ada di `### Peta versi` dengan status; kejadian pokok dan akhir mengikuti versi acuan; bagian yang dipangkas tercatat.
- [ ] Gaya tutur konsisten dari hook sampai penutup: susunan, tempo, tag, dan bentuk penutupnya sesuai tabel 1.4.
- [ ] Asal cerita disebut di babak latar (gaya Dokumenter dan Penyelidik: di setiap babak); yang gaib dituturkan sebagai kejadian tanpa nada mengejek.
- [ ] Dialog: penutur disebut lebih dulu, ≤ ±12 kata per ucapan, ≤ 2 ucapan per adegan, porsi sesuai gaya tutur di 1.4 (dihitung skrip); sosok Disucikan tidak berucap di luar sumber.
- [ ] Humor tidak menyasar cacat tubuh, suku, agama, atau kepercayaan, dan tidak mengisyaratkan tokoh politik nyata.
- [ ] Paling banyak 4 tokoh bernama, satu nama baru per adegan, dan 3 istilah daerah yang artinya jelas dari kalimatnya.
- [ ] `### Cek kesakralan` terisi dan naskah mematuhi pagarnya; tidak ada ritual tertutup, mantra, atau unsur seksual yang digambarkan.
- [ ] Setiap klaim yang bisa dicek ada di `### Verifikasi sumber`; klaim sejarah punya dua sumber kuat; etimologi rakyat ditandai; kutipan naskah hanya yang terdokumentasi.
- [ ] Pemeriksaan silang (2A.4a) sudah dijalankan, dicatat, dan semua perbedaannya diselesaikan.
- [ ] Setiap kalimat narasi diawali tag emosi; tag bunyi paling banyak satu per adegan.
- [ ] Setiap "ia", "dia", dan "-nya" merujuk ke subjek kalimat tepat sebelumnya tanpa tokoh lain di antaranya; setiap pergantian subjek (termasuk di awal adegan) menyebut nama.
- [ ] Hook ≤ 10 detik, hook dan kalimat penutup jelas sekali dengar; momen hening ditandai.
- [ ] Adegan 1 hanya hook; `Judul` ±2 sampai 5 kata dan tanpa bocoran akhir; baris `**Keterangan judul:**` terisi (≤ ±35 karakter) di `### Teks dan subtitle`, atau sudah disiapkan untuk diisi di 2B.
- [ ] Seri bersambung: penanda part di adegan 1 dan rekap ≤ 1 kalimat. Seri lepas: tanpa "Part", rekap, atau akhir menggantung. Keduanya: `### Peta seri` sama dengan `SERI.md`.
- [ ] Bagian Sumber hanya berisi halaman yang benar-benar dibuka; isi kolom Hindari tidak muncul; detail brief yang mengikat masih ada.
- [ ] Baris `Slug`, `Posisi "kamu"`, `Lapisan`, `Latar`, `Format`, `Gaya tutur`, `Tradisi`, `Versi acuan`, dan `Kesakralan` terisi.

Serahkan dengan satu baris ringkasan (babak, adegan, kata, perkiraan durasi, versi acuan, tingkat kesakralan, jumlah sisipan, dan hasil pemeriksaan silang), sebutkan cadangan alat yang dipakai (bila ada), lalu akhiri dengan "Lanjut ke visual, audio, dan caption?". **Berhenti dan tunggu.**

Perubahan dari Rafi selama 2A dikerjakan langsung di tahap ini, lalu 2A.5 dijalankan ulang.

## Tahap 2B: Visual, audio, kartu Ulikan, dan caption

Hasil tahap ini: dokumen konsep lengkap yang memenuhi Kontrak KONSEP.md v1.5, plus `KONSEP.md` untuk pov-produksi.

**Naskah dari 2A dikunci.** Bila ada adegan yang perlu diubah (misalnya sulit digambar), usulkan ke Rafi; jangan mengubah narasi diam-diam. Perubahan yang disetujui memicu 2A.5 untuk adegan itu.

### 2B.1 Riset rupa, gaya visual, dan konsistensi tokoh

Isi `## Gaya visual dan konsistensi tokoh` dengan: tabel palet dan cahaya per babak (format kontrak), pakem rupa yang dipilih, panduan bidikan 9:16, tabel pembeda antartokoh (bila ada beberapa tokoh berlembar), deskripsi tokoh baku, aturan figuran, baris `**Penutup prompt:**` dengan blok kodenya, dan templat prompt yang memuat Aturan tetap 1. Di repo ulik-silam, periksa `pustaka/` dan video seri sebelumnya dulu: tokoh, busana, latar, musik, atau SFX yang sudah ada dipakai ulang.

**Riset rupa dan dunia cerita**

Dunia mitos tidak punya foto, jadi rupanya diturunkan dari tradisi pemiliknya: relief dan arca, wayang, lontar dan naskah bergambar, lukisan tradisional, topeng, busana upacara, koleksi museum, serta deskripsi dalam naskah. Riset setiap tokoh berlembar karakter, makhluk gaib, kelompok figuran, dan tempat utama:

- **Tubuh dan wajah:** perawakan, warna kulit, rambut, dan tanda khas; untuk dewa atau makhluk, atribut yang tercatat (jumlah tangan, senjata, wahana, taring, warna).
- **Pakaian lapis demi lapis:** penutup kepala, badan atas, kain bawah dan cara memakainya, sabuk atau selendang, alas kaki.
- **Bahan, warna, dan motif** yang sesuai budaya pemilik cerita.
- **Perhiasan, senjata, benda bawaan,** dan penanda status.
- **Arsitektur dan alam:** bentuk bangunan, perahu, hutan, gunung, atau tempat nyata yang terikat cerita.

Pilih satu **pakem rupa** per konsep (misalnya berdasar relief Jawa Timur, wayang kulit, atau busana adat wilayah tertentu) dan pegang di semua prompt. Jangan mencampur budaya tanpa alasan; Mahabharata versi Jawa tidak otomatis memakai rupa India, dan sebaliknya. Referensi dipakai untuk unsur rupa, bukan untuk meniru satu karya seni utuh. Rupa modern dari film, komik, atau gim tidak dijadikan acuan.

**Tokoh wayang sebagai manusia**

Bila cerita dari lakon wayang digambar dengan tokoh manusia:

- Terjemahkan ciri wayangnya ke tubuh manusia yang wajar: perawakan, bentuk wajah, tatanan rambut, dan busana khasnya tetap dikenali, tetapi proporsinya manusia, bukan kepala atau lengan sepanjang boneka kulit. Tulis di prompt "a real human being, not a shadow puppet, not a wooden puppet".
- Setiap ciri diambil dari satu gaya pedalangan yang ditetapkan sebagai pakem rupa, dan dicatat sumbernya di catatan akurasi visual. Ciri tubuh yang tidak lazim (pincang, perut besar, hidung panjang) digambar bermartabat, tidak karikatural.
- Nama tokoh saja tidak cukup untuk Gemini: rupa, busana, dan atributnya selalu ditulis lengkap di lembar karakter.
- **Adegan kelir:** tulis "traditional Javanese leather shadow puppet silhouettes (wayang kulit) cast on a glowing white cloth screen lit by a warm oil lamp", sebutkan siluet siapa dan posenya, tanpa merujuk lembar karakter manusia. Dalang dan penonton hanya tampil bila narasi memerlukannya. Adegan kelir tidak dihitung sebagai kemunculan wajah tokoh.

**Sosok yang disucikan.** Di tingkat Disucikan, sosok yang dipuja hanya digambarkan sesuai ikonografi tradisinya, tanpa unsur sensual atau komikal. Bila tradisinya tidak menggambarkan wujud sosok itu, atau penggambaran berisiko, gunakan cahaya, siluet jauh, bayangan, atau benda simbolis.

**Horor di gambar.** Untuk nada horor:

- Makhluk lebih banyak tampil jauh, sebagian, atau terbingkai (di ujung jalan, di balik bilik bambu, di cabang pohon, di tepi cahaya pelita); wujud penuh dan dekat disimpan untuk puncak, paling banyak satu atau dua adegan.
- Makhluk yang muncul di 2 adegan atau lebih tetap mendapat lembar karakter, digambar utuh di latar polos agar rupanya konsisten, tanpa darah atau luka.
- Wajah dan tubuh makhluk digambarkan lewat ciri pakemnya (misalnya kain kafan yang terikat di kepala dan kaki, rambut panjang yang menutupi wajah), bukan lewat luka terbuka.
- Masukkan "gore, blood, exposed wounds, rotting flesh, grotesque close-up" ke kalimat "Avoid ...". Bila Gemini menolak, ganti dengan siluet, bayangan di dinding, atau tanda kehadiran (jejak, kain putih di kejauhan).
- Cahaya bulan pucat boleh, tetapi tetap ada satu sumber cahaya hangat sebagai kontras, sesuai identitas Ulik Silam.

**Unsur populer yang menyimpang.** Generator gambar cenderung memakai rupa "fantasi" umum atau busana tradisional masa kini. Unsur yang tidak cocok dengan pakem dimasukkan ke kalimat "Avoid ...", bersama motif parang (Aturan tetap 7). Nama motif atau busana lokal ditulis bersama penjelasan bentuknya dalam bahasa Inggris, karena generator belum tentu mengenal namanya.

**Referensi visual.** Catat 1 sampai 3 referensi per tokoh (link halaman koleksi museum, Wikimedia Commons, arsip foto, atau jurnal) beserta unsur yang diambil darinya. **Tokoh nyata wajib punya foto rujukan** bila ada foto, lukisan, atau potret sezaman yang domain publik atau boleh dipakai: tulis tepat di bawah blok kode lembar karakternya, satu baris per gambar, `Foto rujukan: [<judul gambar>](<url halaman sumber>); <lisensi>; <unsur yang diambil>`. Tautannya menuju halaman yang menyebut lisensinya (misalnya halaman berkas Wikimedia Commons), bukan hasil pencarian atau tautan gambar langsung. Kalimat pembatas langsung ditulis di prompt lembar itu, tepat sebelum kalimat "Avoid ...", misalnya "Use the uploaded photograph only as a reference for her face shape, brows and hairstyle, not for the pose or photographic style."; Rafi tidak perlu menyisipkannya sendiri. Bila tidak ada potret yang bisa dipakai, tulis `Foto rujukan: tidak ada (wajah rekaan)` dan tandai wajahnya Rekaan di catatan akurasi visual. Rafi menyimpan gambarnya di folder aset proyek sebagai `ilustrasi/rujukan-<nama-tokoh>.<jpg|png|webp>` (gambar kedua dan seterusnya `rujukan-<nama-tokoh>-2.jpg`, dan seterusnya), lalu mengunggahnya ke Gemini atau Flow bersama prompt lembar. Tokoh rekaan dan figur legenda tanpa potret tidak perlu baris ini; rujukan busananya cukup di catatan akurasi visual. Referensi dipakai untuk wajah dan detail busana, bukan untuk meniru pose, gaya foto, atau satu karya seni utuh.

**Catatan akurasi visual.** Tulis di `## Catatan genre`, subjudul `### Catatan akurasi visual`, tabel `| Tokoh | Unsur | Pilihan di prompt | Dasar dan sumber | Status |`. Status: Tradisi (ada dasar dalam tradisi itu), Tafsir (diturunkan dari sumber terdekat), Rekaan (tanpa sumber), atau Dihindari (sengaja tidak dipakai, beserta alasannya).

**Deskripsi tokoh baku**

Satu paragraf bahasa Inggris per tokoh berlembar karakter (atau per tokoh yang tampil sekali), ± 80 sampai 150 kata, disusun dari hasil riset dengan urutan tetap:

1. Identitas: nama, usia kesan, budaya atau dunia cerita, status atau peran.
2. Tubuh dan wajah: perawakan, warna kulit, bentuk wajah, mata, alis, hidung, bibir, tanda khas, rambut; untuk makhluk, ciri nonmanusia yang tetap.
3. Pakaian dari kepala sampai kaki: setiap unsur dengan bahan atau teknik, warna, motif (dijelaskan bentuknya), dan cara memakainya.
4. Perhiasan, senjata, dan benda khas.
5. Sikap tubuh khas yang menggambarkan wataknya, bukan pose tetap.

Deskripsi ini disalin persis ke prompt lembar karakter. Di prompt adegan, kalimat "Same character ..." yang membawa penampilannya; deskripsi adegan cukup menyebut perubahan khusus adegan itu.

**Pembeda antartokoh**

Bila ada dua tokoh berlembar atau lebih yang mirip budaya dan statusnya (misalnya sesama Punokawan atau sesama Pandawa), tulis tabel `| Tokoh | Usia kesan | Perawakan dan wajah | Busana dan warna dominan | Benda khas |` dengan setiap baris berbeda jelas dan tetap sesuai pakem. Di prompt adegan yang memuat keduanya, tambahkan kalimat pembeda.

**Figuran**

Figuran adalah orang yang tampil tanpa lembar karakter. Agar Gemini tidak menyalin tokoh utama ke mereka:

- Setiap figuran atau kelompok diberi ciri pembeda (usia, perawakan, wajah, rambut, pakaian sesuai status) dengan warna dan aksesori berbeda dari tokoh utama. Unsur khas tokoh utama tidak dipakai figuran.
- Figuran dalam satu kelompok juga beragam, tidak seragam seperti salinan.
- Tambahkan kalimat pembeda, misalnya "The courtiers are different people from Arjuna: older, plainer headcloths and no jewelry.", dan masukkan "background figures copying <Nama tokoh>'s face or outfit, identical faces" ke kalimat "Avoid ...".

**Anak di prompt**

Gemini menolak prompt yang menggabungkan anak dengan paksaan, ancaman, atau sorotan pada tubuh anak, walaupun adegannya wajar secara cerita. Di pov-roehana-koeddoes, dua adegan gagal karena "a mother pulls her daughter's wrist ... the daughter, about ten" dengan lelaki dewasa cemberut menatap, dan "a thin girl of about twelve ... tongue between her teeth" dilihat dari atas. Aturannya:

- Tampilkan anak hanya bila narasi memerlukannya. Bila "gadis" atau "murid" bisa berarti remaja akhir atau perempuan muda, tulis begitu ("a young woman in her late teens"), bukan usia anak.
- Bila anak memang harus tampil (masa kecil tokoh, teman sebaya), jangan menyebut usia dalam angka; pakai "village children of different ages".
- Jangan menggabungkan anak dengan kontak fisik yang memaksa (menarik, mendorong, menyeret, mencengkeram), orang dewasa yang mengancam atau mengawasi dengan marah, atau ketakutan dan tangis anak.
- Jangan menggambarkan tubuh, mulut, atau ekspresi wajah anak secara rinci, dan jangan memakai sudut kamera dari atas ke arah anak.
- Penolakan atau ejekan disampaikan lewat benda dan jarak, bukan sentuhan: benda yang dikembalikan, anak lain yang berbisik sambil menyeringai dari jauh, sosok dewasa yang menunggu di kejauhan.
- **Bayi** (pelajaran pov-3600-detik, Desember 2026): tulis "a small baby" tanpa usia dalam angka; bayi didekap mendatar di lekuk lengan pengasuhnya dan ditopang dari bawah, tidak pernah diangkat tegak ke depan atau dipegang di kepala; wajahnya setengah atau seluruhnya tertutup kain atau menghadap dada pengasuhnya; kain bayi dibedakan warna dan coraknya dari kain pengasuh agar tidak menyatu di gambar. Masukkan "holding the baby by the head, the baby held upright or out at arm's length, an oversized toddler-like baby" ke kalimat "Avoid ...".
- Bila adegannya memuat orang dewasa saja, tambahkan "Only these adults appear." dan "children" ke kalimat "Avoid ...".

**Arah pandang, ekspresi, dan gerak**

- Setiap tokoh diberi arah pandang ke sesuatu di dalam adegan; tidak ada yang menatap kamera kecuali disengaja dan tertulis di kolom visual. Bila tidak disengaja, tulis "characters looking at the camera" di kalimat "Avoid ...".
- Ekspresi spesifik dari narasi dan tag emosi adegan: alis, mata, mulut, rahang, bahasa tubuh. Hindari kata umum tanpa rincian seperti "serious expression".
- Gerak dinamis: kata kerja aksi pada satu momen, berat badan bertumpu pada satu sisi, kain, asap, atau api yang ikut bergerak. Variasikan sudut kamera antaradegan. Masukkan "stiff symmetrical poses, characters standing straight and facing forward" ke kalimat "Avoid ...". Pastikan pose dan sudut kamera mungkin secara fisik dan saling cocok: tokoh yang bersimpuh tidak bisa sekaligus memperlihatkan telapak kaki di depannya, dan tokoh yang duduk bersandar tidak "berlutut".

**Peta dan tulisan**

Generator gambar tidak bisa membuat peta akurat atau tulisan yang benar. Bila adegan membutuhkan wilayah, pakai "stylized antique map without any text or labels" dengan bentuk pulau yang umum, atau ganti dengan perjalanan melintasi lanskap. Nama tempat dan angka dibawa narasi atau teks layar, bukan gambar. Masukkan "text, labels, letters" ke kalimat "Avoid ...".

**Panduan bidikan 9:16**

Video tampil di kanvas 1080 × 1920: teks layar di sepertiga atas, subtitle dan antarmuka aplikasi di ± 32% terbawah, tombol di tepi kanan ± 17%, label lapisan di kiri atas, dan Ken Burns memperbesar hingga 114%. Zona ini dijaga lewat pilihan bidikan, bukan lewat kalimat tata letak di prompt:

- Utamakan bidikan sedang atau sedang-lebar dengan wajah di sekitar tengah dan ruang di atas kepala.
- Adegan yang punya teks layar diberi isi yang wajar memberi ruang di bagian atas (langit, atap, dinding, kegelapan), ditulis sebagai isi adegan.
- Prompt tidak memuat kalimat tata letak zona seperti "open space in the top third"; cukup jenis bidikan dan sudut kamera.
- **Tanpa bingkai.** Gemini kadang menambahkan bingkai putih atau krem dengan garis tepi di sekeliling gambar, seperti panel komik. Bingkai itu ikut terlihat di video karena gambar mengisi penuh kanvas 9:16. Karena itu kalimat gaya di setiap prompt diawali "Full-bleed detailed vector art illustration filling the whole canvas edge to edge", dan kalimat "Avoid ..." selalu memuat "white border, frame or margin around the image". Hasil yang masih berbingkai dibuat ulang, atau bingkainya dipotong tanpa mengubah rasio 9:16.

**Palet dan cahaya**

Palet mengikuti identitas Ulik Silam "Pelita & Bayang": dasar gelap, warna tanah hangat, bayangan dalam, dan sumber cahaya hangat seperti pelita atau blencong. Kejadian gaib boleh punya cahaya khas, tetapi hindari neon atau dingin jenuh. Palet bergerak mengikuti alur: latar lebih terang dan tenang, titik balik lebih kontras, puncak paling gelap dengan satu sumber cahaya, akhir kembali hangat dan redup. Untuk seri, keluarga palet sama di semua video.

### 2B.2 Prompt ilustrasi

- **Lembar karakter** berlabel `**Lembar karakter: <Nama tokoh>**`, nama persis sama di semua prompt yang merujuknya. Tokoh yang wajahnya tampil di 2 adegan atau lebih mendapat satu lembar; tokoh yang tampil sekali cukup deskripsi baku lengkap di prompt adegannya. Sosok yang digambarkan simbolis dan siluet kelir tidak mendapat lembar.
- **Lembar rujukan** untuk pusaka, bangunan, atau tempat kunci yang tampil di 2 adegan atau lebih, dengan label yang sama (`**Lembar karakter: <Nama benda>**`) agar terbaca pov-produksi. Isinya: "Reference sheet of <Nama>.", deskripsi baku, tampak depan, samping, dan tiga perempat, satu panel detail, satu figur manusia kecil sebagai skala, latar polos terang, kalimat gaya, kalimat "Avoid ...", satu baris kosong, lalu dua baris Aturan tetap 1.
- **Seri:** lembar dan deskripsi baku dari video sebelumnya disalin persis dengan nama yang sama, supaya gambar lembarnya bisa dipakai ulang. Lembar baru hanya untuk tokoh baru atau perubahan penampilan.
- **Lembar terpisah untuk penampilan yang berubah besar.** Bila penampilan tokoh berubah jauh di tengah cerita (kilas balik bertahun-tahun, sebelum dan sesudah jatuh miskin, luka berat, penyamaran), buat lembar kedua bernama berbeda (misalnya `Sumirah` untuk masa kini dan `Sumirah Muda` untuk kilas balik), lalu unggah hanya lembar yang sesuai di setiap adegan. Menulis perubahan di prompt saja tidak cukup: Gemini mengikuti gambar acuan, sehingga sobekan, uban, atau gendongan terbawa ke masa lalu. Lembar kedua boleh dibuat dengan mengunggah lembar pertama sebagai acuan wajah ("Use the <Nama> reference image only for her face shape and body ...").
- Isi prompt lembar karakter: "Character reference sheet of <Nama tokoh>.", deskripsi tokoh baku (persis), tampak depan, samping, dan belakang seluruh badan dalam sikap santai, satu potret wajah tiga perempat, satu panel detail motif kain dan perhiasan, latar polos terang, "Full-bleed detailed vector art illustration filling the whole canvas edge to edge, clean crisp outlines, flat colors with subtle shading", "faithful to <tradisi dan pakem rupa> ..." dengan rincian dari riset, kalimat "Avoid ..." (unsur menyimpang, teks, label, watermark), satu baris kosong, lalu dua baris Aturan tetap 1.
- Urutan isi setiap prompt adegan:
  1. "Same character as the <Nama tokoh> reference image." untuk setiap tokoh berlembar yang tampil, dan "Same object as the <Nama> reference image." atau "Same building as the <Nama> reference image." untuk lembar rujukan; untuk tokoh yang tampil sekali, deskripsi tokoh bakunya.
  2. Bidikan dan sudut kamera, tempat dan bagian ruangnya, waktu hari, cuaca, dan suasana.
  3. Komposisi berlapis: isi latar depan, tengah, dan belakang.
  4. Untuk setiap tokoh: aksi pada satu momen, ekspresi rinci (alis, mata, mulut, rahang), bahasa tubuh, dan arah pandang.
  5. Kejadian gaib, digambarkan konkret sebagai bagian adegan.
  6. Figuran: jumlah, peran, keragaman, reaksi, dan kalimat pembedanya.
  7. Cahaya: sumber, arah, dan warna, plus unsur yang bergerak.
  8. "Full-bleed detailed vector art illustration filling the whole canvas edge to edge, clean crisp outlines, flat colors with subtle shading".
  9. Palet dan cahaya adegan itu, diturunkan dari palet babak: sebut hanya waktu, cuaca, dan sumber cahaya yang memang ada di adegan itu. Jangan menyalin kalimat palet babak yang memuat beberapa suasana ke setiap adegannya, karena Gemini akan menggabungkan semuanya.
  10. "faithful to <tradisi dan pakem rupa> ..." dengan rincian pakaian dan arsitektur dari riset.
  11. Kalimat "Avoid ...": isi kolom Hindari, unsur berstatus Dihindari, dan yang relevan dari 2B.1, ditambah "extra or malformed hands and fingers, white border, frame or margin around the image, text, watermarks". Kalimat ini hanya memuat unsur yang memang berisiko muncul di adegan itu; daftar panjang yang sama di setiap prompt justru bisa memancing generator menggambarnya.
  12. Satu baris kosong, lalu dua baris Aturan tetap 1.
- Setiap unsur di kolom `Bidikan dan visual` adegan itu harus muncul di prompt. Panjang prompt adegan ± 120 sampai 220 kata di luar baris penutup.
- Cara pakai untuk Rafi: buat lembar karakter dulu (simpan dengan nama tokohnya), lalu unggah lembar tokoh yang tampil di setiap adegan. Kerjakan satu babak per percakapan Gemini bila tokohnya banyak, dan minta ubah ke 9:16 bila hasilnya tidak vertikal. Bila ada yang meleset, minta Gemini memperbaiki bagian itu saja.
- Perbarui baris `Jumlah ilustrasi` (adegan + lembar baru; lembar yang dipakai ulang dari video lain disebut terpisah).

Contoh prompt adegan:

```
Same character as the Sangkuriang reference image.
Medium-wide shot from a low angle, a half-built earthen dam on a mountain river before dawn. Sangkuriang drives a heavy wooden stake into the mud with both arms, weight thrown forward, jaw clenched, eyes fixed on the darkening water. Around him, shadowy spirit workers with faint ember-like eyes haul logs through the mist, their bodies dissolving into smoke at the edges. Torch flames lean in the wind and wet earth sprays from his feet.
Full-bleed detailed vector art illustration filling the whole canvas edge to edge, clean crisp outlines, flat colors with subtle shading, warm earthy palette of ochre, deep brown and torch gold with deep shadows, faithful to Sundanese folklore with simple woven cloth and a plain headcloth.
Avoid characters looking at the camera, stiff symmetrical poses, generic fantasy armor, parang batik pattern, extra or malformed hands and fingers, white border, frame or margin around the image, text, watermarks.

Style: detailed vector art
Aspect ratio: 9:16
```

Contoh prompt adegan kelir:

```
Medium-wide shot at eye level of a glowing white cloth screen in a dark village pavilion at night. On the screen, traditional Javanese leather shadow puppet silhouettes (wayang kulit): a tall long-nosed servant figure wearing an oversized crown sits high on a throne at the center, while a row of slender noble figures bows low before him, their shadows stretching unevenly across the cloth. A warm oil lamp hangs behind the screen, its flame leaning so the shadows tremble at the edges. Foreground: the dark carved wooden edge of the screen frame; middle ground: the lit cloth and the silhouettes; background: deep brown darkness with a thin curl of lamp smoke.
Full-bleed detailed vector art illustration filling the whole canvas edge to edge, clean crisp outlines, flat colors with subtle shading, warm palette of lamp gold, amber and deep brown shadow, faithful to Javanese wayang kulit performance tradition.
Avoid colored puppet faces, human actors, parang batik pattern, white border, frame or margin around the image, text, watermarks.

Style: detailed vector art
Aspect ratio: 9:16
```

Isi contoh ini tetap harus diriset ulang untuk setiap video; jangan disalin sebagai pakem.

### 2B.2a Gerak klip video (opsional)

Sebagian adegan boleh dijadikan klip video pendek dari ilustrasinya sendiri (image-to-video: Google Flow, Frames to Video, ilustrasi adegan sebagai frame awal). Wajah, busana, dan latar sudah terkunci di frame awal, jadi konsistensi tetap terjaga; prompt hanya menambah gerak.

- Pilih paling banyak 4 adegan per video, hanya bila gerak menambah sesuatu: adegan 1 (hook), puncak atau kejutan, dan satu momen suasana. Adegan dengan banyak tokoh, tokoh yang harus berjalan jauh atau menoleh penuh, gerak tangan rumit, teks di gambar, atau peta animasi tetap gambar.
- Tulis tepat di bawah blok prompt adegan itu: baris `**Gerak klip adegan <n>:** <alasan singkat dalam Bahasa Indonesia>. Durasi: adegan ±<d> dtk, klip <k> dtk<; frame terakhir ditahan ±<h> dtk>.` diikuti satu blok kode prompt gerak. Cara menghitung durasinya ada di butir **Estimasi durasi klip** di bawah.
- Prompt gerak dalam bahasa Inggris, 2 sampai 4 kalimat, dan hanya menjelaskan gerak, bukan isi gambar (menjelaskan ulang isi gambar membuat generator menggambar ulang dan detail bergeser). Urutannya:
  1. Gerak unsur kecil: api, asap, kabut, kain, rambut, air, daun, hujan, debu, kedip mata, napas, bibir yang bergerak pelan.
  2. Gerak tokoh yang kecil dan sesuai naskah (menunduk, mengangkat tangan sedikit, menoleh sedikit).
  3. Kamera: satu gerak pelan (very slow push-in, slight pan, static). Ken Burns di Remotion tetap berjalan di atas klip, jadi kamera di klip jangan cepat.
  4. Waktu: satu kalimat yang menyebut panjang klip dan iramanya sesuai **Estimasi durasi klip**, misalnya "An 8-second clip: slow, continuous motion, with the key movement in the first 2 to 3 seconds." Momen kunci tetap di 2 sampai 3 detik pertama, karena hanya sepanjang adegan yang terlihat.
  5. Kalimat penjaga, persis: "Keep the illustration style, faces, clothing, colors and composition unchanged. No new people or objects, no text, no watermarks or logos, no morphing."
- Prompt gerak tidak memakai baris penutup Gemini (Aturan tetap 1 hanya untuk prompt ilustrasi).
- **Estimasi durasi klip** (sejak 4 Desember 2026):
  - Durasi adegan = rentang kolom Waktu adegan itu, yang sudah memuat jeda. Di adegan 1 tambahkan 2,5 dtk, karena klip terus berjalan di bawah kartu judul (bila klipnya kurang panjang, pov-produksi merenggangkannya sedikit, bukan menahan frame terakhir). Di adegan terakhir tambahkan 3,5 dtk, karena klip berlanjut di bawah kartu penutup. Angka ini perkiraan; durasi akhir mengikuti rekaman narasi.
  - Panjang klip: Frames to Video di Flow menawarkan beberapa pilihan panjang (saat ditulis 4, 6, dan 8 dtk; cek di aplikasi karena bisa berbeda per model). Pilih yang terpendek tetapi tidak lebih pendek dari durasi adegan. Bila adegan lebih dari 8 dtk, pilih 8 dtk: pov-produksi menahan frame terakhir selama sisa adegan sementara Ken Burns tetap berjalan. Tulis lamanya frame ditahan (durasi adegan dikurangi panjang klip).
  - Bila frame ditahan lebih dari ±4 dtk, buat gerak yang pelan dan merata sepanjang klip dan hindari gerak yang berhenti mendadak di akhir, supaya peralihan ke frame diam tidak terasa. Extend di Flow boleh dipakai bila tersedia di paket Rafi.
  - Panjang klip yang sama ditulis di kalimat Waktu prompt dan di baris `Gerak klip`.
- **Tanpa watermark.** Klip yang dipakai tidak boleh memuat watermark, logo, atau tulisan apa pun, termasuk tanda generator di pojok. Kalimat penjaga sudah melarangnya, tetapi watermark yang dipasang aplikasi (misalnya Veo di paket tertentu) tidak bisa dicegah lewat prompt: buat klip di paket atau alat yang tidak memasang watermark terlihat. Bila tetap ada, klip itu tidak dipakai dan adegannya tetap gambar (pov-produksi memeriksanya sebelum render).
- Cara pakai untuk Rafi: buat ilustrasi adegan dulu sampai disetujui, unggah sebagai frame awal di Flow, tempel prompt gerak, lalu pilih hasil yang wajah dan busananya tidak berubah. Klip yang wajahnya bergeser ditolak walaupun geraknya bagus; adegan itu tetap gambar.

Contoh:

```
The oil lamp flame flickers and leans in a faint draft, thin smoke curling upward; the old woman's lips move in a silent prayer and her sleeve stirs slightly. Very slow camera push-in toward her face.
An 8-second clip: slow, continuous motion, with the key movement in the first 2 to 3 seconds.
Keep the illustration style, faces, clothing, colors and composition unchanged. No new people or objects, no text, no watermarks or logos, no morphing.
```

### 2B.3 Suara narator dan musik

**Suara narator (ElevenLabs)**

- `### Suara narator` berisi `**Model:** Eleven v3`, `**Voice:**` (pilihan Rafi; `-` bila belum dipilih), dan `**Stability:**` (default mengikuti gaya tutur di 1.4; kisah Dihormati atau Disucikan selalu `Natural`; `Robust` kurang menanggapi tag).
- Sarankan voice sesuai gaya tutur (1.4). Untuk seri, voice sama di semua video. Ingatkan bahwa pilihan voice paling menentukan: tag tidak bisa memaksa voice yang lembut untuk berteriak.
- Arahan per babak dalam satu baris, termasuk cara membedakan ucapan tokoh lewat tempo dan emosi, misalnya "Babak 3: ucapan Petruk lebih cepat dan ringan, lalu narator kembali pelan".

**Narasi lengkap (ElevenLabs)**

`### Narasi lengkap (ElevenLabs)`: seluruh narasi dengan tag, satu babak sekali generate.

- Tiap babak: baris `**Babak <n>: <nama>**`, lalu satu blok kode.
- Di dalam blok: satu paragraf per adegan, urut, dipisah satu baris kosong, format `[emotion] kalimat.`, setiap paragraf diakhiri `...` (tidak ditambah bila sudah berakhir elipsis).
- Isinya disalin dari kolom Narasi, identik. Ubah di kolom Narasi dulu bila ada perubahan tag.
- Tulis `Karakter: <n>` di bawah setiap blok (dihitung skrip).

**Musik (Suno)**

- Jumlah cue mengikuti durasi: 1:00 sampai 1:30 memakai 1 sampai 2 cue; 2:00 sampai 3:00 memakai 2 sampai 3 cue. Batas cue selalu di batas babak, idealnya di titik balik dan sesudah puncak.
- Tabel cue: Cue | Babak | Durasi target | Suasana (format kontrak). **Durasi target** = jumlah durasi babak dalam rentang cue ditambah ± 5 detik untuk crossfade, dibulatkan ke atas ke kelipatan 5 detik, ditulis `m:ss`. Hitung dengan skrip.
- Karakter musik mengikuti gaya tutur (1.4).
- Isi kolom Style of Music: genre dan instrumen dari tradisi pemilik cerita (misalnya gamelan Jawa, kecapi suling, gong dan rebab), suasana, perkembangan ("starts sparse ... builds ... fades ..."), durasi target dalam detik dan `m:ss` yang sama dengan tabel, BPM, "no vocals". Pengaturan: Custom, Instrumental, Exclude Styles untuk instrumen yang tidak diinginkan. Jangan meniru gending atau musik ritual tertentu, terutama pada cerita berstatus Disucikan.
- Suno belum tentu menepati durasi. Cue terlalu pendek di-Extend (pov-produksi juga mengulang cue); terlalu panjang dipotong atau dipudarkan.
- Tips: 2 sampai 4 variasi per cue, crossfade 1 sampai 2 detik, cek lisensi paket Suno sebelum monetisasi.

### 2B.4 Efek suara

- Claude tidak bisa membuat SFX organik yang akurat; katakan terus terang bila ditanya.
- Tabel: # | Adegan | Bunyi | Kata kunci pustaka | Prompt generator AI (format kontrak). Pustaka: CapCut, Pixabay, YouTube Audio Library, Freesound CC0; generator: misalnya ElevenLabs Sound Effects. Di repo ulik-silam, periksa `pustaka/sfx/` dulu (misalnya `keprak-dalang`).
- SFX menguatkan suasana dan tidak menenggelamkan narasi. Untuk gaya Dalang, satu motif bunyi (keprak, ketukan cempala, atau satu gong) boleh menandai pergantian babak, paling banyak 3 kali per video. Untuk nada horor, utamakan hening mendadak dan bunyi alam yang berhenti; hindari jumpscare keras.
- Tandai bunyi yang sulit dan beri cadangan.
- Isi baris `**Adegan hening:**` sesuai penanda Momen hening di naskah.

### 2B.5 Kartu Ulikan

Tampil 3,5 detik langsung setelah adegan terakhir dan menjadi tempat video melangkah keluar dari cerita.

- Isi **satu** temuan atau satu pertanyaan, maksimal ±15 kata dan idealnya 10 sampai 12 kata (hitung dengan skrip), dalam Bahasa Indonesia.
- Pilihan isi terbaik: perbedaan versi yang mengejutkan, asal-usul lakon atau kisahnya, jejak cerita di tempat atau tradisi hari ini, atau apa yang coba dijelaskan kisah itu. Jangan mengulang narasi.
- Temuan wajib terverifikasi dan dicatat di `### Verifikasi sumber` dengan adegan "(kartu Ulikan)". Kartu tidak membantah keyakinan orang dan tidak menyatakan kisahnya sebagai fakta sejarah.
- `Sumber` selalu memuat asal cerita, juga untuk pertanyaan, misalnya `Legenda Sunda; versi: <sumber singkat>` atau `Lakon carangan Jawa; versi: <sumber atau dalang>`.
- Seri bersambung yang bukan part terakhir boleh memakai pertanyaan pengantar part berikutnya yang jujur.
- Tawarkan 2 pilihan saat menyerahkan 2B (satu temuan, satu pertanyaan); yang terkuat ditulis di dokumen.

Format (sesuai kontrak):

```
## Kartu Ulikan

**Teks:** <satu temuan atau pertanyaan>

**Sumber:** <asal cerita>; versi: <sumber singkat>
```

### 2B.6 Judul, caption, dan hashtag

Satu subjudul per platform (`### TikTok`, `### YouTube Shorts`, atau lainnya di brief), dalam Bahasa Indonesia.

**Prinsip umum**

- Judul dan caption hanya menjanjikan apa yang ada di video. Tidak ada klaim "kisah nyata", "versi asli", atau "rahasia yang disembunyikan" tanpa dasar.
- Kejadian cerita ditulis sebagai cerita ("dalam lakon ini", "menurut <versi>"), bukan catatan sejarah.
- Setiap klaim di judul dan caption sudah ada di `### Verifikasi sumber`; klaim baru dicatat dengan adegan "(caption)".
- Tidak memuat isi kolom Hindari atau kata yang mengejek kepercayaan, tokoh, dan kelompok.

**Judul**

- Judul bergaya cerita, tanpa kata "POV": menyebut tokohnya dan satu ironi atau pertaruhan, misalnya "Ketika Petruk Menjadi Raja". Untuk seri bersambung, tambahkan "(Part n)" di akhir; seri lepas tidak memakai nomor.
- YouTube Shorts memakai judul terpisah: batas 100 karakter; usahakan ±60 karakter atau kurang. Hitung dengan skrip.
- TikTok tidak memakai baris judul terpisah; baris pembuka caption mengambil fungsi judul.
- Tawarkan 3 pilihan judul saat menyerahkan 2B; yang terkuat dipakai, sisanya ditulis sebagai alternatif.

**Caption** (urutan isi)

1. **Baris pembuka** ±80 sampai 100 karakter atau kurang: hook atau pertanyaan, tidak mengulang judul kata per kata.
2. **Konteks** 1 sampai 3 kalimat: kisah apa, dari tradisi mana, plus satu temuan terverifikasi.
3. **Ajakan komentar:** satu pertanyaan sesuai kolom Akhir, atau ajakan berbagi versi yang dikenal penonton di daerahnya.
4. **Penanda asal**, wajib di semua video: "Diceritakan ulang dari <jenis dan tradisi>, mengikuti <versi acuan>." Bila ada dialog atau adegan berstatus Sisipan, tambahkan "Sebagian dialog adalah tafsir Ulik Silam." Untuk seri bersambung, tambahkan "Part n dari N."
5. **Hashtag** di baris terakhir.

Panjang total ±300 sampai 600 karakter.

**Hashtag**

- 3 sampai 5 per platform, tanpa spasi: 1 tag merek (`#UlikSilam`, CamelCase), 1 tag genre (`#legenda`, `#mitologi`, `#ceritarakyat`, atau `#wayang`), 1 sampai 2 tag topik spesifik (tokoh atau lakon). Tag selain merek huruf kecil.
- Tidak memakai `#pov` atau `#sejarah` (kecuali `Lapisan` memuat `Sejarah`). Hindari `#fyp`, `#foryou`, `#viral`, tag yang tidak relevan, dan tag bernada SARA atau kekerasan.
- YouTube: hashtag di akhir caption; hingga tiga tampil di dekat judul, jadi yang terpenting di depan.

**Format di dokumen** (sesuai kontrak)

````
### YouTube Shorts

**Judul:** Ketika Petruk Menjadi Raja

Alternatif judul: ... / ...

```
<caption lengkap dengan hashtag di baris terakhir>
```

### TikTok

```
<caption lengkap dengan hashtag di baris terakhir>
```
````

### 2B.7 Pemeriksaan dan titik berhenti

- [ ] Naskah tidak berubah sejak disetujui di 2A, atau setiap perubahan sudah disetujui dan diperiksa ulang dengan 2A.5.
- [ ] Setiap adegan punya visual, narasi, dan prompt Gemini; jumlahnya sama di semua bagian.
- [ ] Setiap prompt (termasuk lembar karakter) diakhiri "Style: detailed vector art" dan "Aspect ratio: 9:16".
- [ ] Setiap tokoh yang wajahnya tampil di 2 adegan atau lebih, dan setiap benda atau bangunan kunci yang tampil di 2 adegan atau lebih, punya lembar berlabel benar; semua rujukan nama cocok; tokoh yang tampil sekali punya deskripsi baku lengkap di promptnya.
- [ ] Pakem rupa satu dan konsisten; `### Catatan akurasi visual` terisi; motif parang dan unsur menyimpang tidak muncul serta masuk "Avoid ..." bila relevan.
- [ ] Tokoh wayang digambar sebagai manusia yang bermartabat, dan prompt adegan kelir tidak merujuk lembar karakter manusia.
- [ ] Penggambaran mematuhi `### Cek kesakralan`; prompt bernada horor tidak memuat darah atau luka.
- [ ] Untuk seri: lembar, deskripsi baku, pakem rupa, voice, dan bingkai kelir sama dengan video sebelumnya.
- [ ] Setiap prompt adegan memuat semua unsur kolom `Bidikan dan visual`, komposisi berlapis, dan cahaya; panjangnya ± 120 sampai 220 kata (dihitung skrip); tidak ada kalimat tata letak zona.
- [ ] Deskripsi tokoh baku disalin persis ke prompt lembar karakternya (dicocokkan dengan skrip).
- [ ] Setiap tokoh di prompt punya gerak, ekspresi, dan arah pandang; tatapan ke kamera hanya di adegan yang menyengajanya; prompt berfiguran punya kalimat pembeda.
- [ ] Prompt yang memuat anak atau bayi mengikuti aturan **Anak di prompt**.
- [ ] Tokoh yang penampilannya berubah besar (penyamaran, naik takhta, dikutuk) punya lembar terpisah; palet dan latar setiap prompt hanya menyebut suasana adegan itu.
- [ ] Lembar tokoh nyata (bila ada) punya baris `Foto rujukan:` sesuai 2B.1.
- [ ] Jumlah cue sesuai durasi; setiap blok Style of Music memuat durasi target yang sama dengan tabel cue; batas cue di batas babak.
- [ ] `### Narasi lengkap (ElevenLabs)` ada, satu blok per babak, identik dengan kolom Narasi (dicocokkan dengan skrip setelah `...` penutup paragraf diabaikan), jumlah karakter tercatat.
- [ ] `### Suara narator` memuat Model, Voice, Stability, dan arahan per babak; tag suara tidak ada di teks layar, kartu Ulikan, judul, caption, atau baris narasi di bagian prompt.
- [ ] Judul YouTube ≤ 100 karakter tanpa "POV"; baris pembuka caption ≤ ±100 karakter; 3 sampai 5 hashtag tanpa `#pov`; penanda asal ada di setiap caption.
- [ ] Kartu Ulikan terisi (Teks ≤ ±15 kata; Sumber memuat asal cerita); klaimnya terverifikasi.
- [ ] `Lapisan` memuat `Mitos` atau `Legenda`; `Latar` tanpa tahun; isi kolom Hindari tidak muncul di mana pun.
- [ ] Dokumen lolos daftar periksa Kontrak KONSEP.md v1.5.

Serahkan dengan satu baris ringkasan, 3 pilihan judul, 2 pilihan isi kartu Ulikan, sebutkan cadangan alat yang dipakai (bila ada), lalu tanyakan apakah Rafi menyetujui konsep atau mengubah bagian tertentu. **Berhenti dan tunggu.**

### 2B.8 Serah terima ke pov-produksi

Setelah Rafi menyetujui konsep:

1. Isi baris `Versi` dengan `v1, <tanggal>`.
2. Ekspor dokumen ke `KONSEP.md` dan kirim sebagai file; di repo ulik-silam, simpan di `proyek/<slug>/KONSEP.md`.
3. Untuk seri: perbarui status video ini di `SERI.md`.
4. Sampaikan dalam dua kalimat: produksi dilanjutkan dengan skill pov-produksi, paling nyaman di Claude Code di laptop Rafi, dengan prompt pembuka seperti "Kerjakan produksi video dari KONSEP.md ini dengan skill pov-produksi. Ini video format narasi: semua bidikan B, tanpa posisi kamu."
5. Jangan membangun proyek Remotion atau paket bahan di skill ini.

Perubahan apa pun setelah titik ini dikerjakan lewat Tahap R.

## Tahap R: Revisi konsep yang sudah disetujui

Hasil tahap ini: `KONSEP.md` versi baru yang lolos kontrak, plus daftar aset yang harus dibuat ulang bila produksi sudah berjalan.

### R.1 Kenali jalur masuk

| Jalur | Ciri | Yang dilakukan |
| --- | --- | --- |
| Revisi di sesi yang sama | Konsep sudah disetujui di percakapan ini | Pakai dokumen yang ada |
| Konsep dari sesi lain | Rafi melampirkan `KONSEP.md` atau memberi link | Baca dengan alat dokumen atau Read |
| Laporan pov-produksi | Rafi meneruskan masalah dari validasi, rekaman, durasi, atau ilustrasi | Baca konsep terbaru, perlakukan laporan sebagai daftar perubahan |
| Pemutakhiran kontrak | Kontrak di pov-produksi sudah naik versi | Sesuaikan bagian yang baru tanpa mengubah isi yang disetujui |

Jika konsepnya tidak ada di percakapan, minta Rafi melampirkannya (satu pertanyaan). Jika ada dua versi berbeda, tanyakan mana yang terbaru.

### R.2 Baca dan validasi

- Jalankan daftar periksa kontrak (dengan skrip bila shell tersedia).
- Catat versi dari baris `Versi`; jika tidak ada, anggap `v1`.

### R.3 Tentukan status produksi

Jika belum jelas, tanyakan sekali: "Produksinya sudah sampai mana: belum mulai, paket bahan sudah dibuat, atau aset (narasi/ilustrasi) sudah sebagian dibuat?" Laporan dari pov-produksi berarti produksi sudah berjalan.

### R.4 Petakan dampak

| Jenis perubahan | Bagian yang ikut diperbarui | Aset yang dibuat ulang bila sudah ada |
| --- | --- | --- |
| Narasi, dialog, atau tag satu adegan | Naskah (Narasi, Waktu), paragrafnya di `### Narasi lengkap (ElevenLabs)` dan jumlah karakter babak, baris `Narasi adegan <n>` di prompt, hitungan kata dan durasi, Peta versi atau Verifikasi sumber bila isinya berubah | Rekaman babak itu, atau rekaman adegan itu saja |
| Arahan suara | `### Suara narator` | Rekaman babak yang terdampak |
| Gaya tutur | Hook, narasi, dialog, susunan babak, tag, tempo dan hitungan kata, `### Suara narator`, musik, bingkai kelir, penutup; untuk seri, semua video. Bila naskah sudah direkam, tawarkan sebagai konsep versi baru | Semua rekaman narasi dan cue musik; ilustrasi kelir, dan ilustrasi lain hanya bila susunan adegan berubah |
| Visual satu adegan | Kolom visual, prompt adegan, catatan akurasi visual | Ilustrasi adegan itu |
| Tambah, hapus, gabung, atau pindah adegan | Penomoran ulang di naskah, prompt, narasi lengkap, SFX, Adegan hening, cue musik, Waktu, `Jumlah ilustrasi`, struktur, Peta versi | Pemetaan nomor; rekaman dan ilustrasi adegan baru |
| Ubah durasi | Hitungan kata dan adegan (2A.2), jumlah cue, Waktu | Tergantung adegan yang berubah |
| Penampilan tokoh, benda, atau pakem rupa | Deskripsi baku, pembeda antartokoh, catatan akurasi visual, lembar, semua prompt yang memuatnya; untuk seri, video lain yang memakai lembar itu | Lembar dan ilustrasi yang memuatnya |
| Unsur versi, tafsir, atau sisipan | Peta versi, lalu narasi, teks layar, prompt, kartu Ulikan, dan caption yang memakainya | Rekaman dan ilustrasi adegan yang terdampak |
| Tingkat kesakralan | `### Cek kesakralan`, lalu semua adegan, dialog, dan prompt yang melanggar pagar baru | Rekaman dan ilustrasi adegan yang terdampak |
| Peta seri | `SERI.md` dan `### Peta seri`; untuk bersambung juga penanda part, judul, caption, akhir part, dan rekap part berikutnya | Rekaman adegan pembuka dan penutup yang terdampak |
| Suasana atau batas babak | Tabel palet, cue musik | Cue musik terkait |
| Judul, caption, atau hashtag | Bagian itu saja, plus pemeriksaan caption (2B.7) | - |
| Kartu Ulikan | Bagian itu, plus verifikasi isi barunya | - (dirender dari data) |
| Teks layar | Kolom Teks layar | - (dirender dari data) |

Kasus khusus dari pov-produksi:

- **Narasi berbeda dari rekaman:** bila rekamannya lebih baik dipertahankan, narasi di konsep disamakan dengan rekaman, tetapi periksa isinya terhadap Peta versi dan pagar; bila tidak, usulkan generate ulang adegan itu.
- **Durasi lewat batas:** usulkan kalimat atau adegan yang dipangkas, dimulai dari yang bukan momen wajib, bukan hook, dan bukan puncak. Rafi yang memilih.
- **Ilustrasi tidak bisa dibuat Gemini:** usulkan bidikan pengganti (dari belakang, siluet, benda simbolis, lanskap) tanpa mengubah narasi. Bila adegannya memuat anak, periksa dulu aturan **Anak di prompt** (bagian Figuran); penyebab paling sering adalah usia anak yang digabung dengan paksaan atau orang dewasa yang mengancam. Periksa juga adegan lain yang memuat anak dan usulkan perbaikannya sekaligus, sebelum Rafi mencobanya.
- **Nama terbaca salah oleh ElevenLabs:** tulis nama itu sesuai cara bacanya di narasi dan catat ejaan aslinya di `**Ejaan di subtitle:**` (2A.2a). Rafi cukup merekam ulang kalimat yang memuat nama itu; pov-produksi menyambungnya ke rekaman lama.

**Bukan revisi lagi:** jika versi acuan, sudut cerita, atau kisahnya berubah, atau lebih dari separuh adegan ditulis ulang, sampaikan bahwa ini lebih tepat dikerjakan sebagai konsep baru dari Tahap 1, dan tanyakan pilihan Rafi. Mengubah konsep POV menjadi narasi (atau sebaliknya) juga konsep baru: riset, Peta versi, dan lembar karakternya boleh dipakai ulang, tetapi naskah dan bidikannya ditulis ulang.

### R.5 Sampaikan rencana bila dampaknya ke produksi

- Produksi belum mulai dan perubahannya kecil: langsung kerjakan.
- Produksi sudah berjalan, atau perubahan memicu penomoran ulang, rekam ulang, atau ilustrasi ulang: tulis rencana singkat di chat (perubahan, bagian yang ikut berubah, aset yang harus dibuat ulang) dan tunggu Rafi setuju.
- Saat produksi sudah berjalan, utamakan mengubah isi adegan yang ada daripada menambah atau menghapus adegan.

### R.6 Kerjakan

- Ubah hanya bagian yang terdampak.
- Naikkan baris `Versi` menjadi `v<n+1>, <tanggal>`.
- Tambahkan satu baris ke `### Riwayat revisi` di `## Alur produksi dan checklist` (buat bila belum ada): `| Versi | Tanggal | Perubahan | Dampak ke produksi |`.
- Bila nomor adegan berubah, tulis atau ganti `### Pemetaan nomor adegan` (`| Lama | Baru |`, `-` untuk adegan yang dihapus atau baru). Bila nomor tidak berubah, hapus tabel lama.

### R.7 Pemeriksaan dan titik berhenti

- [ ] Daftar periksa Kontrak KONSEP.md v1.5 dijalankan ulang untuk seluruh dokumen.
- [ ] Butir 2A.5 untuk adegan yang narasinya berubah; butir 2B.7 untuk prompt, audio, kartu Ulikan, dan caption yang berubah.
- [ ] Unsur cerita dan klaim baru sudah masuk Peta versi atau Verifikasi sumber; unsur visual baru tercatat di `### Catatan akurasi visual`.
- [ ] Jumlah kata dan perkiraan durasi masih sesuai 2A.2.
- [ ] Untuk seri: `SERI.md` dan video lain yang terdampak sudah dicatat.
- [ ] Baris `Versi` naik dan Riwayat revisi terisi; pemetaan nomor ada bila ada penomoran ulang.

Serahkan:

1. `KONSEP.md` hasil ekspor ulang sebagai file.
2. Ringkasan perubahan: versi baru, adegan yang berubah, aset yang harus dibuat ulang, dan tabel pemetaan nomor bila ada.
3. Bila produksi sudah berjalan, prompt lanjutan: "KONSEP.md diperbarui ke v<n>. Perbarui proyek dari KONSEP.md ini dengan skill pov-produksi (Tahap 5: Pembaruan konsep)."

**Berhenti dan tunggu.**

## Kontrak KONSEP.md v1.5

Format ini dibaca otomatis oleh skill pov-produksi dan harus identik dengan kontrak di skill itu. Konsep v1 tetap terbaca: bagian dan baris baru di v1.1 sampai v1.5 boleh tidak ada, dan label lama lembar karakter tetap diterima. Sejak 13 Desember 2026 label dan pemisah memakai titik dua, koma, atau titik koma; konsep lama yang masih memakai titik tengah tetap terbaca. Judul bagian `##` ditulis persis seperti di bawah dan berurutan. Bagian bertanda (opsional) boleh tidak ada. Skill ini selalu mengisi `Lapisan`, `Latar`, dan `## Kartu Ulikan`; untuk format narasi, `Posisi "kamu"` diisi `Tidak ada (format narasi, narator pencerita)` dan setiap kolom `Bidikan dan visual` diawali `B.`.

1. `# Konsep Video POV: <topik>`
2. `## Ringkasan konsep` berisi tabel `| Keputusan | Isi |` dengan baris wajib: `Judul`, `Slug` (kebab-case huruf kecil, dipakai sebagai nama folder proyek, misalnya `pov-francois-tack`), `Durasi` (tulis batas dan target, misalnya `3:00 maksimum, target ±2:50`), `Rasio` (misalnya `9:16`), `Platform`, `Posisi "kamu"`, `Jumlah ilustrasi`. Baris opsional: `Versi` berformat `v<n>, <YYYY-MM-DD>` (tidak ada = `v1`); `Lapisan` berisi satu atau dua dari `Sejarah`, `Legenda`, `Mitos`, `Rekaan`, dipisah koma, lapisan utama lebih dulu (misalnya `Sejarah, Legenda`); `Latar` berisi tempat untuk sampul, tanpa tahun (misalnya `Yogyakarta`, atau dengan keterangan era seperti `Batavia, masa VOC`). Baris lain bebas.
3. `## Gaya visual dan konsistensi tokoh` berisi, di antara isi lain:
   - tabel `| Babak | Suasana | Palet | Cahaya |`, satu baris per babak, kolom Babak diawali nomor (`1 Nama babak`);
   - baris `**Penutup prompt:**` diikuti blok kode berisi baris penutup persis yang wajib mengakhiri setiap prompt.
4. `## Struktur alur` (diagram atau tabel; tidak dibaca otomatis).
5. `## Naskah adegan` berisi satu subjudul per babak `### Babak <n>: <nama>` dan di bawahnya tabel dengan kolom persis:
   `| # | Waktu | Bidikan dan visual | Narasi | Teks layar | Suara |`
   - `#` nomor adegan berurutan dari 1, unik di seluruh dokumen.
   - `Waktu` format `m:ss–m:ss` (perkiraan; durasi akhir mengikuti rekaman).
   - `Bidikan dan visual` diawali `A.` (orang pertama) atau `B.` (sorotan tokoh), lalu deskripsi.
   - `Narasi` teks narasi lengkap tanpa tanda kutip pembuka/penutup tambahan; ini sumber kebenaran narasi. Boleh memuat tag suara Eleven v3 dalam kurung siku, huruf kecil, bahasa Inggris (misalnya `[whispers]`), ditaruh tepat sebelum frasa yang dipengaruhinya, dan elipsis `...` untuk jeda. Tag dibuang dari subtitle dan tidak dihitung sebagai kata; elipsis tetap tampil.
   - `Teks layar` teks yang tampil di layar tanpa tanda kutip; beberapa teks berurutan dipisah ` / `; isi `-` bila tidak ada.
   - `Suara` deskripsi suara bebas (untuk manusia; SFX yang dipasang diambil dari tabel Efek suara).
   - Adegan hening ditandai `**Momen hening**` di kolom visual; adegan epilog ditandai `**Epilog**`; adegan peta animasi ditandai `**Peta animasi**` (datanya di bagian 6a, dan tetap punya prompt cadangan di bagian 6).
6. `## Prompt ilustrasi untuk Gemini` berisi:
   - `### Lembar karakter` dengan setiap lembar sebagai baris `**Lembar karakter: <Nama tokoh>**` diikuti satu blok kode prompt; di bawah blok kode lembar tokoh nyata ada baris `Foto rujukan: [<judul>](<url>); <lisensi>; <unsur>` (satu per gambar) atau `Foto rujukan: tidak ada (wajah rekaan)`; nama tokoh unik dan ditulis persis sama di prompt adegan yang merujuknya (label lama `**0A: <Nama tokoh>**` dari kontrak v1 tetap diterima);
   - setiap adegan sebagai baris `**Narasi adegan <n> (<m:ss–m:ss>):** <narasi>` diikuti satu blok kode prompt; subjudul babak di antaranya boleh ada.
   - opsional, tepat setelah blok prompt adegan yang dijadikan klip video: baris `**Gerak klip adegan <n>:** <alasan>` diikuti satu blok kode prompt gerak (bahasa Inggris, tanpa baris penutup); paling banyak 4 adegan, dibaca sebagai `promptGerak` dan tampil di tab Naskah katalog.
   - Setiap blok kode prompt diakhiri baris penutup dari bagian Gaya visual.
6a. `## Peta animasi` (opsional; v1.4, diperluas di v1.5) untuk adegan yang kolom `Bidikan dan visual`-nya memuat `**Peta animasi**`. Satu subjudul per adegan peta, `### Adegan <n>`, berisi:
   - baris `**Bingkai:** <bujur barat>–<bujur timur> BT, <lintang selatan>–<lintang utara> LU` dalam derajat desimal (lintang selatan dan bujur barat ditulis negatif);
   - baris `**Sungai dan garis:** <nama>, <nama>` (sungai, pantai, atau jalan yang digambar; `-` bila tidak ada);
   - baris `**Batas:** <nama batas> (<tahun berlaku>; <sumber>; <gaya>; <status>), ...` (sejak v1.5): gaya `garis` (batas pasti), `arsiran` (wilayah berbentuk tetapi tepinya tidak pasti), atau `pancaran` (kekuasaan yang melemah dari pusat; tambahkan `pusat <bujur>, <lintang>`); status `terverifikasi` atau `perkiraan`; boleh ditambah `pemicu <kata>` bila batas muncul saat disebut. Hanya batas yang sudah ada di masa adegan itu; `-` bila tidak ada batas;
   - baris `**GeoJSON:** <nama-berkas.geojson>, ...` untuk fitur atau batas yang tidak ada di data dasar, disimpan di `public/peta/`; `-` bila tidak perlu;
   - baris opsional `**Jejak sebelumnya:** <nama titik>, <nama titik>, ...` beserta koordinatnya dalam kurung `(bujur, lintang)` (rute dari part sebelumnya, digambar redup);
   - tabel `| Titik | Nama di peta | Bujur | Lintang | Ikon | Pemicu | Status |` (kolom `Ikon` sejak v1.5; tabel v1.4 tanpa kolom itu tetap dibaca): titik berurutan sepanjang rute; `Nama di peta` label yang tampil (tanpa tag; `-` untuk titik belok tanpa label); `Ikon` `umum:<nama>` dari pustaka, `khusus:<slug>`, atau `-`; `Pemicu` kata atau frasa yang tertulis persis di narasi adegan itu dan menandai saat rute tiba di titik itu (`awal` untuk titik pertama, `-` untuk titik belok); `Status` `terverifikasi` atau `perkiraan`;
   - subbagian opsional `**Ikon khusus:**` (sejak v1.5): per ikon, baris `- <slug>: <bangunan | lambang (panji | perisai)>; <deskripsi bentuk singkat>; sumber <sumber bentuk>`, lalu blok kode prompt Gemini dalam bahasa Inggris (satu objek di tengah, tampak depan tiga perempat, latar polos satu warna, tanpa tulisan, tanpa bayangan jatuh) diakhiri `Style: detailed vector art` dan `Aspect ratio: 1:1`. Ikon khusus juga boleh dipakai tanpa titik rute dengan menyebut `pemicu <kata>` dan koordinatnya di baris itu.
   Bila ada titik berstatus `perkiraan`, peta menampilkan catatan kecil "rute perkiraan"; bila ada batas berstatus `perkiraan`, catatan "batas perkiraan".
7. `## Panduan narasi dan audio` berisi:
   - `### Suara narator` berisi baris opsional `**Model:** <model ElevenLabs, misalnya Eleven v3>`, `**Voice:** <nama voice atau ->`, `**Stability:** <Creative, Natural, atau Robust>`, lalu arahan bebas (boleh per babak);
   - `### Narasi lengkap (ElevenLabs)` (opsional; tidak dibaca otomatis, hanya dicocokkan) berisi untuk tiap babak baris `**Babak <n>: <nama>**` diikuti satu blok kode: narasi babak itu dengan tag persis, satu paragraf per adegan, urut, dipisah satu baris kosong, setiap paragraf diakhiri `...` (tidak ditambah bila sudah berakhir elipsis). Isinya harus sama dengan kolom Narasi di naskah; bila berbeda, kolom Narasi yang berlaku;
   - `### Musik (Suno)` dengan tabel `| Cue | Babak | Durasi target | Suasana |`, kolom Cue berformat `<n>: <nama>` dan kolom Babak berformat `<awal>–<akhir>` atau satu angka; lalu untuk tiap cue baris `**Cue <n>**`, satu blok kode Style of Music, dan baris `Exclude Styles: \`...\``;
   - `### Efek suara` dengan tabel `| # | Adegan | Bunyi | Kata kunci pustaka | Prompt generator AI |`, kolom Adegan berisi satu nomor adegan;
   - baris `**Adegan hening:** <n>[, <n>]` (nomor adegan tempat musik diturunkan); tulis `-` bila tidak ada;
   - `### Teks dan subtitle` (bebas; boleh menyebut kata kunci subtitle).
8. `## Kartu Ulikan` (wajib untuk video Ulik Silam; konsep lama tanpa bagian ini tetap terbaca dan isinya diminta saat validasi pov-produksi) berisi baris `**Teks:** <satu fakta atau pertanyaan, maks. ±15 kata>` dan baris `**Sumber:** <sumber, asal cerita, atau penegasan rekaan>` (`-` hanya bila teksnya pertanyaan).
9. `## Judul, caption, dan hashtag` dengan subjudul `### <Platform>`; di bawahnya baris `**Judul:** <judul>` bila platform memakai judul terpisah (misalnya YouTube Shorts; tidak ada = memakai `Judul` dari Ringkasan konsep), baris bebas lain boleh ada (misalnya alternatif judul), lalu caption dalam satu blok kode dengan hashtag di baris terakhir.
10. `## Catatan genre` (opsional; untuk sejarah: verifikasi fakta). Tidak dibaca otomatis, disalin apa adanya.
11. `## Alur produksi dan checklist` (opsional; boleh memuat `### Riwayat revisi` dan `### Pemetaan nomor adegan` berisi tabel `| Lama | Baru |` untuk revisi terakhir yang mengubah nomor adegan; `-` di kolom Baru berarti adegan dihapus, `-` di kolom Lama berarti adegan baru).
12. `## Sumber` (opsional).
13. `## Ide cadangan` (opsional).

Daftar periksa kontrak: semua judul bagian wajib ada; jumlah baris naskah = jumlah prompt adegan = nomor adegan terbesar; setiap tabel memakai kolom persis; Slug terisi; baris Penutup prompt ada dan setiap prompt diakhiri isinya; setiap subjudul platform punya satu blok kode caption; `Lapisan` (bila ada) berisi satu atau dua nilai sah tanpa duplikat; nama tokoh di lembar karakter unik; `## Kartu Ulikan` (bila ada) memuat baris Teks dan Sumber; tag suara `[...]` hanya ada di kolom Narasi dan `### Narasi lengkap (ElevenLabs)` (tidak di Teks layar, kartu Ulikan, judul, atau caption); `### Narasi lengkap (ElevenLabs)` (bila ada) punya satu blok per babak dan isinya sama dengan kolom Narasi; setiap adegan bertanda `**Peta animasi**` punya `### Adegan <n>` di `## Peta animasi` dan sebaliknya, dengan setiap `Pemicu` (selain `awal` dan `-`) tertulis di narasi adegan itu dan setiap ikon `khusus:` punya entri di `**Ikon khusus:**`.
