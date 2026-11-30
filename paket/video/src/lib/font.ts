// Font lokal (woff2 dari @fontsource, lisensi OFL). Tidak memakai @remotion/google-fonts agar render tanpa internet.
// Berkas font berasal dari merek/<akun>/font dan disalin siapkan.mjs ke font/ di aset proyek.
import { loadFont } from '@remotion/fonts';
import { urlAset } from './data';
import type { Akun } from './merek';

type Font = { family: string; berkas: string; weight: string; style: string };

const FONT: Record<Akun, Font[]> = {
  'ulik-silam': [
    { family: 'Cormorant Garamond', berkas: 'cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Cormorant Garamond', berkas: 'cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { family: 'Cormorant Garamond', berkas: 'cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
    { family: 'Plus Jakarta Sans', berkas: 'plus-jakarta-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Plus Jakarta Sans', berkas: 'plus-jakarta-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { family: 'Plus Jakarta Sans', berkas: 'plus-jakarta-sans-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  'ulik-malam': [
    { family: 'IM Fell English', berkas: 'im-fell-english-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { family: 'IM Fell English', berkas: 'im-fell-english-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { family: 'Oswald', berkas: 'oswald-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Oswald', berkas: 'oswald-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { family: 'Archivo', berkas: 'archivo-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { family: 'Archivo', berkas: 'archivo-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { family: 'Archivo', berkas: 'archivo-latin-700-italic.woff2', weight: '700', style: 'italic' },
    { family: 'Archivo', berkas: 'archivo-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
};

/** Daftar font satu akun (tanpa akun = Ulik Silam). */
export function daftarFont(akun?: string | null): Font[] {
  const d = FONT[(akun || 'ulik-silam') as Akun];
  if (!d) throw new Error(`Akun merek tidak dikenal: ${akun}`);
  return d;
}

const dimuat = new Map<string, Promise<unknown>>();
/**
 * Muat font akun dari folder font/ di aset proyek (atau dari `basisFont` bila diisi, misalnya /media/merek/<akun>/font
 * di katalog).
 */
export function muatFont(basisFont?: string | null, akun?: string | null) {
  const kunci = `${akun || 'ulik-silam'}|${basisFont || ''}`;
  if (!dimuat.has(kunci))
    dimuat.set(
      kunci,
      Promise.all(
        daftarFont(akun).map((x) =>
          loadFont({ family: x.family, url: basisFont ? `${basisFont}/${x.berkas}` : urlAset(`font/${x.berkas}`), weight: x.weight, style: x.style, format: 'woff2' }),
        ),
      ),
    );
  return dimuat.get(kunci)!;
}
