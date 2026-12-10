# Rapikan Aset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tab Aset di katalog memindai berkas bernama mentah di folder aset proyek video, menebak slot tiap berkas (aturan, lalu Claude Code bila diminta), dan setelah Rafi memeriksa, mengganti nama semuanya sekaligus, dengan fitur urungkan.

**Architecture:** Dua modul murni:
- `cocok.mjs`: daftar slot dari konsep dan aturan cocok.
- `claude.mjs`: susun prompt dan urai jawaban.

Satu modul berkas, `rapikan.mjs`, mengurus pindai, rencana, terapkan, urungkan, dan abaikan. Fungsi intinya menerima path folder aset, sehingga bisa diuji di folder sementara. Endpoint baru di `plugin.mjs` memakai pola tugas dan `siarkan` yang sudah ada. Tampilan berupa komponen `RapikanAset` di atas tabel Aset yang sudah ada.

**Tech Stack:** Node 24 (ESM, `node --test`), Vite plugin server katalog, React 19, ffmpeg bawaan Remotion (`paket/video/ffmpeg.mjs`), Claude Code CLI 2.1.x (`claude -p`).

**Spec:** `docs/superpowers/specs/2026-12-11-rapikan-aset-design.md` (baca seluruhnya, terutama "Keputusan rinci").

## Global Constraints

- **Tidak ada berkas yang dihapus.** Berkas baku lama dan varian yang tidak dipilih dipindah ke `<folder>/asli/`.
- **Tidak ada penggantian nama tanpa Simpan dari Rafi.** Claude hanya memberi tebakan dan dijalankan dengan `--allowedTools Read,Glob`.
- **Hanya proyek video.** Carousel dan gabungan ditolak dengan pesan "Rapikan belum mendukung jenis proyek ini".
- **Folder arsip lama tidak ditulis.** Proyek yang asetnya hanya di `pov/<slug>/public/` (lewat `arsip_lama`) hanya dibaca. Simpan, urungkan, dan abaikan ditolak di sana.
- **Konsep tidak terbaca:** semua berkas tampil sebagai cek tanpa tujuan, dan Simpan ditolak.
- **Folder yang dipindai** hanya tingkat teratas `ilustrasi/`, `narasi/`, `narasi/dialog/`, `musik/`, dan `sfx/`. Yang diabaikan:
  - `.json` (termasuk `.waktu.json` dan `.words.json`);
  - berkas berawalan `.`;
  - subfolder.
- **Nama baku:**
  - `ilustrasi/adegan-NN.<ext>`, dengan gambar `png|jpg|jpeg|webp` atau klip `mp4|webm|mov|m4v`;
  - `ilustrasi/sampul.<ext>` dan `ilustrasi/lembar-<slugNama(tokoh)>.<ext>`;
  - `narasi/babak-N.<ext>` dan `narasi/adegan-NN.<ext>`;
  - `narasi/dialog/adegan-NN-K.<ext>`;
  - `musik/cue-N-<slugNama(nama cue)>.<ext>`;
  - `sfx/sfx-NN-<slugNama(bunyi)>.<ext>`.

  NN dua digit. Ekstensi asli dipertahankan, dalam huruf kecil.
- **Pola nama baku yang sudah ada tidak berubah.** Pola `asetProyek` di `data.mjs` dan `siapkan.mjs` tetap seperti sekarang; Rapikan menulis nama yang sudah dicari keduanya.
- **Bahasa:** semua teks tampilan dalam Bahasa Indonesia, mengikuti gaya `gaya.css` yang ada, dan pesan commit pendek berbahasa Indonesia tanpa `Co-Authored-By` atau atribusi Claude.
- **Uji:** `npm run uji` di `aplikasi/katalog` (`node --test server/uji/*.test.mjs`).

## Review Focus

