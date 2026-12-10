# Video Gabungan Seri Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Satu perintah `npm run gabung -- <slug-gabungan>` membuat video gabungan TikTok dari proyek-proyek bagian sebuah seri (gaya "Bab bersambung"), plus sampul "seri lengkap".

**Architecture:** Komposisi bersama `VideoUlikSilam` mendapat mode gabungan lewat `data.proyek.gabungan` (label hanya di awal, tanpa kartu kecuali bagian terakhir, pudar akhir, masuk pelan). Komposisi baru `KartuBab` merender kartu antarbagian. Alat `paket/video/gabung.mjs` merender tiap bagian dan kartu bab, menormalkan kenyaringan per bagian, menyambung dengan ffmpeg, lalu mengukur hasil akhir.

**Tech Stack:** Node 24 (ESM, `node --test`, type stripping untuk `.ts` tanpa impor runtime), Remotion 4.0.535, React 19, ffmpeg bawaan Remotion (`paket/video/ffmpeg.mjs`), Python 3 (`scripts/buat-status.py`), katalog Vite/React.

**Spec:** `docs/superpowers/specs/2026-12-10-gabungan-seri-design.md`

## Global Constraints

- Render biasa (tanpa mode gabungan) harus identik dengan sebelumnya: uji kesamaan pov-produksi 2.6 (Kayan part 2: 5.306 frame, still frame 20/400/1200/2400/4000 tidak berubah).
- Isi tidak diubah: narasi, teks layar, kartu Ulikan/Jejak dibaca dari KONSEP.md bagian apa adanya.
- Label Rekaan tidak pernah hilang: tampil di awal video gabungan, dan tampil lagi di bagian yang lapisannya berbeda dari bagian sebelumnya.
- Bagian 1 mulai persis seperti tayang (tanpa kartu bab, tanpa masuk pelan); kartu bab hanya sebelum bagian 2 dst.
- Pudar akhir bagian non-terakhir: 30 frame (1 dtk) ke `latar`. Masuk bagian 2 dst.: 12 frame (0,4 dtk) dari `latar`. Kartu bab: 60 frame (2,0 dtk), masuk dan keluar 9 frame (0,3 dtk), tanpa suara.
- Kenyaringan: tiap segmen bagian −16 LUFS, puncak −1,5 dBTP (loudnorm dua lintasan, `linear=true`, sama dengan `render.mjs`); hasil akhir diukur, lintasan ulang bila integrated di luar −16 ± 1 LU atau puncak di atas −1,5 dBTP.
- Token warna/huruf hanya dari `src/lib/merek.ts`; tidak ada nilai warna baru.
- Ulik Malam: satu merah per layar; tanpa logo di sampul dan kartu bab; tanpa label lapisan.
- Folder lama `pov/` dan folder aset bagian hanya dibaca; semua keluaran ke `$ASET_DIR/proyek/<slug-gabungan>/render/`.
- Tidak commit aset berat. Pesan commit singkat Bahasa Indonesia, **tanpa** baris Co-Authored-By atau atribusi Claude.
- Platform: Windows (Git Bash/PowerShell); jalur dengan `path.join`, `npx.cmd` di win32 seperti `render.mjs`.

## Review Focus

1. Bagian yang adegan terakhirnya klip video (Sehelai Sarung 5: `adegan-17.mp4`): 30 frame pudar sesudah `kartuMulai` harus tetap menampilkan klip/ilustrasi yang memudar, bukan layar hitam mendadak. Pin: still frame `total - 15` di Task 3 Langkah 5.
2. Episode Ulik Malam 2+ dengan "Sebelumnya: …": kalimat itu hilang di mode gabungan, tetapi Teks layar lain adegan 1 tetap tampil pada waktunya. Pin: still Task 3 Langkah 6.
3. Seri berlapisan campuran (mis. Sejarah lalu Rekaan): label muncul lagi di bagian yang berubah. Pin: tes `rencanaBagian` Task 1.
4. Render terputus lalu `--lanjut` sesudah `setelan.json` bagian diubah: segmen lama tidak boleh dipakai. Pin: tes `segmenMutakhir` Task 1.
5. Salah susun proyek gabungan (bagian tidak ada, akun berbeda, jumlah baris kartu bab ≠ jumlah bagian, bagian < 2): ditolak sebelum render satu jam dimulai. Pin: tes `periksaGabungan` Task 1 dan `--cek` Task 6.

