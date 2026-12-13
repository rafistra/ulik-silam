# Seri Derita Seorang Nyai

## Rencana seri

Disusun dengan skill pov-sejarah sampai tingkat **Tahap 1 (brief)** per Part. Naskah, prompt, audio, kartu Ulikan, dan caption dikerjakan per Part di `KONSEP.md` masing-masing setelah Rafi menyetujui brief.

### Ringkasan

| Keputusan | Isi |
| --- | --- |
| Kanal | Ulik Silam |
| Skill | pov-sejarah (produksi: pov-produksi) |
| Lapisan | `Sejarah` (label taksonomi wajib, tampil di video dan sampul) |
| Latar | Perkebunan gula, Jawa Timur (tanpa tahun; asumsi) |
| Era | Hindia Belanda, akhir abad ke-19 (asumsi) |
| Posisi "kamu" | Tokoh fiktif: perempuan Jawa dari keluarga petani yang menjadi nyai seorang pegawai Belanda di perkebunan gula |
| Benang merah | Seorang nyai mengurus rumah dan melahirkan anak tuannya, tetapi hukum kolonial hanya mencatat sang ayah. Part 1: kertas yang membuat anaknya "milik" ayahnya. Part 2: perpisahan, dan namanya yang tidak tertinggal di catatan mana pun. |
| Jumlah Part | 2 (`gabungan: true` di seri.yaml) |
| Durasi per Part | 3:00 maksimum, target ±2:50, 15 sampai 18 adegan, 5 sampai 6 babak (default skill; asumsi) |
| Platform | TikTok + YouTube Shorts |
| Generator | Gemini (detailed vector art, 9:16), Suno, ElevenLabs Eleven v3, Remotion |
| Sampul | Logo Ulik Silam di sampul (`logoDiSampul: true`); aksen warna tidak dibatasi satu (`aksenTunggal: false`) |
| Nada | Tenang dan getir di awal, sunyi dan reflektif di akhir; tidak menghakimi |

### Kesinambungan antar-Part

- **Tokoh tetap:** posisi "kamu" (nyai, wajah rekaan), Tuan (pegawai Belanda, rekaan), dan bayi/anak. Lembar karakter dibuat di Part 1 dan dipakai ulang di Part 2; nama tokoh ditulis persis sama di kedua KONSEP.md.
- **Lembar terpisah bila penampilan berubah besar:** bila Part 2 melompat bertahun-tahun, buat lembar `Nyai` dan `Nyai Tua` (atau sejenis), serta tokoh anak versi lebih besar bila tampil (ikuti aturan **Anak di prompt** dan **Bayi**).
- **Tangan baku "kamu"** (bidikan A) disusun sekali di Part 1 dan disalin persis ke Part 2, dengan varian berlabel bila pakaian berganti.
- **Benda penghubung:** satu lembar akta/surat (Part 1) yang muncul lagi di Part 2, agar dua video terasa satu kisah.
- **Hook Part 2** merujuk Part 1 dalam satu kalimat agar bisa ditonton terpisah.
- **Palet:** warna tanah hangat, pelita minyak, bayangan dalam; hook dan adegan terakhir redup dengan satu sumber cahaya hangat (menyambung ke kartu Ulikan).
- Cek `pustaka/` di repo untuk busana Jawa akhir abad ke-19, rumah administratur, dan musik yang bisa dipakai ulang sebelum riset baru.

### Brief Part 1: pov-nyai-1-surat-pengakuan

```
Judul: POV: Kamu Seorang Nyai di Hindia Belanda (Part 1)
Posisi "kamu": perempuan Jawa belasan akhir/awal dua puluhan, anak petani, dibawa ke rumah seorang pegawai perkebunan Belanda sebagai nyai; mengurus rumah, lalu melahirkan anak tuannya.
Latar: rumah pegawai di perkebunan gula, Jawa Timur, akhir abad ke-19 (asumsi).
Alur: 1) diserahkan ke rumah Tuan, belajar aturan rumah dan sepatah-dua kata Belanda 2) menjadi pengatur rumah: kunci, dapur, para jongos 3) hamil dan melahirkan; tetangga kampung menyebutmu dengan sebutan merendahkan 4) titik balik: Tuan membawa pulang selembar surat pengakuan anak; kamu tidak bisa membacanya 5) seseorang menjelaskan isinya: anak itu kini sah anak Tuan, dan kamu tidak punya hak atasnya 6) penutup: kamu mendekap anakmu malam itu.
Tokoh pendukung: Tuan (pegawai Belanda, rekaan, dingin tapi tidak kejam secara kartun); seorang mandor/juru tulis pribumi yang membacakan surat (rekaan); ibumu (opsional, satu adegan).
Momen wajib: penandatanganan/penyerahan surat pengakuan; momen hening saat kamu memandangi tanda tangan yang tak bisa kamu baca.
Nada: tenang dan getir, sunyi di akhir.
Akhir: penutup terbuka yang menggantung ke Part 2, misalnya kalimat bahwa kertas itu kelak menentukan siapa yang boleh tinggal.
Hindari: adegan intim atau sensual, kekerasan fisik eksplisit, generalisasi "semua orang Belanda kejam", menyebut Nyai Ontosoroh/Bumi Manusia sebagai fakta sejarah, anak dalam situasi dipaksa atau ketakutan.
Teknis: durasi 3:00 maks (target ±2:50), Gemini, Suno, ElevenLabs v3, Remotion.
```