1. **Berkas terkunci Windows saat Simpan.** Contohnya audio yang sedang diputar di halaman, sehingga `rename` gagal EPERM di tengah jalan. Pemindahan yang sudah terjadi harus dibalik dan pesan galat menyebut berkasnya. Uji: Task 2, `terapkan membalik pemindahan bila satu gagal`.
2. **Folder berubah antara pindai dan Simpan.** Berkas sumber bisa hilang, atau ada berkas baku baru di tujuan. Rencana harus ditolak utuh dengan pesan "Folder berubah sejak dipindai; pindai ulang". Uji: Task 2, `rencana ditolak bila sumber hilang`.
3. **Nama berkas berspasi, berkurung, beraksen, atau berekstensi kapital.** Contohnya `Gemini_Generated_Image_p0q1 (1).png`, `Becak Bercat Baru (1).mp3`, dan `IMG.PNG`. Semuanya harus terpindai, punya URL media yang benar, dan berganti nama dengan ekstensi huruf kecil. Uji: Task 1 dan Task 2.
4. **Proyek arsip lama** (`arsip_lama`, aset di `pov/`). Pindai boleh jalan, tapi Simpan ditolak dan tidak ada yang tertulis di `pov/`. Uji: Task 3, `simpan ditolak untuk proyek arsip`.
5. **Jawaban Claude tidak berbentuk JSON**, bercampur teks, atau menyebut berkas dan slot yang tidak ada. Jawaban seperti itu harus dibuang dengan pesan, dan tebakan aturan tetap utuh. Uji: Task 4, `uraiJawaban`.

---

### Task 1: Slot dan aturan cocok (murni)

**Files:**
- Create: `aplikasi/katalog/server/cocok.mjs`
- Create: `aplikasi/katalog/server/uji/cocok.test.mjs`
- Modify: `aplikasi/katalog/package.json` (script `"uji": "node --test server/uji/*.test.mjs"`)

**Interfaces:**
- Consumes: bentuk konsep hasil `uraiKonsep` (`paket/urai-konsep`), dengan field berikut:
  - `adegan[]`: `{nomor, babak, visual, narasi, kata, dialog?:[{tokoh,teks}], bunyiKunci?}`;
  - `namaBabak{N:nama}`;
  - `cueMusik[]`: `{nomor, nama, durasiTarget:"m:ss", style}`;
  - `sfx[]`: `{nomor, adegan, bunyi, kataKunci, prompt}`;
  - `lembarKarakter[]`: `{nama}`.

  Juga `slugNama(s)`, diekspor dari `data.mjs` (impor dari sana, jangan disalin).
- Produces:
  - `daftarSlot(k) -> Slot[]`, dengan
    `Slot = { id:string, folder:'ilustrasi'|'narasi'|'narasi/dialog'|'musik'|'sfx', jenis:'adegan'|'sampul'|'lembar'|'babak'|'narasiAdegan'|'dialog'|'cue'|'sfx', label:string, teks:string, durasiPerkiraan:number|null, dasarNama:string, adeganBabak?:number[] }`.
    - `id` bernilai `adegan-07`, `sampul`, `lembar-sumirah`, `babak-3`, `narasi-07`, `dialog-05-2`, `cue-2`, atau `sfx-06`.
    - `dasarNama` adalah nama baku tanpa ekstensi, misalnya `adegan-07` atau `cue-2-becak-bercat-baru`.
    - `adeganBabak` hanya ada di slot `babak`: nomor adegan di babak itu (dipakai Task 2 untuk berkas turunan).
  - `polaBaku(folder) -> RegExp`, untuk mengenali nama yang sudah baku di folder itu.
  - `cocokkan(berkas: Berkas[], slot: Slot[], terisi: Record<slotId, string[]>) -> Usulan[]`, dengan
    - `Berkas = { folder, nama, mtimeMs, durasi:number|null, petunjukTeks:string|null }`;
    - `Usulan = { folder, nama, slot:string|null, keyakinan:'yakin'|'tebakan'|'cek', alasan:string, sumber:'aturan' }`.
  - `JENIS_GAMBAR`, `JENIS_KLIP`, `JENIS_AUDIO` (RegExp ekstensi, tidak peka huruf besar-kecil).

- [ ] **Step 1: Tulis uji `daftarSlot` dengan konsep pov-7-hari yang diurai langsung** (`uraiKonsep(fs.readFileSync('proyek/pov-7-hari/KONSEP.md'))`, path dari akar repo):
  - ada 17 slot adegan, `adegan-09` berlabel "Adegan 9 · …" dengan `teks` berisi visual;
  - `cue-2` punya `dasarNama === 'cue-2-becak-bercat-baru'` dan `durasiPerkiraan === 85`;
  - `sfx-06` punya `dasarNama === 'sfx-06-tangis-bayi-lemah'` dan `teks` memuat `'A baby crying weakly'`;
  - ada slot `lembar-sumirah` dan `sampul`;
  - slot narasi per babak `babak-1..6` dengan `durasiPerkiraan = kata babak / 132.5 * 60` (dibulatkan 1 desimal), dan `babak-4` punya `adeganBabak` yang memuat 9;
  - adegan dengan `bunyiKunci` atau tanpa narasi tidak menghasilkan slot `narasi-NN`.