---

### Task 1: Inti gabungan (pengurai dan aturan murni)

**Files:**
- Create: `paket/video/gabungan.mjs`
- Create: `paket/video/uji/gabungan.test.mjs`
- Modify: `paket/video/package.json` (script `"uji": "node --test uji/"`)

**Interfaces:**
- Produces (semua di `paket/video/gabungan.mjs`):
  - `uraiGabungan(md: string) => { judulSampul: string, latarSampul: string, kataKunciSampul: string|null, bab: {nomor: number, judul: string, keterangan: string}[] }`
  - `rencanaBagian(bagian: {slug: string, lapisan: string[]}[]) => {slug, posisi: 'awal'|'tengah'|'akhir', label: boolean}[]`
  - `teksPenanda(akun: 'ulik-silam'|'ulik-malam', jenis: 'bab'|'sampul', i: number, n: number) => string`
  - `periksaGabungan(meta: object, bagian: {slug, ada: boolean, akun: string}[], urai) => string[]` (daftar masalah; kosong = lolos)
  - `segmenMutakhir(mtimeSegmen: number|null, mtimeSumber: number[]) => boolean`
  - `perluNormalUlang(ukur: {input_i: string|number, input_tp: string|number}) => boolean`
  - `versiBerikut(namaBerkas: string[], slug: string) => string` (mis. `'v2'`)

**Format `GABUNGAN.md`** (diputuskan di sini; contoh lengkap di Task 9):

```markdown
# Gabungan: <Nama seri>

## Ringkasan

| Kolom | Isi |
| --- | --- |
| Judul sampul | Sehelai Sarung |
| Latar sampul | Surabaya |
| Kata kunci sampul | - |

## Kartu bab

| Bagian | Judul | Keterangan |
| --- | --- | --- |
| 1 | 3600 detik | Surabaya, 1978 |
| 2 | Tujuh Hari | Surabaya, 1979 |

## Judul, caption, dan hashtag
(teks bebas untuk unggah; tidak diurai)
```

`-` atau kosong = null/''. Baris tabel diurai seperti pengurai lain di repo (pisah `|`, trim, lewati baris `---`).

- [ ] **Langkah 1: Tulis tes yang gagal** di `uji/gabungan.test.mjs` (`node:test`, `node:assert/strict`):
  - `uraiGabungan` pada contoh di atas → `judulSampul 'Sehelai Sarung'`, `latarSampul 'Surabaya'`, `kataKunciSampul null`, `bab[1]` = `{nomor: 2, judul: 'Tujuh Hari', keterangan: 'Surabaya, 1979'}`; CRLF menghasilkan hal sama.
  - `rencanaBagian` 3 bagian lapisan `['Rekaan']` → posisi `awal, tengah, akhir`, label `true, false, false`; lapisan `[['Sejarah'], ['Rekaan'], ['Rekaan']]` → label `true, true, false`; `[['Rekaan','Sejarah'], ['Rekaan','Sejarah']]` → label `true, false`.
  - `teksPenanda('ulik-silam','bab',2,5)` = `'Bagian 2 dari 5'`; `('ulik-malam','bab',2,3)` = `'Episode 2 dari 3'`; `('ulik-silam','sampul',0,5)` = `'Seri lengkap · 5 bagian'`; `('ulik-malam','sampul',0,3)` = `'Seri lengkap · 3 episode'`.
  - `periksaGabungan`: lolos untuk 2 bagian ada, akun sama, 2 baris bab; masalah berisi teks `'minimal 2'` untuk 1 bagian; `'tidak ada'` + slug untuk bagian `ada:false`; `'akun'` untuk akun campur atau akun berbeda dari `meta.akun`; `'Kartu bab'` bila jumlah baris ≠ jumlah bagian atau nomor tidak 1..n.
  - `segmenMutakhir(null, [1])` = false; `(10, [5, 9])` = true; `(10, [5, 11])` = false.
  - `perluNormalUlang({input_i:'-16.4', input_tp:'-2.0'})` = false; `{-17.2, -2}` = true; `{-16, -1.2}` = true.
  - `versiBerikut([], 'g')` = `'v1'`; `(['g-2026-12-10-v1.mp4','g-2026-12-11-v3-mentah.mp4','lain-v9.mp4'], 'g')` = `'v4'`.