Asumsi: era, tempat, usia "kamu", dan durasi diisi default karena belum ada dari Rafi.

### Brief Part 2: pov-nyai-2-nama-yang-tak-tercatat

```
Judul: POV: Kamu Seorang Nyai di Hindia Belanda (Part 2)
Posisi "kamu": nyai yang sama, beberapa tahun kemudian.
Latar: rumah yang sama di perkebunan gula, lalu kampung asal, Jawa Timur.
Alur: 1) hook: menggemakan surat dari Part 1 2) anakmu tumbuh, dipanggil dengan nama Belanda; kamu dipanggil "baboe" di depan tamu (perlu dicek apakah sebutan ini tepat) 3) titik balik: Tuan akan menikah dengan perempuan Eropa / pulang ke Belanda (pilih salah satu saat 2A) 4) kamu diminta meninggalkan rumah; anak tetap bersama ayahnya sesuai surat itu 5) momen hening: perpisahan di gerbang 6) epilog: dalam catatan resmi anak itu, kolom ibunya kosong atau tanpa nama.
Tokoh pendukung: Tuan (sama), anak (lebih besar; aturan Anak di prompt), calon istri Eropa (opsional, tanpa lembar bila < 3 adegan).
Momen wajib: perpisahan dengan anak; epilog "nama yang tak tercatat".
Nada: sunyi, reflektif.
Akhir: pertanyaan ke penonton, misalnya apakah mereka pernah menemukan nama nenek moyang perempuan yang hilang dari silsilah.
Hindari: sama dengan Part 1; tidak menuduh tokoh nyata tertentu.
Teknis: sama dengan Part 1.
```

Catatan sudut pandang: epilog (catatan resmi anak) adalah informasi yang tidak bisa diketahui "kamu", jadi adegan itu ditandai `**Epilog**`.

### Fakta kunci yang harus diverifikasi di Tahap 2A

Sesi ini tidak memakai web search, jadi semua baris berstatus **Perlu dicek**. Klaim kunci butuh dua sumber independen.

| Fakta | Part | Status | Calon sumber |
| --- | --- | --- | --- |
| Pergundikan (pernyaian) lazim di kalangan pegawai dan perkebunan Eropa di Hindia Belanda abad ke-19 | 1 | Perlu dicek | Reggie Baay, *Nyai & Pergundikan di Hindia Belanda* (Komunitas Bambu); Ann L. Stoler, *Carnal Knowledge and Imperial Power* |
| Anak dari nyai bisa diakui ayah Eropa lewat akta pengakuan dan berstatus hukum Eropa | 1 | Perlu dicek | Baay; kajian hukum perdata Hindia Belanda (Burgerlijk Wetboek 1848) |
| Setelah pengakuan, nyai tidak punya hak hukum atas anak itu | 1, 2 | Perlu dicek | Baay; Stoler |
| Nyai umumnya tidak bisa membaca huruf Latin/Belanda | 1 | Perlu dicek (jangan digeneralisasi; cukup untuk tokoh rekaan) | Baay |
| Nyai sering disingkirkan saat tuannya menikah dengan perempuan Eropa atau pulang | 2 | Perlu dicek | Baay; Stoler |
| Nama ibu pribumi sering tidak tercantum di akta anak yang diakui | 2 (epilog) | Perlu dicek; bila tidak bersumber, ubah menjadi klaim yang lebih lunak | Baay; arsip catatan sipil (burgerlijke stand) |
| Sebutan yang dipakai untuk nyai di rumah dan di kampung | 1, 2 | Perlu dicek | Baay |
| Busana: kebaya, kain batik pesisir/pedalaman Jawa Timur akhir abad ke-19, tanpa motif parang | 1, 2 (visual) | Perlu dicek di 2B.1 | Koleksi KITLV/Leiden, Tropenmuseum (Wikimedia Commons) |

### Urutan kerja berikutnya

1. Rafi menyetujui atau mengubah dua brief di atas (detail Rafi mengikat).
2. Part 1 Tahap 2A → 2B → serah terima; lembar karakter dan tangan baku dikunci.
3. Part 2 Tahap 2A memakai ulang lembar dan tangan baku dari Part 1.
4. Produksi kedua Part dengan pov-produksi.

## Bagian

- Part 1: pov-nyai-1-surat-pengakuan
- Part 2: pov-nyai-2-nama-yang-tak-tercatat