- [ ] **Step 2: Tulis uji `polaBaku`.**
  - Cocok: `adegan-07.PNG`, `adegan-07.mp4`, `babak-2-a.mp3`, `cue-2-becak-bercat-baru.wav`, `sfx-06-tangis-bayi-lemah.mp3`, `lembar-sumirah.jpg`.
  - Tidak cocok: `Gemini_Generated_Image_k2x8.png`, `Becak Bercat Baru (1).mp3`.
- [ ] **Step 3: Tulis uji `cocokkan`**, satu `it` per aturan, memakai slot dari Step 1. Kasus yang diuji:
  - **Nomor di nama:** `scene 7.png` → `adegan-07` yakin; `vo_07_calm_hari_keempat.mp3` → `narasi-07` yakin.
  - **Urutan pembuatan:** tiga `Gemini_Generated_Image_*.png` dengan mtime naik, dan `terisi` berisi adegan 1–6. Hasilnya `adegan-07`, `-08`, `-09` tebakan dengan alasan "urutan dibuat".
  - **Bentrok urutan:** gambar ber-mtime lebih tua dari gambar yang yakin ke adegan sebelumnya ditandai cek.
  - **Judul lagu:** `Becak Bercat Baru.mp3` → `cue-2` yakin dengan alasan "judul lagu". `Becak Bercat Baru (1).mp3` → `cue-2` juga, sehingga dua usulan menunjuk slot yang sama dan menjadi varian.
  - **Teks prompt SFX:** `A baby crying weakly and briefly in hot midday heat.mp3` → `sfx-06` yakin dengan alasan "teks prompt".
  - **Tanpa petunjuk:** `untitled (3).mp3` di `sfx` → `slot:null`, cek.
  - **Petunjuk teks dari manifest:** narasi dengan `petunjukTeks` = teks narasi adegan 9 → `narasi-09` yakin.
  - **Durasi menyimpang:** narasi babak tebakan dengan durasi < 60% atau > 140% perkiraan ditandai cek dengan alasan "durasi menyimpang".
  - **Nama tokoh:** `sumirah-baru.png` → `lembar-sumirah` yakin.
  - **Slot terisi:** usulan ke slot yang sudah ada di `terisi` ditandai cek dengan alasan "slot sudah terisi".
- [ ] **Step 4: Jalankan `npm run uji` di `aplikasi/katalog`.** Diharapkan: FAIL, karena `cocok.mjs` belum ada.
- [ ] **Step 5: Implementasikan `cocok.mjs`.**
  - **Normalisasi teks:** huruf kecil, buang tag `[...]`, buang tanda baca, lalu pecah jadi token kata dengan panjang ≥ 3.
  - **Kemiripan:** Dice koefisien pada himpunan token.
  - **Ambang yakin:** skor ≥ 0,5 dan selisih ≥ 0,15 dari kandidat kedua.
  - **Urutan prioritas aturan:** petunjuk tegas (nomor, `sampul`/`cover`, nama tokoh, judul atau teks), lalu urutan pembuatan ke slot kurang di folder itu (ilustrasi adegan, narasi, dialog per adegan), lalu durasi terdekat untuk musik.
  - Varian tidak diputuskan di sini; dua usulan boleh menunjuk slot yang sama.
- [ ] **Step 6: Jalankan `npm run uji`.** Diharapkan: PASS.
- [ ] **Step 7: Commit** dengan pesan `feat: aturan cocok untuk rapikan aset`.

### Task 2: Pindai, rencana, terapkan, urungkan, abaikan (berkas)

**Files:**
- Create: `aplikasi/katalog/server/rapikan.mjs`
- Create: `aplikasi/katalog/server/uji/rapikan.test.mjs` (folder sementara lewat `fs.mkdtempSync(os.tmpdir())`)