- [ ] **Langkah 2:** `cd paket/video && npm run uji` → FAIL (modul belum ada).
- [ ] **Langkah 3:** Implementasikan `paket/video/gabungan.mjs` (murni, tanpa fs). `perluNormalUlang`: `|I + 16| > 1 || TP > -1.5`.
- [ ] **Langkah 4:** `npm run uji` → semua PASS.
- [ ] **Langkah 5:** Commit `feat: inti gabungan seri (pengurai dan aturan)`.

### Task 2: Mode gabungan di lini waktu

**Files:**
- Create: `paket/video/src/lib/gabungan.ts` (murni; hanya `import type`, agar bisa diuji `node --test`)
- Create: `paket/video/uji/gabungan-lini.test.mjs`
- Modify: `paket/video/src/data/proyek.ts` (field `gabungan?: Gabungan | null` di `DataProyek`, `export let GABUNGAN`, diisi di `pasangProyek`)
- Modify: `paket/video/src/lib/lini.ts` (`hitungLini`)
- Modify: `paket/video/siapkan.mjs` (`siapkan(slug, { basis, basisFont, gabungan = null })` → `d.proyek.gabungan = gabungan`)

**Interfaces:**
- Produces (`src/lib/gabungan.ts`):
  - `export interface Gabungan { posisi: 'awal' | 'tengah' | 'akhir'; label: boolean }`
  - `export const PUDAR_GABUNGAN = 30; export const MASUK_GABUNGAN = 12;`
  - `ujungGabungan(kartuMulai: number, kartuDurasi: number, g: Gabungan | null) => { total: number; adaKartu: boolean }`
  - `tampilLabel(g: Gabungan | null) => boolean` (`!g || g.label`)
  - `sembunyikanSebelumnya(g: Gabungan | null) => boolean` (`g?.posisi === 'tengah' || g?.posisi === 'akhir'`)
  - `masukPelan(g: Gabungan | null) => boolean` (sama dengan `sembunyikanSebelumnya`)
- Produces (`lini.ts`): `Lini` mendapat `adaKartu: boolean`; `AdeganLini` mendapat `pudarKeluar?: number`.
- Produces (`siapkan.mjs`): opsi `gabungan` yang dipakai Task 6.

- [ ] **Langkah 1: Tes gagal** `uji/gabungan-lini.test.mjs` (impor `../src/lib/gabungan.ts`): `ujungGabungan(1000,105,null)` = `{total:1105, adaKartu:true}`; posisi `akhir` sama; `tengah`/`awal` = `{total:1030, adaKartu:false}`; `tampilLabel`, `sembunyikanSebelumnya`, `masukPelan` untuk null/awal/tengah/akhir.
- [ ] **Langkah 2:** `npm run uji` → FAIL.
- [ ] **Langkah 3:** Implementasikan `src/lib/gabungan.ts`, lalu sambungkan di `hitungLini`: `total` dan `adaKartu` dari `ujungGabungan(t, KARTU.durasi, GABUNGAN)`; bila `!adaKartu`, adegan terakhir `keluar = 'latar'`, `vAkhir = kbAkhir = total`, `pudarKeluar = PUDAR_GABUNGAN`; bila `masukPelan(GABUNGAN)`, adegan pertama `masuk = 'latar'` (pudar masuknya `ADEGAN.pudarBabak` = 12 frame = `MASUK_GABUNGAN`).
- [ ] **Langkah 4:** `npm run uji` PASS dan `npx tsc --noEmit` di `paket/video` lolos.
- [ ] **Langkah 5: Cek durasi nyata.** Dengan skrip sekali pakai di scratchpad: `siapkan('pov-7-hari')` dan `siapkan('pov-7-hari', {gabungan:{posisi:'tengah', label:false}})`, tulis tiap `{data, durasiNarasi: []}` ke props JSON, lalu `npx remotion compositions src/index.ts --props=<file> --public-dir=<lokasi.aset>`. Harapan: durasi gabungan = durasi biasa − 75 frame; dengan `posisi:'akhir'` = durasi biasa.
- [ ] **Langkah 6:** Commit `feat: mode gabungan di lini waktu`.

### Task 3: Mode gabungan di tampilan video

