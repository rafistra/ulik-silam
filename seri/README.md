# Rencana seri Ulik Malam

Setiap seri Ulik Malam punya satu folder `seri/<slug-seri>/`:

| Berkas | Isi |
| --- | --- |
| `SERI.md` | Rencana seri dari Tahap S skill `ulik-malam-konsep` (templat rencana seri di blok kode), ditambah deskripsi playlist dan hashtag seri |
| `seri.yaml` | Ringkasan yang dibaca katalog dan `scripts/buat-status.py` |

Proyek episode (`proyek/<slug>/proyek.yaml`) merujuk serinya dengan `seri: <slug-seri>` dan `episode: <n>`. Slug proyek episode diawali `malam-`, misalnya `malam-kos-putri-2-ketukan`.

## seri.yaml

Satu kunci per baris; nilai daftar dan objek ditulis sebagai JSON dalam satu baris (sama dengan `proyek.yaml`).

| Kunci | Isi |
| --- | --- |
| `nama` | Nama seri, 1–3 kata, sama di semua episode |
| `slug` | Nama folder seri |
| `jenis` | `Legenda`, `Urban Legend`, `Kisah Nyata`, atau `Rekaan` |
| `template` | Template struktur, misalnya `A · Aturan` |
| `jumlah` | Jumlah episode yang direncanakan (3 sampai 7) |
| `sudutPandang` | `Narator` atau `POV` |
| `warna` | `{"nama": "<warna suasana>", "contoh": ["#rrggbb", ...]}`; contoh warna hanya untuk pratinjau suasana di katalog, bukan token antarmuka |
| `motifBunyi` | Bunyi khas yang berulang di setiap episode |
| `tokohBaku` | Daftar nama tokoh tetap; deskripsinya harus sama persis di setiap KONSEP.md episode |
| `status` | `ide`, `berjalan`, atau `selesai` |

## SERI.md

- Bagian `## Rencana seri` memuat blok kode dengan templat Tahap S (`Nama seri:`, `Aturan inti:`, `Peta episode:` dengan satu baris `Episode n · judul kerja · kata kunci ... · isi · cliffhanger ... · detail tersembunyi ... · penampakan ...` per episode, `Hindari:`).
- Bagian `## Deskripsi playlist` memuat deskripsi playlist TikTok dan YouTube (baris pertama menyatakan jenis cerita) dan baris hashtag seri.

Katalog (`/seri/<slug-seri>`) membaca kedua berkas ini, menampilkan bagian yang sudah ada, dan memeriksa konsistensi antarepisode. Bagian baru ditambahkan dari detail seri (**Tambah Episode** atau **Tambah Part**, sesuai sebutan bagian kanal), yang membuat `proyek/<slug>/proyek.yaml` tahap Bank ide.

## Rencana seri Ulik Silam

Seri Ulik Silam boleh hanya berisi `SERI.md` sebagai rencana kerja; katalog menawarkannya sebagai kandidat seri di halaman Seri. Seri yang dibuat dari katalog (**Buat seri**) mendapat `seri.yaml` dengan kolom `kanal`, dan bagiannya mencatat `seri` dan `part` di `proyek.yaml`. Setiap bagiannya tetap proyek biasa di `proyek/<slug>/` dengan skill genre Ulik Silam. `scripts/buat-status.py` menampilkan tabel seri hanya untuk kanal berkontrak episode.