**Interfaces:**
- Consumes: Task 1 (`daftarSlot`, `polaBaku`, `cocokkan`, `JENIS_*`), dan `ffmpeg(args)` dari `paket/video/ffmpeg.mjs` (mengembalikan `{kode, stderr}`; durasi dibaca dari baris `Duration:`).
- Produces:
  - `pindaiFolder(akarAset: string, slot: Slot[]) -> { berkas: Berkas[], terisi: Record<slotId,string[]>, abaikan: string[] }`.
    - `terisi` berisi path relatif berkas baku yang ada per slot, misalnya `['ilustrasi/adegan-07.jpg']`.
    - `petunjukTeks` diambil dari `manifest.json` di folder yang sama: `assets[].path === nama` → `prompt`.
    - Berkas yang tercatat di `_rapikan/abaikan.json` dan mtime-nya belum berubah dikeluarkan dari `berkas`.
  - `rencanakan(akarAset, slot, keputusan: Keputusan[], terisi) -> Langkah[]`, dengan
    - `Keputusan = { folder, nama, slot:string|null, tindakan:'pakai'|'asli'|'biarkan' }`;
    - `Langkah = { dari:string, ke:string, alasan:'baku'|'lama'|'varian'|'turunan' }`, dengan path relatif ke `akarAset`.
    - Fungsi ini melempar `Error('Folder berubah sejak dipindai; pindai ulang.')` bila ada sumber yang hilang atau tujuan bentrok, dan `Error('Dua berkas dipakai untuk <slot>.')` bila satu slot mendapat lebih dari satu `pakai`.
  - `terapkan(akarAset, langkah, { pindah = fs.renameSync } = {}) -> { log: string }`.
    - Pemindahan berurutan; bila satu gagal, pemindahan yang sudah jadi dibalik, lalu fungsi melempar galat yang menyebut path-nya.
    - Log ditulis ke `_rapikan/<ISO waktu tanpa titik dua>.json` berisi `{waktu, langkah, diurungkan:false}`.
  - `urungkan(akarAset) -> { jumlah:number }`. Membalik log terbaru yang `diurungkan:false`, lalu menandainya `true`. Melempar galat bila berkas tujuan hilang atau mtime-nya berubah sesudah log ditulis.
  - `abaikan(akarAset, berkasRel: string[])`. Menulis `_rapikan/abaikan.json` sebagai `{ [rel]: mtimeMs }`.

- [ ] **Step 1: Tulis uji pindai.**
  - **Isi folder sementara:**
    - `ilustrasi/adegan-01.jpg` (baku);
    - `ilustrasi/Gemini_Generated_Image_k2x8.png`;
    - `ilustrasi/IMG.PNG`;
    - `ilustrasi/lembar/sumirah.png` (subfolder, diabaikan);
    - `narasi/babak-1.waktu.json` (diabaikan);
    - `narasi/vo_02_x.mp3` dengan `narasi/manifest.json`;
    - `musik/Becak Bercat Baru (1).mp3`.
  - **Assert:**
    - `berkas` memuat tepat empat berkas liar;
    - `terisi['adegan-01']` bernilai `['ilustrasi/adegan-01.jpg']`;
    - `petunjukTeks` untuk vo_02 terambil dari manifest.

  Audio uji cukup berupa berkas kosong; `durasi:null` bila ffmpeg gagal membaca.
- [ ] **Step 2: Tulis uji `rencanakan`.**
  - **Pengganti gambar adegan 1:** `pakai` sebuah gambar untuk `adegan-01` menghasilkan dua langkah:
    1. `ilustrasi/adegan-01.jpg` → `ilustrasi/asli/adegan-01-lama-<YYYY-MM-DD>.jpg` (`lama`);
    2. berkas baru → `ilustrasi/adegan-01.png`.

    Klip `adegan-01.mp4` di folder yang sama tidak tersentuh.
  - **Varian:** satu varian `asli` → `ilustrasi/asli/<nama asli>`. Bila bentrok, diberi akhiran ` (2)` dan seterusnya.
  - **Narasi babak diganti:** berkas turunannya ikut pindah ke `asli/` dengan alasan `turunan`. Turunannya adalah `narasi/babak-2.waktu.json`, `narasi/babak-2.words.json`, dan `narasi/potongan/adegan-NN.wav` untuk adegan di babak 2. Daftar adegan per babak diambil dari `slot.adeganBabak`.
  - **Dialog diganti:** `narasi/dialog/waktu.json` ikut pindah dengan alasan `turunan`.
  - **Sumber hilang:** rencana ditolak dengan pesan "Folder berubah sejak dipindai; pindai ulang."
  - **Dua `pakai` ke satu slot:** ditolak.
  - **`biarkan`:** tidak menghasilkan langkah.
