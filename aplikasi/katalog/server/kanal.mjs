// Registri kanal untuk server katalog: dimuat ulang saat kanal/ atau merek/ berubah.
import { muatRegistri, cssTema, ringkasKanal, kanalProyek as cariKanalProyek } from '../../../paket/kanal/index.mjs';

let simpanan = null;
const muat = () => (simpanan ||= muatRegistri());

/** Lupakan registri tersimpan; dipanggil saat berkas di kanal/ atau merek/ berubah. */
export function muatUlangKanal() {
  simpanan = null;
}

/** Kanal valid, lengkap dengan data turunan merek. */
export const semuaKanal = () => muat().kanal;
/** Galat registri: kanal.json atau tokens.json yang tidak valid. */
export const galatKanal = () => muat().galat;
export const kanalBawaan = () => semuaKanal().find((k) => k.bawaan) || semuaKanal()[0];
export const cariKanal = (id) => semuaKanal().find((k) => k.id === id) || null;
/** Id kanal proyek: kolom akun, kosong = kanal bawaan. Id tak terdaftar dikembalikan apa adanya. */
export const idKanalProyek = (meta) => meta?.akun || kanalBawaan()?.id;
export const kanalProyek = (meta) => cariKanalProyek(meta, semuaKanal());
/** CSS tema semua kanal valid. */
export const cssKanal = () => cssTema(semuaKanal());
/** Data untuk GET /api/kanal. */
export const ringkasRegistri = () => ({ kanal: semuaKanal().map(ringkasKanal), galat: galatKanal(), bawaan: kanalBawaan()?.id || null });