**Files:**
- Modify: `paket/video/src/Video.tsx`

**Interfaces:**
- Consumes: `GABUNGAN` (`data/proyek.ts`), `tampilLabel`, `sembunyikanSebelumnya` (`lib/gabungan.ts`), `lini.adaKartu`, `AdeganLini.pudarKeluar` (Task 2).

- [ ] **Langkah 1:** `LapisanIlustrasi`: pudar keluar `latar` memakai `a.pudarKeluar ?? ADEGAN.pudarBabak`.
- [ ] **Langkah 2:** Sequence `Gradasi` berdurasi `lini.adaKartu ? lini.kartuMulai : lini.total`; Sequence label hanya bila `tampilLabel(GABUNGAN)`; Sequence kartu hanya bila `lini.adaKartu`.
- [ ] **Langkah 3:** `TeksAdegan`: bila `sembunyikanSebelumnya(GABUNGAN)`, "Sebelumnya: …" tetap dikenali dan dibuang dari `sisaTeks` tetapi tidak ditampilkan (`lamaSebelumnya = 0`).
- [ ] **Langkah 4:** `npx tsc --noEmit` lolos.
- [ ] **Langkah 5: Still Ulik Silam** (`pov-20-tahun`, props gabungan `tengah` dan `akhir`, lewat `npx remotion still ... --frame=N`): frame 0 tengah tanpa label dan gelap; frame 15 ilustrasi penuh; frame `total-15` tengah = adegan 17 setengah pudar (bukan hitam/kartu); frame `total-1` tengah ≈ `latar` polos; `akhir` frame `kartuMulai+60` = kartu Ulikan seperti biasa.
- [ ] **Langkah 6: Still Ulik Malam** (`malam-tali-pocong-2-bungkusan`, `tengah`): frame 30 tanpa label seri dan tanpa "Sebelumnya: …"; teks layar lain adegan 1 (bila ada) tampil di frame tengah adegan; `malam-tali-pocong-3-pintu` `akhir`: kartu Jejak muncul.
- [ ] **Langkah 7: Kesamaan render biasa:** still `pov-20-tahun` tanpa gabungan di frame 0, 45 dan `kartuMulai+60` identik dengan render dari `HEAD` sebelum Task 2 (bandingkan piksel ±4/255).
- [ ] **Langkah 8:** Commit `feat: mode gabungan di tampilan video`.

### Task 4: Komposisi KartuBab

**Files:**
- Create: `paket/video/src/KartuBab.tsx`
- Modify: `paket/video/src/Root.tsx` (daftarkan `<Composition id="KartuBab" durationInFrames={DURASI_BAB} …>`)
- Modify: `paket/video/src/lib/gabungan.ts` (`export const DURASI_BAB = 60; export const PUDAR_BAB = 9;`)

**Interfaces:**
- Produces: komposisi `KartuBab`, props `PropsBab = { akun: Akun; penanda: string; judul: string; keterangan: string; basisFont: string | null }`.

- [ ] **Langkah 1:** Implementasikan `KartuBab`: `pasangMerek(akun)`, `muatFont(basisFont, akun)`, `AbsoluteFill` `WARNA.latar`; isi dengan opacity `interpolate(f, [0, 9, 51, 60], [0,1,1,0])`; kotak `left: ZONA.kiri, right: ZONA.kanan, top: ZONA.atas, bottom: ZONA.bawah`, kolom rata kiri, `justifyContent: 'center'`.
  - Ulik Silam (jarak 20): penanda `TIPE.label` `WARNA.pelita`; judul `TIPE.judulSampul` `WARNA.tinta` (paddingBottom 28, marginBottom −28 seperti `Sampul.tsx`); keterangan `TIPE.keterangan` `WARNA.tintaRedup`.
  - Ulik Malam (jarak 18): garis 96 × 4 `WARNA.bara` + marginBottom 16; penanda `TIPE.label` `WARNA.tinta`; judul `TIPE.judulSampul` `WARNA.tinta` (tanpa kata merah); keterangan `TIPE.keterangan` `WARNA.tintaRedup`.