- [ ] **Step 3: Tulis uji `terapkan`, `urungkan`, dan `abaikan`.**
  - **Terapkan lalu urungkan:** isi folder kembali persis seperti sebelumnya (daftar path dan isi berkas sama).
  - **Satu pemindahan gagal:** dengan `pindah` palsu yang melempar pada panggilan ke-3, dua pemindahan pertama dibalik dan galatnya menyebut path ke-3.
  - **Tujuan berubah:** `urungkan` sesudah berkas tujuan diubah (mtime baru) melempar galat dan tidak memindah apa pun.
  - **Abaikan:** berkas yang diabaikan tidak muncul di pindai berikutnya, dan muncul lagi sesudah isinya diubah.
- [ ] **Step 4: Jalankan `npm run uji`.** Diharapkan: FAIL.
- [ ] **Step 5: Implementasikan `rapikan.mjs`.**
  - Durasi audio dibaca lewat `ffmpeg(['-hide_banner','-i',f])`, menguraikan `Duration: hh:mm:ss.cc`, dan disimpan sementara per `path+mtime`.
- [ ] **Step 6: Jalankan `npm run uji`.** Diharapkan: PASS, seluruh uji Task 1 dan Task 2.
- [ ] **Step 7: Commit** dengan pesan `feat: pindai dan simpan rapikan aset`.

### Task 3: Endpoint rapikan di katalog

**Files:**
- Modify: `aplikasi/katalog/server/data.mjs` (ekspor `konsep(slug)` dan `sumberBerkas(slug, meta)`; tambah `rapikanProyek(slug)` yang merangkai keduanya)
- Modify: `aplikasi/katalog/server/plugin.mjs` (rute baru)
- Test: `aplikasi/katalog/server/uji/rapikan-proyek.test.mjs`

**Interfaces:**
- Consumes: Task 1 dan Task 2.
- Produces (HTTP, JSON):
  - `GET /api/proyek/:slug/rapikan` → `{ didukung:boolean, pesan?:string, tulis:boolean, konsepTerbaca:boolean, slot:Slot[], berkas:(Berkas & {url:string})[], terisi, usulan:Usulan[], bisaUrungkan:boolean }`.
    - `tulis` bernilai false untuk proyek yang asetnya hanya di arsip `pov/`.
    - `url` menunjuk rute `/media/aset/proyek/<slug>/<folder>/<nama>`, dengan setiap bagian di-`encodeURIComponent`.
  - `POST /api/proyek/:slug/rapikan`, body `{keputusan: Keputusan[]}` → `{ ok:true, jumlah, turunan: {narasi:boolean, dialog:boolean} }`, atau `400 {galat}`.
  - `POST /api/proyek/:slug/rapikan/urungkan` → `{ok:true, jumlah}` atau `400 {galat}`.
  - `POST /api/proyek/:slug/rapikan/abaikan`, body `{berkas: string[]}` → `{ok:true}`.
  - `data.rapikanProyek(slug) -> { akarAset:string|null, tulis:boolean, didukung:boolean, k:object|null, akun:string }`. Untuk carousel dan `format: Gabungan`, `didukung:false` dengan pesan "Rapikan belum mendukung jenis proyek ini".

- [ ] **Step 1: Tulis uji `rapikanProyek`** terhadap proyek nyata, hanya baca:
  - `pov-7-hari` → `didukung:true`, `tulis:true`, `k.adegan.length === 17`;
  - proyek carousel pertama dari `slugProyek()` → `didukung:false`;
  - proyek dengan `arsip_lama` dan tanpa folder di `$ASET_DIR` (cari lewat `bacaYaml`) → `tulis:false`. Uji di-skip bila tidak ada proyek seperti itu.
- [ ] **Step 2: Tulis uji `simpan ditolak untuk proyek arsip`.** Panggil handler simpan yang diekstrak sebagai fungsi `simpanRapikan(slug, keputusan)` di `data.mjs` untuk proyek arsip. Diharapkan melempar "Folder aset proyek ini hanya bisa dibaca", tanpa ada berkas di `pov/` yang berubah.
- [ ] **Step 3: Jalankan `npm run uji`.** Diharapkan: FAIL.
- [ ] **Step 4: Implementasikan.**
  - Fungsi di `data.mjs`: `rapikanProyek`, `pindaiRapikan(slug)` (gabungan respons GET), `simpanRapikan(slug, keputusan)`, `urungkanRapikan(slug)`, `abaikanRapikan(slug, berkas)`.
  - Rute di `plugin.mjs` mengikuti pola `m = p.match(...)` yang ada, ditaruh sebelum rute `/api/proyek/:slug`.
  - `simpanRapikan` memanggil `bersihkanSimpanan()` sesudah terapkan.
  - Jangan pernah menulis `.json` log di luar `akarAset/_rapikan/`.
