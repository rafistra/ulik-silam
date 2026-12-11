// Folder merek per kanal (salinan beku sistem desain): merek/<kanal>/ di akar repo.
// Daftar kanal sah dibaca dari registri kanal (kanal/<id>/kanal.json lewat paket/kanal).
// Modul tanpa efek samping agar bisa diimpor siapkan.mjs, paket carousel, dan server katalog;
// alat/lib.mjs mewajibkan ULIK_SLUG saat diimpor, jadi fungsinya tinggal di sini dan diekspor ulang dari sana.
import path from 'node:path';
import { muatRegistri, AKAR } from '../kanal/index.mjs';

const registri = muatRegistri();

/** Kanal yang punya folder merek sendiri dan kanal.json valid. */
export const AKUN_SAH = registri.kanal.map((k) => k.id);

/** Id kanal bawaan (proyek tanpa kolom akun). */
export const AKUN_BAWAAN = (registri.kanal.find((k) => k.bawaan) || registri.kanal[0])?.id;

/** Data kanal dari registri; akun tidak dikenal = galat. */
export function kanal(akun = AKUN_BAWAAN) {
  const k = registri.kanal.find((x) => x.id === akun);
  if (!k) throw new Error(`Akun merek tidak dikenal: ${akun} (sah: ${AKUN_SAH.join(', ')})`);
  return k;
}

/** Jalur absolut merek/<akun>. Akun tidak dikenal = galat. */
export function dirMerek(akun = AKUN_BAWAAN) {
  kanal(akun);
  return path.join(AKAR, 'merek', akun);
}