- [ ] **Langkah 2:** `npx tsc --noEmit` lolos.
- [ ] **Langkah 3:** Still frame 30 untuk Silam (`Bagian 2 dari 5` / `Tujuh Hari` / `Surabaya, 1979`) dan Malam (`Episode 2 dari 3` / `Bungkusan Titipan` / `Tali Pocong`), `--public-dir` folder aset bagian 1 masing-masing. Bandingkan dengan artboard mockup (artifact "Mockup sampul dan kartu bab video gabungan seri"); judul Malam dua baris, semua teks di dalam zona aman. Frame 0 dan 59 hampir `latar` polos.
- [ ] **Langkah 4:** Commit `feat: komposisi kartu bab`.

### Task 5: Pisahkan pemanggil Remotion dan normalisasi dari render.mjs

**Files:**
- Create: `paket/video/remotion.mjs`
- Create: `paket/video/kenyaringan.mjs`
- Modify: `paket/video/render.mjs` (pakai kedua modul; perilaku dan keluaran CLI tidak berubah)

**Interfaces:**
- Produces:
  - `remotion.mjs`: `jalankanRemotion(args: string[], { json?: boolean, lapor?: (jenis, isi) => void, browser?: string }) => Promise<number>` (isi fungsi `jalankan` sekarang, cwd `paket/video`)
  - `kenyaringan.mjs`: `ukurKenyaringan(berkas: string) => { input_i, input_tp, input_lra, input_thresh, target_offset }` dan `normalkan(masuk: string, keluar: string, { salinVideo = true } = {}) => { kode: number, stderr: string }` (dua lintasan seperti sekarang; `salinVideo:false` meng-encode ulang video libx264 CRF 18 `yuv420p`)

- [ ] **Langkah 1:** Pindahkan kode, `render.mjs` memanggil modul baru.
- [ ] **Langkah 2:** Verifikasi: `npm run render -- pov-7-hari --cek` keluaran sama; `npm run render -- pov-7-hari --frames=0-59 --keluar=<scratch>/uji.mp4` berhasil; `node -e` memanggil `normalkan(<scratch>/uji.mp4, <scratch>/uji-n.mp4)` lalu `ukurKenyaringan` hasilnya ≈ −16 LUFS (± 1 untuk potongan 2 dtk diterima).
- [ ] **Langkah 3:** Commit `refactor: pemanggil remotion dan normalisasi dipisah dari render.mjs`.

### Task 6: Alat `gabung`

**Files:**
- Create: `paket/video/gabung.mjs`
- Modify: `package.json` akar (`"gabung": "node paket/video/gabung.mjs"`)
- Modify: `paket/video/siapkan.mjs` (ekspor `bacaYaml` yang sudah ada)

**Interfaces:**
- Consumes: Task 1 (semua fungsi), `siapkan(slug, {gabungan})` (Task 2), `KartuBab`/`DURASI_BAB` (Task 4), `jalankanRemotion`, `normalkan`, `ukurKenyaringan` (Task 5), `ffmpeg()`, `asetDir()`, `AKAR`.
- Produces: CLI `npm run gabung -- <slug-gabungan> [--cek] [--lanjut] [--bagian=N] [--sampul] [--json] [--browser=…]`.

Proyek gabungan: `proyek/<slug>/proyek.yaml` dengan `format: Gabungan`, `akun`, `bagian` (JSON array slug), `dari_seri` (slug folder `seri/`), `sampul` (`{"bagian": slug, "adegan": n, "tiktok": {x,y,skala}}`, semua opsional), dan `GABUNGAN.md`. Folder kerja: `$ASET_DIR/proyek/<slug>/render/bagian/`.