- [ ] **Step 5: Jalankan `npm run uji`.** Diharapkan: PASS.
- [ ] **Step 6: Periksa manual.** Jalankan `npm run katalog`, lalu buka `curl http://localhost:<port>/api/proyek/pov-7-hari/rapikan` (port dari keluaran Vite). Diharapkan: `didukung:true` dan `berkas` kosong atau hanya berkas yang memang belum baku.
- [ ] **Step 7: Commit** dengan pesan `feat: endpoint rapikan aset di katalog`.

### Task 4: Pemeriksaan oleh Claude Code

**Files:**
- Create: `aplikasi/katalog/server/claude.mjs`
- Create: `aplikasi/katalog/server/uji/claude.test.mjs`
- Create: `aplikasi/katalog/server/uji/claude-palsu.mjs` (skrip node yang mencetak jawaban kaleng sesuai `--output-format json` Claude Code: satu objek `{"type":"result","result":"<teks>"}`)
- Modify: `aplikasi/katalog/server/plugin.mjs` (rute tugas Claude)

**Interfaces:**
- Consumes: `Slot`, `Usulan`, dan `pindaiRapikan` dari Task 1 sampai 3.
- Produces:
  - `susunPrompt({ slug, akarAset, konsepPath, slot, berkas, pembanding }) -> string`.
    - `berkas` adalah daftar path absolut yang diperiksa.
    - `pembanding` berisi path absolut lembar karakter (`ilustrasi/lembar-*.*` dan `ilustrasi/lembar/*`) serta ilustrasi adegan baku yang ada.
    - Prompt menuntut jawaban hanya berupa larik JSON `[{berkas, slot, keyakinan, alasan, catatan}]` dan menyebut bahwa tugasnya baca saja.
  - `uraiJawaban(stdout, { berkasSah: Set<string>, slotSah: Set<string> }) -> { usulan: (Usulan & {sumber:'claude', catatan:string})[], dibuang:number, galat:string|null }`.
    - Ambil `result` dari JSON keluaran CLI.
    - Cari larik JSON pertama di teksnya, termasuk di dalam pagar ```.
    - Buang entri yang `berkas` atau `slot`-nya tidak sah.
    - `galat` diisi bila tidak ada larik yang bisa diurai.
  - `kelompokkan(daftar, n = 6) -> daftar[][]`.
  - `perintahClaude({ prompt, akarAset, akarRepo }) -> { prog, args }`:
    - `prog` = `'claude.cmd'` di win32, selain itu `'claude'`;
    - `args` = `['-p', prompt, '--output-format', 'json', '--allowedTools', 'Read,Glob']`, ditambah `['--add-dir', akarAset]` bila `akarAset` tidak berada di dalam `akarRepo`.
  - Rute HTTP:
    - `POST /api/proyek/:slug/rapikan/claude`, body `{berkas: string[]}` (path relatif) → `{ok:true}`. Menjalankan tugas latar.
    - `POST /api/proyek/:slug/rapikan/claude/batal`.
    - Peristiwa SSE `rapikan-claude`, isi `{slug, status:'jalan'|'selesai'|'gagal'|'batal', kelompok, totalKelompok, usulan: Usulan[], pesan}`.
    - Satu tugas per proyek: tugas kedua ditolak 409 dengan "Pemeriksaan Claude untuk proyek ini masih berjalan."
    - Batas waktu 3 menit per kelompok (`kill`). Kelompok berikutnya tetap jalan sesudah satu gagal.
    - Bila `claude` tidak ditemukan (ENOENT), tugas gagal dengan "Claude Code tidak ditemukan. Pasang dan masuk dengan `claude` di terminal."

- [ ] **Step 1: Tulis uji `uraiJawaban`.** Kasus yang diuji:
  - JSON bersih;
  - larik di dalam pagar ```json di tengah teks;
  - entri dengan slot `adegan-99` dibuang (`dibuang === 1`);
  - teks tanpa larik menghasilkan `galat` dan `usulan` kosong;
  - `result` yang bukan string menghasilkan `galat`.
