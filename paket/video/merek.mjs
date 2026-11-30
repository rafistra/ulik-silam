// Folder merek per akun (salinan beku sistem desain): merek/<akun>/ di akar repo.
// Modul tanpa efek samping agar bisa diimpor siapkan.mjs, paket carousel, dan server katalog;
// alat/lib.mjs mewajibkan ULIK_SLUG saat diimpor, jadi fungsinya tinggal di sini dan diekspor ulang dari sana.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Akun yang punya folder merek sendiri. */
export const AKUN_SAH = ['ulik-silam', 'ulik-malam'];

/** Jalur absolut merek/<akun>. Akun tidak dikenal = galat. */
export function dirMerek(akun = 'ulik-silam') {
  if (!AKUN_SAH.includes(akun)) throw new Error(`Akun merek tidak dikenal: ${akun} (sah: ${AKUN_SAH.join(', ')})`);
  return path.join(AKAR, 'merek', akun);
}