- [ ] **Langkah 1: Pemeriksaan.** Baca yaml (pakai `bacaYaml` dari `siapkan.mjs`) dan `GABUNGAN.md`; untuk tiap bagian `siapkan(slug)`; `periksaGabungan` + `kurang` aset tiap bagian dilaporkan. Ada masalah → keluar kode 1 sebelum render apa pun. `--cek` berhenti di sini dengan ringkasan (bagian, posisi, label, kartu bab).
- [ ] **Langkah 2: Segmen bagian.** Untuk tiap bagian (atau hanya `--bagian=N`): `siapkan(slug, {gabungan:{posisi,label}})`, tulis props ke `$ASET_DIR/_cache/<slug-gabungan>/props-NN.json`, `jalankanRemotion(['render','src/index.ts','VideoUlikSilam', '<NN>-<slug>-mentah.mp4', --props, --public-dir=<lokasi.aset bagian>, '--codec=h264','--crf=18'])`, lalu `normalkan` → `<NN>-<slug>.mp4`. Dengan `--lanjut`, lewati bila `segmenMutakhir(mtime <NN>-<slug>.mp4, [mtime KONSEP.md, setelan.json, proyek.yaml bagian; GABUNGAN.md dan proyek.yaml gabungan; mtime terbaru di paket/video/src; mtime terbaru di ilustrasi/narasi/musik/sfx aset bagian])`.
- [ ] **Langkah 3: Kartu bab** untuk bagian 2..n: props `{akun, penanda: teksPenanda(akun,'bab',i,n), judul, keterangan, basisFont:null}`, render `KartuBab` (public dir = aset bagian 1) ke `bab-NN-bisu.mp4`, lalu `ffmpeg -i bab-NN-bisu.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -shortest -c:v copy -c:a aac -b:a 256k bab-NN.mp4`.
- [ ] **Langkah 4: Sambung.** Urutan `01, bab-02, 02, …, bab-n, n`; ffmpeg filter `concat=n=<k>:v=1:a=1` dengan `-c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -movflags +faststart` → `render/<slug>-<tanggal>-<versi>-mentah.mp4` (`versiBerikut`). Ukur; bila `perluNormalUlang` → `normalkan(mentah, akhir)`, selain itu salin `mentah` ke nama akhir `<slug>-<tanggal>-<versi>.mp4`.
- [ ] **Langkah 5: Ringkasan:** durasi total, detik mulai tiap bab (m:ss, untuk caption), ukuran berkas, kenyaringan akhir.
- [ ] **Langkah 6: `--sampul`:** `siapkan(sampul.bagian ?? bagian[0])`, lalu timpa: `proyek.judulSampul` = Judul sampul, `proyek.latar` = Latar sampul, `proyek.kataKunci` = Kata kunci sampul, `proyek.bagianSeri` = `teksPenanda(akun,'sampul',0,n)` (Ulik Silam), `proyek.seri = {nama: teksPenanda(...), episode: null, total: n}` (Ulik Malam), `proyek.lapisan` = gabungan unik lapisan semua bagian (maks. 2, urutan kemunculan); `setelan.SAMPUL_ADEGAN` dan `sampul.posisi.tiktok` dari `sampul` yaml bila ada. Render still `Sampul` platform `tiktok` → `render/<slug>-<tanggal>-<versi>-sampul-tiktok.png`. Komponen `Sampul.tsx` tidak diubah.
- [ ] **Langkah 7: Verifikasi** dengan proyek uji sementara `proyek/gabungan-uji/` (2 bagian: `pov-satu-musim`, `pov-20-tahun`) memakai `--cek` (lolos), lalu salah susun: bagian fiktif, akun campur (`malam-tali-pocong-1-makam`), tabel bab 1 baris → masing-masing ditolak dengan pesan jelas. Hapus `proyek/gabungan-uji/` sesudahnya.
- [ ] **Langkah 8:** Commit `feat: alat gabung untuk video gabungan seri`.

### Task 7: STATUS dan katalog

**Files:**
- Modify: `scripts/buat-status.py` (batas Aset/Rakit & render tidak menghitung `format: Gabungan`; kolom seri menampilkan `Gabungan · n bagian`/`n episode` untuk proyek gabungan)
- Modify: `aplikasi/katalog/src/halaman/Papan.jsx:64` (hitungan batas `gabungan` menyaring `p.format !== 'Gabungan'`)
- Modify: `aplikasi/katalog/server/data.mjs` (`daftarProyek`: untuk `meta.format === 'Gabungan'`, `gambar` = `sampulRender(sumberBerkas(slug, meta))` bila ada, selain itu gambar kartu bagian pertama (`meta.bagian[0]`, aturan yang sama dengan proyek biasa); `detailProyek` mengembalikan `{slug, akun, meta, jenis: 'gabungan', konsep: null, gabunganMd: <isi GABUNGAN.md>}` untuk `meta.format === 'Gabungan'`)
- Modify: `aplikasi/katalog/src/halaman/Konsep.jsx` (cabang `data.jenis === 'gabungan'`: daftar `meta.bagian` bertaut ke halaman proyeknya, isi `GABUNGAN.md` sebagai teks, dan perintah `npm run gabung -- <slug>` siap salin)