- [ ] **Step 2: Tulis uji pendukung.**
  - `kelompokkan` 13 berkas menjadi kelompok berukuran `[6,6,1]`.
  - `perintahClaude` di win32 memakai `claude.cmd`, dan memuat `--add-dir` hanya bila folder aset berada di luar repo.
  - `susunPrompt` memuat setiap path berkas, setiap `slot.id` beserta `label`, kalimat `"Jawab hanya dengan larik JSON"`, dan tidak memuat kata `Edit`/`Write`.
- [ ] **Step 3: Tulis uji tugas dengan `claude-palsu.mjs`.** Jalankan penjalan tugas dengan `prog = process.execPath` dan `args = [claude-palsu.mjs, …]`. Kejadian yang diharapkan:
  - urutan peristiwa yang terkirim: `jalan` (kelompok 1/2), `jalan` (kelompok 2/2), lalu `selesai`, dengan usulan gabungan;
  - skrip palsu yang tidur lebih lama dari batas waktu uji (disuntikkan, misalnya 200 ms) berstatus gagal per kelompok, tanpa menghentikan kelompok lain.

  Untuk itu penjalan menerima `{ jalankan = spawn, batasMs = 180000 }` sebagai opsi.
- [ ] **Step 4: Jalankan `npm run uji`.** Diharapkan: FAIL.
- [ ] **Step 5: Implementasikan `claude.mjs` dan rute di `plugin.mjs`.** Siarkan lewat `siarkan('rapikan-claude', …)` yang sudah ada.
- [ ] **Step 6: Jalankan `npm run uji`.** Diharapkan: PASS.
- [ ] **Step 7: Coba sekali dengan Claude Code sungguhan, satu kelompok kecil.**
  - Salin dua ilustrasi pov-7-hari ke folder sementara di `$ASET_DIR/proyek/uji-rapikan/ilustrasi/` dengan nama `Gemini_Generated_Image_a.png` dan `…_b.png`, lalu buat `proyek/uji-rapikan/` berisi salinan KONSEP.md dan proyek.yaml pov-7-hari dengan slug diganti.
  - Panggil rute Claude untuk kedua berkas.
  - Diharapkan: usulan `adegan-NN` yang benar untuk keduanya, dengan alasan berbahasa Indonesia.
  - Catat lamanya dan jumlah kelompok di laporan.
  - Hapus `proyek/uji-rapikan/` dan `$ASET_DIR/proyek/uji-rapikan/` sesudahnya.
- [ ] **Step 8: Commit** dengan pesan `feat: pemeriksaan claude untuk rapikan aset`.

### Task 5: Tampilan Rapikan di tab Aset

**Files:**
- Create: `aplikasi/katalog/src/halaman/RapikanAset.jsx`
- Modify: `aplikasi/katalog/src/halaman/Konsep.jsx` (komponen `Aset`, sekitar baris 902: render `<RapikanAset slug=… />` di atas batang kelengkapan; untuk proyek arsip tampil hanya baca)
- Modify: `aplikasi/katalog/src/gaya.css` (kelas baru seperlunya, memakai variabel warna yang ada)

**Interfaces:**
- Consumes: rute Task 3 dan Task 4, serta peristiwa SSE `rapikan-claude`. Lihat cara halaman lain mendengarkan `/api/peristiwa`, misalnya pemutar render di `Konsep.jsx`.
- Produces: komponen `RapikanAset({ slug, muatUlang })`. Isinya:
  - **Kotak judul:** "N berkas belum bernama baku", dengan tombol Simpan, Pindai ulang, Minta Claude memeriksa, dan Urungkan rapikan terakhir (aktif bila `bisaUrungkan`).
  - **Kartu ilustrasi:** gambar mini, nama asli, `<select>` slot (opsi: slot folder itu, "Biarkan", "Pindahkan ke asli/"), tanda keyakinan, alasan, nama baku tujuan, dan catatan Claude bila ada.
  - **Kartu varian:** usulan yang menunjuk slot sama dikelompokkan menjadi satu kartu varian dengan radio. Berkas baku yang sekarang ikut sebagai varian bertanda "sekarang" dan terpilih bawaannya.
  - **Pembanding:** klik gambar membukanya berdampingan dengan lembar karakter tokoh adegan itu serta adegan sebelum dan sesudahnya.
  - **Tabel audio:** tombol putar (`<audio>` tunggal yang dipakai bergantian), nama asli, durasi `m:ss`, `<select>`, dan alasan.
  - **Centang dan Simpan:** yakin dan tebakan tercentang bawaannya, cek tidak. Simpan mengirim keputusan yang tercentang dan varian yang terpilih, lalu memanggil `muatUlang()`. Bila `turunan.narasi` atau `turunan.dialog`, muncul tombol "Jalankan Potong narasi" atau "Jalankan Rakit dialog" yang memanggil alat `potong`/`dialog` lewat `POST /api/alat/<id>` dengan `{slug, tulis:true}`. Cek isian alat di `alat.mjs` sebelum memanggil.
  - **Tombol Claude:** dengan berkas tercentang, kirim berkas itu; tanpa berkas tercentang, kirim berkas bertanda cek. Tampilkan progres "Kelompok k/n" dan tombol Batal. Usulan Claude menggantikan usulan aturan untuk berkas yang sama, ditandai "Claude".
  - **Konsep tidak terbaca:** pesan dari endpoint dan Simpan nonaktif. Untuk proyek arsip, semua kontrol tulis nonaktif dengan keterangan "Folder arsip lama hanya dibaca".
  - **Kotak judul tersembunyi** bila `berkas` kosong dan tidak ada yang bisa diurungkan.

