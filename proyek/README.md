# Proyek

Satu folder per video atau carousel, dinamai dengan `Slug` dari KONSEP.md (misalnya `pov-francois-tack`). Carousel pendamping memakai slug video ditambah `-carousel`.

Isi yang masuk repo: `KONSEP.md` atau `CAROUSEL.md`, `konsep.json`, kode Remotion atau templat, skrip, dan berkas `bahan/` berbentuk teks. Ilustrasi, narasi, musik, SFX, dan hasil render disimpan di `$ASET_DIR/proyek/<slug>/` dengan nama folder yang sama seperti `public/` di proyek.

Setiap proyek mencatat versi merek yang dipakai (isi `merek/<akun>/VERSION` saat produksi dimulai; Ulik Silam: `merek/ulik-silam/VERSION`).

Kolom `akun` di `proyek.yaml` (opsional) menandai akun pemilik proyek: `ulik-silam` atau `ulik-malam`. Proyek tanpa kolom ini milik `ulik-silam`. `scripts/impor-ide.py` dan `scripts/impor-lama.py` mengisinya dari baris `Akun` di KONSEP.md (`Ulik Malam` menjadi `ulik-malam`). Akun hanya diubah langsung di `proyek.yaml`, tidak lewat katalog. `STATUS.md` mengelompokkan proyek per akun; batas 2 proyek di tahap Aset dan Rakit & render dihitung gabungan kedua akun.