- [ ] **Langkah 1:** Ubah ketiga berkas.
- [ ] **Langkah 2:** Dengan proyek uji sementara dari Task 6 (tahap `Rakit & render`): `py -3 scripts/buat-status.py`, cek baris batas tidak bertambah dan proyek tampil dengan label gabungan; `npm run katalog`, buka Papan dan halaman proyek gabungan di browser pane: tidak ada galat konsol, tampilan cabang gabungan muncul, dan kartu Papan proyek gabungan bergambar (ilustrasi bagian pertama selama belum ada sampul gabungan). Hapus proyek uji dan jalankan ulang `buat-status.py`.
- [ ] **Langkah 3:** Commit `feat: proyek gabungan di STATUS dan katalog`.

### Task 8: Dokumentasi dan uji kesamaan

**Files:**
- Modify: `.claude/skills/pov-produksi/SKILL.md` (bagian baru "Gabungan seri": kapan dibuat, `proyek.yaml` dan format `GABUNGAN.md`, `npm run gabung` dan opsinya, pemeriksaan sebelum tayang dari spesifikasi)
- Modify: `README.md` repo (satu baris `npm run gabung -- <slug>`)

- [ ] **Langkah 1:** Tulis dokumentasi.
- [ ] **Langkah 2:** Uji kesamaan pov-produksi 2.6 penuh: `npx tsc --noEmit`, durasi Kayan part 2 = 5.306 frame, still frame 20/400/1200/2400/4000 dibandingkan dengan arsip; tambah still frame 0 dan akhir satu proyek Ulik Malam tanpa gabungan.
- [ ] **Langkah 3:** Commit `docs: gabungan seri di pov-produksi`; ingatkan Rafi mengunggah ulang skill pov-produksi ke claude.ai.

### Task 9: Gabungan pertama, Sehelai Sarung

**Files:**
- Create: `proyek/gabungan-sehelai-sarung/proyek.yaml` (`judul: "Sehelai Sarung (seri lengkap)"`, `slug`, `format: Gabungan`, `akun: ulik-silam`, `lapisan: ["Rekaan"]`, `latar: "Surabaya"`, `seri: ""`, `dari_seri: sehelai-sarung`, `bagian: ["pov-3600-detik","pov-7-hari","pov-satu-malam","pov-satu-musim","pov-20-tahun"]`, `tahap: Rakit & render`, `platform: ["TikTok"]`, `sampul: {"bagian":"pov-3600-detik"}`, `render`, `tanggal_render`, `tautan`, `metrik` seperti proyek lain)
- Create: `proyek/gabungan-sehelai-sarung/GABUNGAN.md` (Ringkasan: Sehelai Sarung / Surabaya / -; Kartu bab: 1 `3600 detik` Surabaya, 1978 · 2 `Tujuh Hari` Surabaya, 1979 · 3 `Satu Malam` Surabaya, 1980 · 4 `Satu Musim` Surabaya, 1983 · 5 `Dua Puluh Tahun` Surabaya, 1998; caption draf yang menyebut kisahnya rekaan dan daftar bab dengan detik mulai)
- Modify: `seri/sehelai-sarung/SERI.md` (catat slug gabungan)

- [ ] **Langkah 1:** Buat kedua berkas; draf judul TikTok, caption, dan hashtag ditunjukkan ke Rafi untuk disetujui (caption wajib menyatakan rekaan).
- [ ] **Langkah 2:** `npm run gabung -- gabungan-sehelai-sarung --cek` lolos.
- [ ] **Langkah 3:** `npm run gabung -- gabungan-sehelai-sarung` (di latar belakang, ± 1 jam), lalu `--sampul`.
- [ ] **Langkah 4:** Periksa: label Rekaan hanya di awal; 4 sambungan pudar → kartu bab → bagian berikut tanpa kedip atau letupan; kartu Ulikan hanya di akhir; kenyaringan akhir −16 ± 1 LUFS; tiap bagian dilihat sekilas karena dirender ulang dengan kode terbaru. Isi detik mulai bab ke caption.
- [ ] **Langkah 5:** `py -3 scripts/buat-status.py`; commit `feat: gabungan Sehelai Sarung`; serahkan video dan sampul ke Rafi untuk ditonton di ponsel sebelum unggah.