- [ ] **Step 1: Siapkan proyek uji sementara.**
  - Buat `proyek/uji-rapikan/` dari salinan pov-7-hari: KONSEP.md, dan proyek.yaml dengan `slug: uji-rapikan`, `tahap: Aset`.
  - Isi `$ASET_DIR/proyek/uji-rapikan/`:
    - ilustrasi adegan 1–6 bernama baku;
    - adegan 7–9 sebagai `Gemini_Generated_Image_*.png`, ditambah satu varian adegan 8;
    - `musik/Becak Bercat Baru.mp3`;
    - `sfx/A baby crying weakly and briefly in hot midday heat.mp3`;
    - `sfx/untitled (3).mp3`.
  - Berkas disalin dari aset pov-7-hari; jangan ubah berkas aslinya.
- [ ] **Step 2: Implementasikan komponen dan pemasangannya di tab Aset.**
- [ ] **Step 3: Periksa di browser pane.** Jalankan katalog, buka `#/konsep/uji-rapikan/aset`, lalu pastikan:
  - kartu dan tabel tampil sesuai mockup versi 2;
  - tidak ada galat konsol;
  - Simpan mengganti nama (cek folder);
  - kelengkapan bertambah;
  - Urungkan mengembalikan folder;
  - "Biarkan" mengeluarkan berkas dari daftar.

  Simpan satu tangkapan layar untuk laporan.
- [ ] **Step 4: Periksa halaman lain.** Buka tab Aset untuk satu proyek Ulik Malam dan satu proyek carousel. Keduanya harus tanpa galat; carousel tidak menampilkan Rapikan.
- [ ] **Step 5: Bersihkan.** Hapus `proyek/uji-rapikan/` dan `$ASET_DIR/proyek/uji-rapikan/`, lalu pastikan `git status` hanya berisi berkas tugas ini.
- [ ] **Step 6: Commit** dengan pesan `feat: tampilan rapikan aset di tab Aset`.

### Task 6: Dokumentasi

**Files:**
- Modify: `.claude/skills/pov-produksi/SKILL.md` (bagian 2.3, satu paragraf sesudah tabel nama berkas)
- Modify: `README.md` (satu baris di bagian katalog)

- [ ] **Step 1: Tulis paragraf 2.3.** Isinya:
  - berkas boleh ditaruh dengan nama apa adanya di folder yang benar, lalu dirapikan di tab Aset (Rapikan folder aset);
  - aturan menebak lebih dulu, lalu tombol Minta Claude memeriksa memakai Claude Code dengan kuota langganan dan hanya membaca;
  - tidak ada yang dihapus: berkas lama, varian, dan berkas turunan pindah ke `asli/`;
  - sesudah narasi diganti, jalankan Potong narasi.

  Kalimat lama "Ekstensi bebas" dipertahankan.
- [ ] **Step 2: Tambah baris README** tentang Rapikan di tab Aset.
- [ ] **Step 3: Periksa ulang.** Jalankan `npm run uji` di `aplikasi/katalog` (PASS), dan pastikan `git diff --stat` hanya menyentuh dua berkas dokumen ini.
- [ ] **Step 4: Commit** dengan pesan `docs: rapikan aset di pov-produksi`, lalu ingatkan Rafi mengunggah ulang skill pov-produksi ke claude.ai.
